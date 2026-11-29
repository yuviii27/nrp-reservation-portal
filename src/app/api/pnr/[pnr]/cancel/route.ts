import { NextRequest, NextResponse } from "next/server";
import { BookingError, cancelBooking } from "@/lib/bookingService";
import { getStaffSession } from "@/lib/staffAuth";
import { getBooking } from "@/lib/store";

export const dynamic = "force-dynamic";

export async function POST(req: NextRequest, ctx: { params: Promise<{ pnr: string }> }) {
  const { pnr } = await ctx.params;
  const session = await getStaffSession();
  if (!session) {
    const body = await req.json().catch(() => null);
    const roblox = typeof body?.roblox === "string" ? body.roblox.trim().replace(/^@/, "").toLowerCase() : "";
    const booking = await getBooking(pnr);
    if (!booking) return NextResponse.json({ error: "No reservation found for this PNR." }, { status: 404 });
    if (!roblox || !booking.passengers.some((p) => p.roblox.toLowerCase() === roblox)) {
      return NextResponse.json({ error: "Enter the Roblox username on this ticket to cancel it." }, { status: 403 });
    }
  }
  try {
    const result = await cancelBooking(pnr);
    return NextResponse.json({ ok: true, ...result });
  } catch (err) {
    if (err instanceof BookingError) return NextResponse.json({ error: err.message }, { status: err.status });
    console.error("cancel failed", err);
    return NextResponse.json({ error: "Could not cancel this ticket." }, { status: 500 });
  }
}
