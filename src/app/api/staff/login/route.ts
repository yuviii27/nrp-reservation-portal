import { NextRequest, NextResponse } from "next/server";
import { setStaffCookie } from "@/lib/staffAuth";
import { verifyPassword } from "@/lib/passwords";
import { findStaffByUsername, publicStaff } from "@/lib/staffStore";

export const dynamic = "force-dynamic";

const attempts = globalThis as typeof globalThis & { __nrpLoginAttempts?: Map<string, { count: number; reset: number }> };
attempts.__nrpLoginAttempts ??= new Map();

export async function POST(req: NextRequest) {
  const body = await req.json().catch(() => null);
  const username = typeof body?.username === "string" ? body.username.trim() : "";
  const password = typeof body?.password === "string" ? body.password : "";
  if (!username || !password) return NextResponse.json({ error: "Enter your staff username and password." }, { status: 400 });

  const ip = req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "local";
  const key = `${username.toLowerCase()}|${ip}`;
  const now = Date.now();
  const record = attempts.__nrpLoginAttempts!.get(key);
  if (record && record.reset > now && record.count >= 6) {
    return NextResponse.json({ error: "Too many attempts. Try again in a few minutes." }, { status: 429 });
  }

  const user = await findStaffByUsername(username);
  if (!user || !user.active || !verifyPassword(password, user.passwordHash)) {
    attempts.__nrpLoginAttempts!.set(key, {
      count: record && record.reset > now ? record.count + 1 : 1,
      reset: now + 10 * 60 * 1000,
    });
    return NextResponse.json({ error: "Invalid staff username or password." }, { status: 401 });
  }

  attempts.__nrpLoginAttempts!.delete(key);
  const secure = req.nextUrl.protocol === "https:" || req.headers.get("x-forwarded-proto") === "https";
  await setStaffCookie({
    uid: user.id,
    username: user.username,
    name: user.name,
    role: user.role,
    passId: user.passId,
  }, secure);
  return NextResponse.json({ ok: true, user: publicStaff(user) });
}
