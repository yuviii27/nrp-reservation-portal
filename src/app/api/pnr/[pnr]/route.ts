import { NextResponse } from "next/server";
import { getBooking } from "@/lib/store";
import { TRAIN_MAP } from "@/config/norsConfig";
import { coachPositionText } from "@/lib/rail";

export const dynamic = "force-dynamic";

export async function GET(_req: Request, ctx: { params: Promise<{ pnr: string }> }) {
  const { pnr } = await ctx.params;
  const booking = await getBooking(pnr);
  if (!booking) return NextResponse.json({ error: "No reservation found for this PNR." }, { status: 404 });
  const train = TRAIN_MAP[booking.trainNo];
  return NextResponse.json({
    booking,
    train: train ? { number: train.number, name: train.name, loco: train.loco, composition: train.composition } : null,
    coachText: booking.passengers.map((p) => coachPositionText(train, p.coach)),
  });
}
