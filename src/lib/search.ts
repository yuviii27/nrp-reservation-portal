import { CLASSES } from "@/config/norsConfig";
import { journeyMinutes, routeSlice, trainRunsOn, trainsBetween } from "./rail";
import { classAvailability } from "./store";
import type { ClassCode, CoachSpec, Stop } from "./types";

export interface SearchClass {
  classCode: ClassCode;
  label: string;
  capacity: number;
  booked: number;
  rac: number;
  wl: number;
  available: number;
  statusLabel: string;
  tone: "green" | "amber" | "red";
}

export interface SearchTrain {
  number: string;
  name: string;
  direction: "UP" | "DN";
  loco: string;
  rake: string;
  speed: number;
  runsOn: number[];
  pantry: boolean;
  tagline: string;
  composition: CoachSpec[];
  stops: Stop[];
  from: Stop;
  to: Stop;
  duration: number;
  distance: number;
  classes: SearchClass[];
}

export function searchTrains(
  from: string,
  to: string,
  date: string,
  classFilter = "ALL",
  quota = "GENERAL",
): SearchTrain[] {
  if (!from || !to || from === to) return [];
  return trainsBetween(from, to)
    .filter((t) => trainRunsOn(t, date))
    .map((t) => {
      const slice = routeSlice(t, from, to)!;
      const classes = t.classes
        .filter((c) => classFilter === "ALL" || c === classFilter)
        .map((c) => {
          const a = classAvailability(t.number, c, date, quota);
          return { ...a, classCode: c, label: CLASSES[c].label, statusLabel: a.label };
        });
      return {
        number: t.number,
        name: t.name,
        direction: t.direction,
        loco: t.loco,
        rake: t.rake,
        speed: t.speed,
        runsOn: t.runsOn,
        pantry: t.pantry,
        tagline: t.tagline,
        composition: t.composition,
        stops: t.stops,
        from: slice.from,
        to: slice.to,
        duration: journeyMinutes(slice.from, slice.to),
        distance: slice.to.distance - slice.from.distance,
        classes,
      };
    })
    .filter((t) => classFilter === "ALL" || t.classes.length > 0);
}
