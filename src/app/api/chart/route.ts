import { NextRequest, NextResponse } from "next/server";
import { TRAIN_MAP } from "@/config/norsConfig";
import { classCoaches, coachLayout, todayIST, trainRunsOn } from "@/lib/rail";
import { classAvailability, occupancyFor , loadStore } from "@/lib/store";
import { getStaffSession } from "@/lib/staffAuth";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  const session = await getStaffSession();
  if (!session) return NextResponse.json({ error: "Staff sign-in required." }, { status: 401 });
  await loadStore();
  const sp = req.nextUrl.searchParams;
  const trainNo = sp.get("trainNo") ?? "12266";
  const date = sp.get("date") || todayIST();
  const train = TRAIN_MAP[trainNo];
  if (!train) return NextResponse.json({ error: "Unknown train." }, { status: 404 });
  if (!trainRunsOn(train, date)) return NextResponse.json({ error: "Train does not run on this date." }, { status: 400 });

  const occupancy = occupancyFor(trainNo, date);
  const coaches = train.classes.flatMap((cls) =>
    classCoaches(train, cls).map((c) => {
      const layout = coachLayout(cls);
      const seats = layout.bays.flatMap((b) =>
        b.seats.map((s) => {
          const occ = occupancy.get(`${c.code}|${s.no}`);
          return {
            no: s.no,
            type: s.type,
            bay: b.label,
            status: occ ? "occupied" : "vacant",
            name: occ?.name ?? null,
            roblox: occ?.roblox ?? null,
            pnr: occ?.pnr ?? null,
            tte: occ?.tte ?? null,
          };
        }),
      );
      const filled = seats.filter((s) => s.status === "occupied").length;
      return {
        code: c.code,
        position: c.position,
        classCode: cls,
        capacity: layout.capacity,
        filled,
        seats,
        availability: classAvailability(trainNo, cls, date),
      };
    }),
  );

  return NextResponse.json({
    trainNo,
    trainName: train.name,
    date,
    coaches,
    totals: {
      capacity: coaches.reduce((n, c) => n + c.capacity, 0),
      filled: coaches.reduce((n, c) => n + c.filled, 0),
    },
  });
}
