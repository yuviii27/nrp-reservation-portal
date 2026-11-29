import { createHmac, timingSafeEqual } from "node:crypto";
import { cookies } from "next/headers";
import { findStaffById } from "./staffStore";
import type { StaffRole } from "./types";

export const STAFF_COOKIE = "nrp_staff";
const SECRET = process.env.STAFF_SESSION_SECRET || "nrp-dev-staff-secret-change-me";
const MAX_AGE_SECONDS = 60 * 60 * 8;

export interface StaffSession {
  uid: string;
  username: string;
  name: string;
  role: StaffRole;
  passId: string;
  exp: number;
}

function sign(value: string): string {
  return createHmac("sha256", SECRET).update(value).digest("base64url");
}

export function createStaffToken(payload: StaffSession): string {
  const body = Buffer.from(JSON.stringify(payload)).toString("base64url");
  return `${body}.${sign(body)}`;
}

export function readStaffToken(token: string | undefined): StaffSession | null {
  if (!token) return null;
  const [body, signature] = token.split(".");
  if (!body || !signature) return null;
  const expected = sign(body);
  const a = Buffer.from(signature);
  const b = Buffer.from(expected);
  if (a.length !== b.length || !timingSafeEqual(a, b)) return null;
  try {
    const payload = JSON.parse(Buffer.from(body, "base64url").toString("utf8")) as StaffSession;
    if (!payload.exp || payload.exp < Date.now()) return null;
    return payload;
  } catch {
    return null;
  }
}

export async function getStaffSession(): Promise<StaffSession | null> {
  const jar = await cookies();
  const payload = readStaffToken(jar.get(STAFF_COOKIE)?.value);
  if (!payload) return null;
  const user = await findStaffById(payload.uid);
  if (!user || !user.active || user.role !== payload.role) return null;
  return { ...payload, name: user.name, passId: user.passId };
}

export async function setStaffCookie(session: Omit<StaffSession, "exp">, secure = process.env.NODE_ENV === "production"): Promise<void> {
  const jar = await cookies();
  const payload: StaffSession = { ...session, exp: Date.now() + MAX_AGE_SECONDS * 1000 };
  jar.set(STAFF_COOKIE, createStaffToken(payload), {
    httpOnly: true,
    sameSite: "lax",
    secure,
    path: "/",
    maxAge: MAX_AGE_SECONDS,
  });
}

export async function clearStaffCookie(): Promise<void> {
  const jar = await cookies();
  jar.set(STAFF_COOKIE, "", { httpOnly: true, sameSite: "lax", path: "/", maxAge: 0 });
}

export function roleLabel(role: StaffRole): string {
  return role === "ADMIN" ? "Administrator" : role === "TTE" ? "Travelling Ticket Examiner" : "Booking Clerk";
}
