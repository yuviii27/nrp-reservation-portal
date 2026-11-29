import { NextResponse } from "next/server";
import { getStaffSession } from "@/lib/staffAuth";
import { findStaffByUsername, publicStaff } from "@/lib/staffStore";

export const dynamic = "force-dynamic";

export async function GET() {
  const session = await getStaffSession();
  if (!session) return NextResponse.json({ error: "Not signed in." }, { status: 401 });
  const user = await findStaffByUsername(session.username);
  if (!user || !user.active) return NextResponse.json({ error: "Staff account is inactive." }, { status: 401 });
  return NextResponse.json({ user: publicStaff(user) });
}
