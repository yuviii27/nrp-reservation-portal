import { NextRequest, NextResponse } from "next/server";
import { getStaffSession } from "@/lib/staffAuth";
import { addCharge, listCharges, updateCharge } from "@/lib/staffStore";
import { getBooking } from "@/lib/store";
import type { ChargeStatus } from "@/lib/types";

export const dynamic = "force-dynamic";

async function guard(roles: string[]) {
  const session = await getStaffSession();
  if (!session) return { error: NextResponse.json({ error: "Staff sign-in required." }, { status: 401 }) };
  if (!roles.includes(session.role)) return { error: NextResponse.json({ error: "You do not have access to this desk." }, { status: 403 }) };
  return { session };
}

export async function GET(req: NextRequest) {
  const gate = await guard(["TTE", "ADMIN"]);
  if (gate.error) return gate.error;
  const q = req.nextUrl.searchParams.get("q") ?? "";
  const status = req.nextUrl.searchParams.get("status") ?? "all";
  return NextResponse.json({ charges: await listCharges(q, status) });
}

export async function POST(req: NextRequest) {
  const gate = await guard(["TTE", "ADMIN"]);
  if (gate.error) return gate.error;
  const body = await req.json().catch(() => null);
  const pnr = typeof body?.pnr === "string" ? body.pnr.replace(/\D/g, "") : "";
  const roblox = typeof body?.roblox === "string" && body.roblox.trim() ? body.roblox.trim().replace(/^@/, "") : null;
  const amount = Number(body?.amount);
  const reason = typeof body?.reason === "string" ? body.reason.trim() : "";
  if (!pnr) return NextResponse.json({ error: "Enter the PNR the charge applies to." }, { status: 400 });
  if (!Number.isFinite(amount) || amount < 0 || amount > 5000) return NextResponse.json({ error: "Charge must be between ₹0 and ₹5000." }, { status: 400 });
  if (reason.length < 3) return NextResponse.json({ error: "Describe the reason for the charge." }, { status: 400 });
  const booking = await getBooking(pnr);
  if (!booking || booking.status !== "active") return NextResponse.json({ error: "Active PNR not found." }, { status: 404 });
  if (roblox && !booking.passengers.some((p) => p.roblox.toLowerCase() === roblox.toLowerCase())) {
    return NextResponse.json({ error: "That Roblox username is not on this PNR." }, { status: 400 });
  }
  const charge = await addCharge({
    pnr: booking.pnr,
    roblox,
    amount,
    reason,
    issuedBy: gate.session!.uid,
    issuedByName: gate.session!.name,
  });
  return NextResponse.json({ ok: true, charge }, { status: 201 });
}

export async function PATCH(req: NextRequest) {
  const gate = await guard(["TTE", "ADMIN"]);
  if (gate.error) return gate.error;
  const body = await req.json().catch(() => null);
  const id = typeof body?.id === "string" ? body.id : "";
  const status = body?.status as ChargeStatus;
  if (!id) return NextResponse.json({ error: "Charge id is required." }, { status: 400 });
  if (status !== "waived" && status !== "paid") return NextResponse.json({ error: "Status must be waived or paid." }, { status: 400 });
  const charges = await listCharges();
  const charge = charges.find((c) => c.id === id);
  if (!charge) return NextResponse.json({ error: "Charge not found." }, { status: 404 });
  if (gate.session!.role !== "ADMIN" && charge.issuedBy !== gate.session!.uid) {
    return NextResponse.json({ error: "Only an administrator or the issuing TTE can update this charge." }, { status: 403 });
  }
  const updated = await updateCharge(id, status);
  return NextResponse.json({ ok: true, charge: updated });
}
