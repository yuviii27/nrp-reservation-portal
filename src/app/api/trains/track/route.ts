import { NextRequest, NextResponse } from "next/server";
import { STATION_MAP, TRAIN_MAP, TRAINS } from "@/config/norsConfig";
import { journeyMinutes, minutesOf, todayIST, trainRunsOn } from "@/lib/rail";
import { loadStore } from "@/lib/store";
import type { Stop, Train } from "@/lib/types";

export const dynamic = "force-dynamic";

type StopState = "passed" | "current" | "upcoming";

interface LiveState {
  status: "SCHEDULED" | "BOARDING" | "RUNNING" | "AT_STATION" | "ARRIVED" | "COMPLETED" | "NOT_RUNNING";
  label: string;
  detail: string;
  lastStop: string | null;
  nextStop: string | null;
  nextEta: string | null;
  platform: string | null;
  progress: number;
  delayMinutes: number;
  stopStates: StopState[];
  updatedAt: string;
}

function absoluteMinutes(stop: Stop, key: "arr" | "dep"): number | null {
  const value = minutesOf(stop[key]);
  return value === null ? null : value + stop.day * 1440;
}

function nowIST() {
  const now = new Date();
  const ist = new Date(now.getTime() + 330 * 60_000);
  return { date: ist.toISOString().slice(0, 10), minutes: ist.getUTCHours() * 60 + ist.getUTCMinutes() };
}

function stateFor(train: Train, date: string): LiveState {
  const stops = train.stops;
  const total = Math.max(1, stops[stops.length - 1]?.distance ?? 1);
  const updatedAt = new Date().toISOString();
  const empty = stops.map(() => "upcoming" as StopState);

  if (!trainRunsOn(train, date)) {
    return {
      status: "NOT_RUNNING",
      label: "Does not run on this date",
      detail: "This train is not scheduled for the selected day.",
      lastStop: null,
      nextStop: null,
      nextEta: null,
      platform: null,
      progress: 0,
      delayMinutes: 0,
      stopStates: empty,
      updatedAt,
    };
  }

  const today = todayIST();
  const first = stops[0];
  const last = stops[stops.length - 1];
  const firstDep = absoluteMinutes(first, "dep") ?? absoluteMinutes(first, "arr");
  const lastArr = absoluteMinutes(last, "arr") ?? absoluteMinutes(last, "dep");

  if (date < today) {
    return {
      status: "COMPLETED",
      label: "Journey completed",
      detail: `This service finished at ${STATION_MAP[last.code]?.name ?? last.code}.`,
      lastStop: last.code,
      nextStop: null,
      nextEta: null,
      platform: null,
      progress: 100,
      delayMinutes: 0,
      stopStates: stops.map(() => "passed"),
      updatedAt,
    };
  }

  if (date > today) {
    return {
      status: "SCHEDULED",
      label: "Scheduled",
      detail: `Departs ${STATION_MAP[first.code]?.name ?? first.code} at ${first.dep ?? "—"} on ${date}.`,
      lastStop: null,
      nextStop: first.code,
      nextEta: first.dep,
      platform: first.platform,
      progress: 0,
      delayMinutes: 0,
      stopStates: empty,
      updatedAt,
    };
  }

  const clock = nowIST();
  if (firstDep !== null && clock.minutes < firstDep) {
    return {
      status: "BOARDING",
      label: "Boarding",
      detail: `Departs ${STATION_MAP[first.code]?.name ?? first.code} at ${first.dep ?? "—"}.`,
      lastStop: null,
      nextStop: first.code,
      nextEta: first.dep,
      platform: first.platform,
      progress: 0,
      delayMinutes: 0,
      stopStates: empty,
      updatedAt,
    };
  }

  if (lastArr !== null && clock.minutes >= lastArr) {
    return {
      status: "ARRIVED",
      label: "Arrived at destination",
      detail: `Reached ${STATION_MAP[last.code]?.name ?? last.code} at ${last.arr ?? "—"}.`,
      lastStop: last.code,
      nextStop: null,
      nextEta: null,
      platform: last.platform,
      progress: 100,
      delayMinutes: 0,
      stopStates: stops.map(() => "passed"),
      updatedAt,
    };
  }

  for (let i = 0; i < stops.length; i += 1) {
    const stop = stops[i];
    const arr = absoluteMinutes(stop, "arr");
    const dep = absoluteMinutes(stop, "dep");
    if (arr !== null && clock.minutes < arr) {
      const previous = stops[i - 1];
      const prevDep = previous ? absoluteMinutes(previous, "dep") ?? absoluteMinutes(previous, "arr") : null;
      const span = prevDep !== null ? Math.max(1, arr - prevDep) : 1;
      const elapsed = prevDep !== null ? Math.max(0, clock.minutes - prevDep) : 0;
      const states = stops.map((_, index) => (index < i ? "passed" : "upcoming")) as StopState[];
      if (i > 0) states[i - 1] = "passed";
      return {
        status: "RUNNING",
        label: "Running",
        detail: `Between ${STATION_MAP[previous?.code ?? stop.code]?.name ?? previous?.code ?? stop.code} and ${STATION_MAP[stop.code]?.name ?? stop.code}.`,
        lastStop: previous?.code ?? null,
        nextStop: stop.code,
        nextEta: stop.arr,
        platform: stop.platform,
        progress: Math.min(99, Math.max(1, Math.round(((stop.distance - (previous?.distance ?? 0)) * (elapsed / span) + (previous?.distance ?? 0)) / total * 100))),
        delayMinutes: 0,
        stopStates: states,
        updatedAt,
      };
    }
    if (dep !== null && clock.minutes < dep) {
      const states = stops.map((_, index) => (index < i ? "passed" : index === i ? "current" : "upcoming")) as StopState[];
      return {
        status: "AT_STATION",
        label: `At ${STATION_MAP[stop.code]?.name ?? stop.code}`,
        detail: `Standing at ${STATION_MAP[stop.code]?.name ?? stop.code} · departs ${stop.dep ?? "—"} from platform ${stop.platform}.`,
        lastStop: stop.code,
        nextStop: stop.code,
        nextEta: stop.dep,
        platform: stop.platform,
        progress: Math.round((stop.distance / total) * 100),
        delayMinutes: 0,
        stopStates: states,
        updatedAt,
      };
    }
  }

  return {
    status: "RUNNING",
    label: "Running",
    detail: "The service is between scheduled stops.",
    lastStop: first.code,
    nextStop: last.code,
    nextEta: last.arr,
    platform: last.platform,
    progress: 50,
    delayMinutes: 0,
    stopStates: stops.map(() => "upcoming"),
    updatedAt,
  };
}

