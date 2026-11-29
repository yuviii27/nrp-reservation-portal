import { NextRequest, NextResponse } from "next/server";
import { getStaffSession } from "@/lib/staffAuth";
import { purgeDemoBookings } from "@/lib/store";

export const dynamic = "force-dynamic";

export async function POST(req: NextRequest) {
  const session = await getStaffSession();
  if (!session) return NextResponse.json({ error: "Administrator sign-in required." }, { status: 401 });
  if (session.role !== "ADMIN") return NextResponse.json({ error: "Administrator access required." }, { status: 403 });
  const body = await req.json().catch(() => null);
  const action = body?.action;
  if (action !== "purge-seeds" && action !== "reset-all") {
    return NextResponse.json({ error: "Choose purge-seeds or reset-all." }, { status: 400 });
  }
  if (action === "reset-all" && body?.confirm !== "RESET") {
    return NextResponse.json({ error: "Type RESET to confirm deleting every booking." }, { status: 400 });
  }
  const result = await purgeDemoBookings(action === "reset-all" ? "all" : "seeds");
  return NextResponse.json({ ok: true, action, ...result });
}
