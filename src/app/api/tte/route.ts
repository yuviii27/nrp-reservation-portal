import { NextRequest, NextResponse } from "next/server";
import { findBookingsByQuery, mutateBooking } from "@/lib/store";
import { TRAIN_MAP } from "@/config/norsConfig";
import { getStaffSession } from "@/lib/staffAuth";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  const session = await getStaffSession();
  if (!session) return NextResponse.json({ error: "Staff sign-in required." }, { status: 401 });
  if (session.role !== "TTE" && session.role !== "ADMIN") {
    return NextResponse.json({ error: "TTE or administrator access required." }, { status: 403 });
  }
  const q = req.nextUrl.searchParams.get("q") ?? "";
  if (q.trim().length < 3) return NextResponse.json({ error: "Enter at least 3 characters of a PNR or Roblox username." }, { status: 400 });
  const matches = await findBookingsByQuery(q);
  return NextResponse.json({
    count: matches.length,
    results: matches.slice(0, 20).map((b) => ({
      pnr: b.pnr,
      trainNo: b.trainNo,
      trainName: b.trainName,
      date: b.date,
      classCode: b.classCode,
      status: b.status,
      coach: b.passengers[0]?.coach ?? null,
      boarding: b.boarding,
      passengers: b.passengers.map((p, index) => ({ index, ...p })),
      loco: TRAIN_MAP[b.trainNo]?.loco ?? "",
    })),
  });
}

export async function POST(req: NextRequest) {
  const session = await getStaffSession();
  if (!session) return NextResponse.json({ error: "Staff sign-in required." }, { status: 401 });
  if (session.role !== "TTE" && session.role !== "ADMIN") {
    return NextResponse.json({ error: "TTE or administrator access required." }, { status: 403 });
  }
  const body = await req.json().catch(() => null);
  if (!body?.pnr || !body?.action) return NextResponse.json({ error: "pnr and action are required." }, { status: 400 });
  if (!["checked", "ntu"].includes(body.action)) return NextResponse.json({ error: "action must be 'checked' or 'ntu'." }, { status: 400 });
  const updated = await mutateBooking(body.pnr, (b) => {
    for (const p of b.passengers) {
      if (typeof body.roblox === "string" && body.roblox && p.roblox !== body.roblox) continue;
      if (typeof body.index === "number" && b.passengers.indexOf(p) !== body.index) continue;
      p.tte = body.action;
      p.tteAt = new Date().toISOString();
    }
  });
  if (!updated) return NextResponse.json({ error: "PNR not found." }, { status: 404 });
  return NextResponse.json({ ok: true, booking: updated });
}
