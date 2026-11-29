import { NextRequest, NextResponse } from "next/server";
import { CLASSES, TRAIN_MAP } from "@/config/norsConfig";
import { journeyMinutes, routeSlice, todayIST, trainRunsOn, trainsBetween } from "@/lib/rail";
import { classAvailability, loadStore } from "@/lib/store";
import type { ClassCode } from "@/lib/types";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  await loadStore();
  const sp = req.nextUrl.searchParams;
  const from = (sp.get("from") ?? "").toUpperCase();
  const to = (sp.get("to") ?? "").toUpperCase();
  const date = sp.get("date") || todayIST();
  const classFilter = sp.get("class") ?? "ALL";
  const quota = sp.get("quota") ?? "GENERAL";

  if (!from || !to) return NextResponse.json({ error: "Select both origin and destination." }, { status: 400 });
  if (from === to) return NextResponse.json({ error: "Origin and destination must differ." }, { status: 400 });

  const trains = trainsBetween(from, to)
    .filter((t) => trainRunsOn(t, date))
    .map((t) => {
      const slice = routeSlice(t, from, to)!;
      const classes = t.classes
        .filter((c) => classFilter === "ALL" || c === classFilter)
        .map((c) => ({ ...classAvailability(t.number, c, date, quota), label: CLASSES[c].label }));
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
        hasClass: classes.length > 0,
      };
    })
    .filter((t) => classFilter === "ALL" || t.hasClass);

  return NextResponse.json({ date, from, to, quota, count: trains.length, trains });
}

export async function POST(req: NextRequest) {
  await loadStore();
  const body = await req.json().catch(() => ({}));
  const numbers: string[] = Array.isArray(body.trains) ? body.trains : [];
  const date: string = body.date ?? todayIST();
  const quota: string = body.quota ?? "GENERAL";
  const out = numbers
    .map((n) => TRAIN_MAP[n])
    .filter(Boolean)
    .map((t) => ({
      number: t.number,
      classes: t.classes.map((c: ClassCode) => ({ ...classAvailability(t.number, c, date, quota), label: CLASSES[c].label })),
    }));
  return NextResponse.json({ date, trains: out });
}
