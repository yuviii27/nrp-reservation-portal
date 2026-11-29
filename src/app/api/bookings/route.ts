import { NextRequest, NextResponse } from "next/server";
import { BookingError, createBooking } from "@/lib/bookingService";

export const dynamic = "force-dynamic";

export async function POST(req: NextRequest) {
  const body = await req.json().catch(() => null);
  if (!body) return NextResponse.json({ error: "Invalid JSON body." }, { status: 400 });
  try {
    const booking = await createBooking(body);
    return NextResponse.json({ ok: true, pnr: booking.pnr, booking }, { status: 201 });
  } catch (err) {
    if (err instanceof BookingError) return NextResponse.json({ error: err.message }, { status: err.status });
    console.error("booking failed", err);
    const detail = err instanceof Error ? `${err.name}: ${err.message}` : String(err);
    return NextResponse.json({ error: "Could not complete the booking. Please retry.", detail }, { status: 500 });
  }
}
