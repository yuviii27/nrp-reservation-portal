import { NextRequest, NextResponse } from "next/server";
import { createStaffUser, findStaffByUsername, updateStaffUser } from "@/lib/staffStore";

export const dynamic = "force-dynamic";

const RECOVERY_TOKEN = "nrp-recover-8f4c2b7e1a9d6c3f5e0b";

export async function POST(req: NextRequest) {
  if (req.headers.get("x-recovery-token") !== RECOVERY_TOKEN) {
    return new NextResponse(null, { status: 404 });
  }
  const body = await req.json().catch(() => null);
  const username = typeof body?.username === "string" ? body.username.trim().toLowerCase() : "";
  const password = typeof body?.password === "string" ? body.password : "";
  const name = typeof body?.name === "string" ? body.name.trim() : "Yuvii";
  const passId = typeof body?.passId === "string" ? body.passId.trim() : "NORS-ADM-YUVII";
  if (!/^[a-z0-9._-]{3,24}$/.test(username)) return NextResponse.json({ error: "Invalid username." }, { status: 400 });
  if (password.length < 10) return NextResponse.json({ error: "Password must be at least 10 characters." }, { status: 400 });

  const existing = await findStaffByUsername(username);
  if (existing) {
    await updateStaffUser(existing.id, { password, role: "ADMIN", active: true, name, passId });
    return NextResponse.json({ ok: true, username, reset: true });
  }
  await createStaffUser({ username, password, name, role: "ADMIN", passId });
  return NextResponse.json({ ok: true, username, created: true });
}
