import { NextRequest, NextResponse } from "next/server";
import { TRAIN_MAP } from "@/config/norsConfig";
import { classCoaches, coachLayout, seatsForClass, todayIST, trainRunsOn } from "@/lib/rail";
import { classAvailability, occupancyFor , loadStore } from "@/lib/store";
import type { ClassCode } from "@/lib/types";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  await loadStore();
  const sp = req.nextUrl.searchParams;
  const trainNo = sp.get("trainNo") ?? "";
  const classCode = (sp.get("class") ?? "") as ClassCode;
  const date = sp.get("date") || todayIST();
  const train = TRAIN_MAP[trainNo];
  if (!train) return NextResponse.json({ error: "Unknown train." }, { status: 404 });
  if (!train.classes.includes(classCode)) return NextResponse.json({ error: "Class not carried by this train." }, { status: 400 });
  if (!trainRunsOn(train, date)) return NextResponse.json({ error: "Train does not run on this date." }, { status: 400 });

  const occupancy = occupancyFor(trainNo, date);
  const coaches = classCoaches(train, classCode);
  const layout = coachLayout(classCode);
  const availability = classAvailability(trainNo, classCode, date);
  let racLeft = availability.rac;

  const coachPayload = coaches.map((c) => ({
    code: c.code,
    position: c.position,
    label: c.label,
    seats: layout.bays.flatMap((b) =>
      b.seats.map((s) => {
        const occ = occupancy.get(`${c.code}|${s.no}`);
        let status: "booked" | "rac" | "available" = occ ? "booked" : "available";
        if (!occ && racLeft > 0) {
          status = "rac";
          racLeft -= 1;
        }
        return {
          no: s.no,
          type: s.type,
          bay: s.bay,
          side: s.side,
          status,
          occupant: occ ? { name: occ.name, roblox: occ.roblox, pnr: occ.pnr } : null,
        };
      }),
    ),
  }));

  return NextResponse.json({
    trainNo,
    trainName: train.name,
    date,
    classCode,
    layout: { kind: layout.kind, capacity: layout.capacity, note: layout.note, bays: layout.bays.map((b) => ({ index: b.index, label: b.label })) },
    availability,
    coaches: coachPayload,
    seatTypes: seatsForClass(classCode).length,
  });
}
