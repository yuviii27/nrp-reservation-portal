import { NextRequest, NextResponse } from "next/server";
import { getStaffSession } from "@/lib/staffAuth";
import { verifyPassword } from "@/lib/passwords";
import { findStaffById, updateStaffUser } from "@/lib/staffStore";

export const dynamic = "force-dynamic";

export async function POST(req: NextRequest) {
  const session = await getStaffSession();
  if (!session) return NextResponse.json({ error: "Staff sign-in required." }, { status: 401 });
  const body = await req.json().catch(() => null);
  const currentPassword = typeof body?.currentPassword === "string" ? body.currentPassword : "";
  const newPassword = typeof body?.newPassword === "string" ? body.newPassword : "";
  if (!currentPassword || !newPassword) {
    return NextResponse.json({ error: "Enter your current and new password." }, { status: 400 });
  }
  if (newPassword.length < 10) {
    return NextResponse.json({ error: "New password must be at least 10 characters." }, { status: 400 });
  }
  const user = await findStaffById(session.uid);
  if (!user || !verifyPassword(currentPassword, user.passwordHash)) {
    return NextResponse.json({ error: "Current password is incorrect." }, { status: 401 });
  }
  await updateStaffUser(user.id, { password: newPassword });
  return NextResponse.json({ ok: true });
}
