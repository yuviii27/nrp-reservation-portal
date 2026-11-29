import { NextResponse } from "next/server";
import { BookingError, cancelBooking } from "@/lib/bookingService";

export const dynamic = "force-dynamic";

export async function POST(_req: Request, ctx: { params: Promise<{ pnr: string }> }) {
  const { pnr } = await ctx.params;
  try {
    const result = await cancelBooking(pnr);
    return NextResponse.json({ ok: true, ...result });
  } catch (err) {
    if (err instanceof BookingError) return NextResponse.json({ error: err.message }, { status: err.status });
    console.error("cancel failed", err);
    return NextResponse.json({ error: "Could not cancel this ticket." }, { status: 500 });
  }
}
