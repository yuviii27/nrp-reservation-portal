"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { CheckCircle2, ClipboardList, Loader2, Search, Ticket, XCircle } from "lucide-react";
import type { Booking } from "@/lib/types";
import { classTone, fmtDateShort, fmtIST, statusTone } from "@/lib/ui";

const FILTERS = [
  ["all", "All"],
  ["pending", "Pending approval"],
  ["waitlist", "Waitlisted / RAC"],
  ["confirmed", "Confirmed"],
  ["cancelled", "Cancelled"],
] as const;

function overallStatus(booking: Booking) {
  if (booking.status === "cancelled") return "CANCELLED";
  if (booking.passengers.every((p) => p.currentStatus === "CNF")) return "CONFIRMED";
  if (booking.passengers.some((p) => p.currentStatus.startsWith("RAC"))) return "RAC";
  return "WAITLISTED";
}

export default function BookingsRegister({ canManage }: { canManage: boolean }) {
  const [q, setQ] = useState("");
  const [filter, setFilter] = useState<(typeof FILTERS)[number][0]>("all");
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState("");
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  async function load() {
    setLoading(true);
    setError("");
    try {
      const params = new URLSearchParams({ filter });
      if (q.trim()) params.set("q", q.trim());
      const res = await fetch(`/api/staff/bookings?${params.toString()}`);
      const json = await res.json();
      if (!res.ok) throw new Error(json.error ?? "Could not load bookings.");
      setBookings(json.bookings as Booking[]);
      setTotal(Number(json.total ?? 0));
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    const timer = window.setTimeout(() => void load(), 200);
    return () => window.clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [q, filter]);

  async function decide(pnr: string, action: "approve" | "reject") {
    setBusy(`${pnr}-${action}`);
    setError("");
    setNotice("");
    try {
      const res = await fetch("/api/staff/approve", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ pnr, action }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error ?? "Could not update the duty pass.");
      const allocated = Number(json.allocated ?? 0);
      setNotice(
        action === "approve"
          ? `Duty pass ${pnr} approved${allocated ? `; ${allocated} berth(s) allotted.` : "; no free berth, still waitlisted."}`
          : `Duty pass ${pnr} rejected and released.`,
      );
      await load();
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setBusy("");
    }
  }

  return (
    <div className="card p-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <p className="eyebrow text-gold-700"><ClipboardList className="h-3.5 w-3.5" /> Bookings register</p>
          <h2 className="mt-1 font-display text-xl font-extrabold text-navy-900">Who booked, and where they sit</h2>
          <p className="mt-1 text-xs text-ink-soft">Search every PNR, passenger name or Roblox username. Open the seat desk to confirm a waitlisted passenger or move them to another berth.</p>
        </div>
        <span className="chip border-navy-900/10 bg-cream text-ink-soft">{total} total PNRs</span>
      </div>

      <div className="mt-4 flex flex-col gap-2 sm:flex-row">
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-soft" />
          <input
            className="field pl-10"
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="PNR, passenger name, @username or train"
            aria-label="Search bookings"
          />
        </div>
        <select className="field sm:w-56" value={filter} onChange={(e) => setFilter(e.target.value as typeof filter)} aria-label="Filter bookings">
          {FILTERS.map(([value, label]) => <option key={value} value={value}>{label}</option>)}
        </select>
      </div>

      {error && <p className="mt-3 rounded-lg border border-rail-red/30 bg-rail-red/5 px-3 py-2 text-xs font-semibold text-rail-red">{error}</p>}
      {notice && <p className="mt-3 rounded-lg border border-rail-green/30 bg-rail-green/5 px-3 py-2 text-xs font-semibold text-rail-green">{notice}</p>}

      <div className="mt-4 overflow-x-auto rounded-xl border border-navy-900/10">
        <table className="w-full min-w-[900px] border-collapse text-left text-[11px]">
          <thead>
            <tr className="bg-navy-950 text-white">
              {["PNR", "Booked by", "Journey", "Passengers & seats", "Status", "Approval", "Action"].map((h) => (
                <th key={h} className="px-3 py-2 text-[9px] font-bold uppercase tracking-wider">{h}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {loading && (
              <tr><td colSpan={7} className="px-3 py-8 text-center"><Loader2 className="mx-auto h-4 w-4 animate-spin text-ink-soft" /></td></tr>
            )}
            {!loading && bookings.length === 0 && (
              <tr><td colSpan={7} className="px-3 py-8 text-center text-xs text-ink-soft">No bookings match this search.</td></tr>
            )}
            {!loading && bookings.map((b) => {
              const tone = statusTone(overallStatus(b));
              const cls = classTone(b.classCode);
              const pending = b.approvalStatus === "pending";
              return (
                <tr key={b.pnr} className="border-t border-navy-900/10 align-top odd:bg-white even:bg-cream/50">
                  <td className="px-3 py-2">
                    <span className="mono block font-bold text-navy-900">{b.pnr}</span>
                    <span className="block text-[9px] text-ink-soft">{fmtIST(b.createdAt)}</span>
                  </td>
                  <td className="px-3 py-2">
                    <span className="block font-semibold text-navy-900">{b.passengers[0]?.name ?? "—"}</span>
                    <span className="mono block text-[10px] text-ink-soft">@{b.passengers[0]?.roblox ?? "—"}</span>
                    <span className="block text-[9px] text-ink-soft">{b.contact}</span>
                  </td>
                  <td className="px-3 py-2">
                    <span className="block font-semibold text-navy-800">{b.trainNo} · {b.trainName}</span>
                    <span className="block text-[10px] text-ink-soft">{fmtDateShort(b.date)} · {b.from} → {b.to} · boarding {b.boarding}</span>
                    <span className={`chip mt-1 border ${cls.border} ${cls.bg} ${cls.text}`}>{b.classCode}</span>
                    <span className="ml-1 text-[9px] text-ink-soft">{b.quota}</span>
                  </td>
                  <td className="px-3 py-2">
                    <div className="space-y-1">
                      {b.passengers.map((p, index) => (
                        <div key={`${p.roblox}-${index}`} className="flex flex-wrap items-center gap-1.5">
                          <span className="mono font-semibold text-navy-900">@{p.roblox}</span>
                          <span className="text-[9px] text-ink-soft">{p.currentStatus}{p.coach ? ` · ${p.coach}/${p.seat}` : ""}</span>
                        </div>
                      ))}
                    </div>
                  </td>
                  <td className="px-3 py-2">
                    <span className={`chip border ${tone.border} ${tone.bg} ${tone.text}`}>{overallStatus(b)}</span>
                  </td>
                  <td className="px-3 py-2">
                    <span className={`chip ${pending ? "border-gold-500/30 bg-gold-500/10 text-gold-800" : b.approvalStatus === "rejected" ? "border-rail-red/30 bg-rail-red/10 text-rail-red" : "border-rail-green/30 bg-rail-green/10 text-rail-green"}`}>
                      {(b.approvalStatus ?? "approved").toUpperCase()}
                    </span>
                    {b.approvedBy && <span className="mt-1 block text-[9px] text-ink-soft">by {b.approvedBy}</span>}
                  </td>
                  <td className="px-3 py-2">
                    <div className="flex flex-wrap gap-1.5">
                      {canManage && pending && (
                        <>
                          <button type="button" onClick={() => void decide(b.pnr, "approve")} disabled={busy === `${b.pnr}-approve`} className="inline-flex items-center gap-1 rounded-md border border-rail-green/40 bg-rail-green/10 px-2 py-1 text-[10px] font-bold text-rail-green">
                            {busy === `${b.pnr}-approve` ? <Loader2 className="h-3 w-3 animate-spin" /> : <CheckCircle2 className="h-3 w-3" />} Approve
                          </button>
                          <button type="button" onClick={() => void decide(b.pnr, "reject")} disabled={busy === `${b.pnr}-reject`} className="inline-flex items-center gap-1 rounded-md border border-rail-red/40 bg-rail-red/10 px-2 py-1 text-[10px] font-bold text-rail-red">
                            {busy === `${b.pnr}-reject` ? <Loader2 className="h-3 w-3 animate-spin" /> : <XCircle className="h-3 w-3" />} Reject
                          </button>
                        </>
                      )}
                      {canManage && b.status === "active" && (
                        <Link href={`/staff?pnr=${b.pnr}#allocation`} className="inline-flex items-center gap-1 rounded-md border border-navy-900/15 bg-white px-2 py-1 text-[10px] font-bold text-navy-800">
                          <Ticket className="h-3 w-3" /> Seat desk
                        </Link>
                      )}
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      <p className="mt-2 text-[10px] text-ink-soft">Showing the latest 250 matching PNRs. Use the search box to narrow the register.</p>
    </div>
  );
}
