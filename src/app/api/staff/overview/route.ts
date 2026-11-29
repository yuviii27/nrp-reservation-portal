import { NextResponse } from "next/server";
import { getStaffSession } from "@/lib/staffAuth";
import { staffOverview } from "@/lib/staffStore";

export const dynamic = "force-dynamic";

export async function GET() {
  const session = await getStaffSession();
  if (!session) return NextResponse.json({ error: "Staff sign-in required." }, { status: 401 });
  return NextResponse.json(await staffOverview());
}