function summary(train: Train) {
  const first = train.stops[0];
  const last = train.stops[train.stops.length - 1];
  return {
    number: train.number,
    name: train.name,
    direction: train.direction,
    loco: train.loco,
    rake: train.rake,
    speed: train.speed,
    runsOn: train.runsOn,
    pantry: train.pantry,
    tagline: train.tagline,
    origin: { code: first.code, name: STATION_MAP[first.code]?.name ?? first.code, dep: first.dep, platform: first.platform },
    destination: { code: last.code, name: STATION_MAP[last.code]?.name ?? last.code, arr: last.arr, platform: last.platform },
    duration: journeyMinutes(first, last),
    stops: train.stops.length,
  };
}

export async function GET(req: NextRequest) {
  await loadStore();
  const sp = req.nextUrl.searchParams;
  const trainNo = sp.get("trainNo") ?? "12266";
  const date = sp.get("date") || todayIST();
  const train = TRAIN_MAP[trainNo];
  if (!train) return NextResponse.json({ error: "Unknown train." }, { status: 404 });

  return NextResponse.json({
    date,
    train: {
      ...summary(train),
      stops: train.stops.map((stop) => ({
        ...stop,
        station: STATION_MAP[stop.code]?.name ?? stop.code,
      })),
      composition: train.composition,
      classes: train.classes,
    },
    live: stateFor(train, date),
    timetable: TRAINS.map(summary),
    generatedAt: new Date().toISOString(),
  });
}
