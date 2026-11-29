import { NextRequest, NextResponse } from "next/server";
import { getStaffSession } from "@/lib/staffAuth";
import { loadSettings, saveSettings } from "@/lib/settingsStore";

export const dynamic = "force-dynamic";

export async function GET() {
  return NextResponse.json(await loadSettings());
}

export async function PATCH(req: NextRequest) {
  const session = await getStaffSession();
  if (!session) return NextResponse.json({ error: "Administrator sign-in required." }, { status: 401 });
  if (session.role !== "ADMIN") return NextResponse.json({ error: "Administrator access required." }, { status: 403 });
  const body = await req.json().catch(() => null);
  if (!body || typeof body.bookingsOpen !== "boolean") {
    return NextResponse.json({ error: "bookingsOpen must be true or false." }, { status: 400 });
  }
  const settings = await saveSettings(
    { bookingsOpen: body.bookingsOpen, closedMessage: typeof body.closedMessage === "string" ? body.closedMessage : undefined },
    session.name,
  );
  return NextResponse.json({ ok: true, settings });
}
