import { NextRequest, NextResponse } from "next/server";
import { getStaffSession } from "@/lib/staffAuth";
import { createStaffUser, listStaff, publicStaff, updateStaffUser } from "@/lib/staffStore";
import type { StaffRole } from "@/lib/types";

export const dynamic = "force-dynamic";
const ROLES: StaffRole[] = ["ADMIN", "TTE", "CLERK"];

async function guard() {
  const session = await getStaffSession();
  if (!session) return { error: NextResponse.json({ error: "Staff sign-in required." }, { status: 401 }) };
  if (session.role !== "ADMIN") return { error: NextResponse.json({ error: "Administrator access required." }, { status: 403 }) };
  return { session };
}

export async function GET() {
  const gate = await guard();
  if (gate.error) return gate.error;
  return NextResponse.json({ staff: (await listStaff()).map(publicStaff) });
}

export async function POST(req: NextRequest) {
  const gate = await guard();
  if (gate.error) return gate.error;
  const body = await req.json().catch(() => null);
  const username = typeof body?.username === "string" ? body.username.trim().toLowerCase() : "";
  const name = typeof body?.name === "string" ? body.name.trim() : "";
  const passId = typeof body?.passId === "string" ? body.passId.trim() : "";
  const password = typeof body?.password === "string" ? body.password : "";
  const role = body?.role as StaffRole;
  if (!/^[a-z0-9._-]{3,24}$/.test(username)) return NextResponse.json({ error: "Username must be 3-24 letters, numbers, dots, dashes or underscores." }, { status: 400 });
  if (name.length < 3) return NextResponse.json({ error: "Enter the staff member's full name." }, { status: 400 });
  if (!ROLES.includes(role)) return NextResponse.json({ error: "Choose a valid staff role." }, { status: 400 });
  if (password.length < 8) return NextResponse.json({ error: "Password must be at least 8 characters." }, { status: 400 });
  if (!passId) return NextResponse.json({ error: "A NORS staff pass ID is required." }, { status: 400 });
  try {
    const user = await createStaffUser({ username, name, role, passId, password });
    return NextResponse.json({ ok: true, user: publicStaff(user) }, { status: 201 });
  } catch (err) {
    return NextResponse.json({ error: (err as Error).message }, { status: 409 });
  }
}

export async function PATCH(req: NextRequest) {
  const gate = await guard();
  if (gate.error) return gate.error;
  const body = await req.json().catch(() => null);
  const id = typeof body?.id === "string" ? body.id : "";
  if (!id) return NextResponse.json({ error: "Staff id is required." }, { status: 400 });
  const staff = await listStaff();
  const target = staff.find((u) => u.id === id);
  if (!target) return NextResponse.json({ error: "Staff member not found." }, { status: 404 });
  if (gate.session!.uid === id && body.active === false) {
    return NextResponse.json({ error: "You cannot suspend your own staff account." }, { status: 400 });
  }
  if (gate.session!.uid === id && body.role && body.role !== "ADMIN") {
    return NextResponse.json({ error: "You cannot remove your own administrator role." }, { status: 400 });
  }
  const activeAdmins = staff.filter((u) => u.role === "ADMIN" && u.active);
  if (target.role === "ADMIN" && activeAdmins.length === 1) {
    if (body.active === false) return NextResponse.json({ error: "You cannot deactivate the last administrator." }, { status: 400 });
    if (body.role && body.role !== "ADMIN") return NextResponse.json({ error: "You cannot demote the last administrator." }, { status: 400 });
  }
  if (body.password !== undefined && (typeof body.password !== "string" || body.password.length < 8)) {
    return NextResponse.json({ error: "New password must be at least 8 characters." }, { status: 400 });
  }
  const updated = await updateStaffUser(id, {
    active: typeof body.active === "boolean" ? body.active : undefined,
    role: ROLES.includes(body.role) ? body.role : undefined,
    name: typeof body.name === "string" ? body.name : undefined,
    passId: typeof body.passId === "string" ? body.passId : undefined,
    password: typeof body.password === "string" ? body.password : undefined,
  });
  return NextResponse.json({ ok: true, user: updated ? publicStaff(updated) : null });
}
