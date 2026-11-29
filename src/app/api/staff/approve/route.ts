import { NextRequest, NextResponse } from "next/server";
import { getStaffSession } from "@/lib/staffAuth";
import { getBooking, mutateBooking } from "@/lib/store";

export const dynamic = "force-dynamic";

export async function POST(req: NextRequest) {
  const session = await getStaffSession();
  if (!session) return NextResponse.json({ error: "Staff sign-in required." }, { status: 401 });
  if (session.role !== "CLERK" && session.role !== "ADMIN") {
    return NextResponse.json({ error: "Booking clerk or administrator access required." }, { status: 403 });
  }
  const body = await req.json().catch(() => null);
  const pnr = typeof body?.pnr === "string" ? body.pnr.replace(/\D/g, "") : "";
  const action = body?.action;
  if (!pnr || (action !== "approve" && action !== "reject")) {
    return NextResponse.json({ error: "pnr and action (approve/reject) are required." }, { status: 400 });
  }
  const booking = await getBooking(pnr);
  if (!booking) return NextResponse.json({ error: "PNR not found." }, { status: 404 });
  if (booking.status !== "active") return NextResponse.json({ error: "This ticket is not active." }, { status: 400 });
  if (booking.approvalStatus === "approved" && action === "approve") {
    return NextResponse.json({ error: "This ticket is already approved." }, { status: 400 });
  }
  const updated = await mutateBooking(booking.pnr, (b) => {
    b.approvalStatus = action === "approve" ? "approved" : "rejected";
    b.approvedBy = session.name;
    b.approvedAt = new Date().toISOString();
    if (action === "reject") {
      b.status = "cancelled";
      b.cancelledAt = new Date().toISOString();
      for (const p of b.passengers) {
        p.currentStatus = "CAN";
        p.seat = null;
        p.coach = null;
        p.coachPosition = null;
      }
    }
  });
  return NextResponse.json({ ok: true, booking: updated });
}
