import { NextRequest, NextResponse } from "next/server";
import { TRAIN_MAP } from "@/config/norsConfig";
import { getStaffSession } from "@/lib/staffAuth";
import { getBooking, mutateBooking, occupancyFor } from "@/lib/store";
import { classCoaches, seatsForClass } from "@/lib/rail";

export const dynamic = "force-dynamic";

export async function POST(req: NextRequest) {
  const session = await getStaffSession();
  if (!session) return NextResponse.json({ error: "Staff sign-in required." }, { status: 401 });
  if (session.role !== "CLERK" && session.role !== "ADMIN") {
    return NextResponse.json({ error: "Booking clerk or administrator access required." }, { status: 403 });
  }
  const body = await req.json().catch(() => null);
  const pnr = typeof body?.pnr === "string" ? body.pnr.replace(/\D/g, "") : "";
  const index = Number(body?.index);
  const coachCode = typeof body?.coach === "string" ? body.coach.trim().toUpperCase() : "";
  const seatNo = Number(body?.seat);
  if (!pnr) return NextResponse.json({ error: "PNR is required." }, { status: 400 });
  const booking = await getBooking(pnr);
  if (!booking) return NextResponse.json({ error: "PNR not found." }, { status: 404 });
  if (booking.status !== "active") return NextResponse.json({ error: "This ticket is cancelled." }, { status: 400 });
  if (!Number.isInteger(index) || index < 0 || index >= booking.passengers.length) {
    return NextResponse.json({ error: "Invalid passenger index." }, { status: 400 });
  }
  const train = TRAIN_MAP[booking.trainNo];
  const coach = classCoaches(train, booking.classCode).find((c) => c.code === coachCode);
  if (!coach) return NextResponse.json({ error: "That coach does not belong to this ticket's class." }, { status: 400 });
  const seat = seatsForClass(booking.classCode).find((s) => s.no === seatNo);
  if (!seat) return NextResponse.json({ error: "That berth does not exist in this coach layout." }, { status: 400 });
  const key = `${coach.code}|${seat.no}`;
  const occupant = occupancyFor(booking.trainNo, booking.date).get(key);
  const passenger = booking.passengers[index];
  const ownSeat = passenger.coach === coach.code && passenger.seat === seat.no;
  if (occupant && occupant.pnr !== booking.pnr) {
    return NextResponse.json({ error: `Berth ${coach.code}/${seat.no} is already occupied by ${occupant.roblox}.` }, { status: 409 });
  }
  if (!ownSeat && occupant?.pnr === booking.pnr) {
    return NextResponse.json({ error: "Another passenger on this PNR already holds that berth." }, { status: 409 });
  }
  const updated = await mutateBooking(booking.pnr, (b) => {
    const p = b.passengers[index];
    p.status = "CNF";
    p.currentStatus = "CNF";
    p.coach = coach.code;
    p.seat = seat.no;
    p.coachPosition = train.composition.findIndex((c) => c.code === coach.code) + 1;
  });
  return NextResponse.json({ ok: true, booking: updated, allocated: { coach: coach.code, seat: seat.no } });
}
