import { NextRequest, NextResponse } from "next/server";
import { getStaffSession } from "@/lib/staffAuth";
import { allBookings, loadStore } from "@/lib/store";

export const dynamic = "force-dynamic";

function searchable(booking: ReturnType<typeof allBookings>[number]) {
  return [
    booking.pnr,
    booking.trainNo,
    booking.trainName,
    booking.contact,
    booking.from,
    booking.to,
    booking.boarding,
    ...booking.passengers.flatMap((p) => [p.name, p.roblox]),
  ].join(" ").toLowerCase();
}

export async function GET(req: NextRequest) {
  const session = await getStaffSession();
  if (!session) return NextResponse.json({ error: "Staff sign-in required." }, { status: 401 });
  if (session.role !== "CLERK" && session.role !== "ADMIN") {
    return NextResponse.json({ error: "Booking clerk or administrator access required." }, { status: 403 });
  }
  await loadStore();
  const q = (req.nextUrl.searchParams.get("q") ?? "").trim().toLowerCase();
  const filter = req.nextUrl.searchParams.get("filter") ?? "all";
  const all = allBookings();

  let rows = all.filter((b) => {
    if (filter === "pending") return b.status === "active" && b.approvalStatus === "pending";
    if (filter === "waitlist") {
      return b.status === "active" && b.passengers.some((p) => p.currentStatus.startsWith("RAC") || p.currentStatus.includes("WL"));
    }
    if (filter === "confirmed") return b.status === "active" && b.passengers.every((p) => p.currentStatus === "CNF");
    if (filter === "cancelled") return b.status === "cancelled";
    return true;
  });
  if (q) rows = rows.filter((b) => searchable(b).includes(q));
  rows = rows.sort((a, b) => b.createdAt.localeCompare(a.createdAt)).slice(0, 250);

  return NextResponse.json({
    total: all.length,
    count: rows.length,
    bookings: rows.map((b) => ({
      ...b,
      approvalStatus: b.approvalStatus ?? (b.quota === "NORS STAFF DUTY PASS" ? "pending" : "approved"),
    })),
  });
}
