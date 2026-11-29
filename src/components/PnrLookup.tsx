"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  CalendarDays,
  CheckCircle2,
  Download,
  FileSearch,
  Loader2,
  Search,
  Ticket,
  TrainFront,
  Trash2,
  TriangleAlert,
  Users,
} from "lucide-react";
import type { Booking, CoachSpec } from "@/lib/types";
import { STATION_MAP } from "@/config/norsConfig";
import { pnrDisplay, pnrDigits, seatAbbr, seatsForClass } from "@/lib/rail";
import { fmtDateShort, statusTone } from "@/lib/ui";
import Modal from "./Modal";

interface PnrResponse {
  booking: Booking;
  train: { number: string; name: string; loco: string; composition: CoachSpec[] } | null;
  coachText: string[];
}

const RECENT_KEY = "nrp_recent_pnrs";

export default function PnrLookup() {
  const [query, setQuery] = useState("");
  const [data, setData] = useState<PnrResponse | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [recent, setRecent] = useState<string[]>([]);
  const [cancelOpen, setCancelOpen] = useState(false);
  const [cancelUser, setCancelUser] = useState("");
  const [cancelling, setCancelling] = useState(false);
  const [notice, setNotice] = useState("");

  useEffect(() => {
    try {
      const raw = window.localStorage.getItem(RECENT_KEY);
      if (raw) setRecent(JSON.parse(raw) as string[]);
    } catch {
      /* ignore */
    }
  }, []);

  function remember(pnr: string) {
    setRecent((prev) => {
      const next = [pnr, ...prev.filter((p) => p !== pnr)].slice(0, 5);
      try {
        window.localStorage.setItem(RECENT_KEY, JSON.stringify(next));
      } catch {
        /* ignore */
      }
      return next;
    });
  }

  async function lookup(value: string) {
    const digits = pnrDigits(value);
    if (digits.length !== 10) {
      setError("Enter the full 10-digit PNR, for example 248-9104821.");
      return;
    }
    setLoading(true);
    setError("");
    setNotice("");
    try {
      const res = await fetch(`/api/pnr/${digits}`);
      const json = await res.json();
      if (!res.ok) throw new Error(json.error ?? "PNR not found.");
      setData(json as PnrResponse);
      remember(digits);
    } catch (e) {
      setData(null);
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  }

  async function cancel() {
    if (!data) return;
    setCancelling(true);
    setError("");
    try {
      const res = await fetch(`/api/pnr/${data.booking.pnr}/cancel`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ roblox: cancelUser }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error ?? "Cancellation failed.");
      setData({ ...data, booking: json.booking as Booking });
      setCancelOpen(false);
      setCancelUser("");
      setNotice(
        json.promoted > 0
          ? `Ticket cancelled. ${json.promoted} RAC passenger(s) promoted to confirmed and the berth is back on the live seat map.`
          : "Ticket cancelled. The berth is back on the live seat map.",
      );
    } catch (e) {
      setError((e as Error).message);
      setCancelOpen(false);
    } finally {
      setCancelling(false);
    }
  }

  const booking = data?.booking;
  const tone = booking ? statusTone(booking.status === "cancelled" ? "CANCELLED" : booking.passengers.every((p) => p.currentStatus === "CNF") ? "CONFIRMED" : booking.passengers.some((p) => p.currentStatus.startsWith("RAC")) ? "RAC" : "WAITLISTED") : null;

  return (
    <div className="space-y-5">
      <div className="card p-5">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            void lookup(query);
          }}
          className="flex flex-col gap-3 sm:flex-row sm:items-end"
        >
          <div className="flex-1">
            <label className="field-label" htmlFor="pnr">10-digit PNR number</label>
            <div className="relative">
              <FileSearch className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-soft" />
              <input
                id="pnr"
                className="field mono pl-10 text-base tracking-wider"
                placeholder="248-9104821"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                inputMode="numeric"
                autoComplete="off"
              />
            </div>
          </div>
          <button type="submit" disabled={loading} className="btn-gold h-[42px] shrink-0">
            {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Search className="h-4 w-4" />}
            {loading ? "Searching…" : "Get PNR status"}
          </button>
        </form>

        {recent.length > 0 && (
          <div className="mt-3 flex flex-wrap items-center gap-1.5">
            <span className="text-[10px] font-semibold uppercase tracking-wider text-ink-soft">Recent</span>
            {recent.map((p) => (
              <button
                key={p}
                type="button"
                onClick={() => {
                  setQuery(pnrDisplay(p));
                  void lookup(p);
                }}
                className="mono rounded-full border border-navy-900/10 bg-cream px-2.5 py-1 text-[10px] font-semibold text-navy-800 hover:border-gold-500"
              >
                {pnrDisplay(p)}
              </button>
            ))}
          </div>
        )}

        {error && (
          <p className="mt-3 flex items-start gap-1.5 rounded-lg border border-rail-red/25 bg-rail-red/5 px-3 py-2 text-xs font-medium text-rail-red">
            <TriangleAlert className="mt-0.5 h-3.5 w-3.5 shrink-0" /> {error}
          </p>
        )}
      </div>

      {booking && tone && (
        <div className="card overflow-hidden">
          <div className="flex flex-wrap items-center justify-between gap-3 bg-navy-950 px-5 py-4 text-cream">
            <div>
              <p className="text-[10px] font-semibold uppercase tracking-[0.2em] text-gold-400">PNR {pnrDisplay(booking.pnr)}</p>
              <p className="mt-1 font-display text-lg font-extrabold">{booking.trainName}</p>
              <p className="mt-0.5 text-[11px] text-cream/55">
                {booking.trainNo} · {booking.classCode} · {booking.quota} · {fmtDateShort(booking.date)}
              </p>
            </div>
            <span className={`chip ${tone.bg} ${tone.text} ${tone.border}`}>
              <span className={`h-2 w-2 rounded-full ${tone.dot}`} /> {tone.text ? booking.status === "cancelled" ? "CANCELLED" : booking.passengers.every((p) => p.currentStatus === "CNF") ? "CONFIRMED" : booking.passengers.some((p) => p.currentStatus.startsWith("RAC")) ? "RAC" : "WAITLISTED" : ""}
            </span>
          </div>

          <div className="grid gap-3 border-b border-navy-900/8 px-5 py-4 sm:grid-cols-4">
            <div>
              <p className="text-[9px] font-semibold uppercase tracking-wider text-ink-soft">From</p>
              <p className="text-sm font-bold text-navy-900">{STATION_MAP[booking.from]?.name}</p>
              <p className="text-[10px] text-ink-soft">{booking.from}</p>
            </div>
            <div>
              <p className="text-[9px] font-semibold uppercase tracking-wider text-ink-soft">Boarding at</p>
              <p className="text-sm font-bold text-gold-700">{STATION_MAP[booking.boarding]?.name}</p>
              <p className="text-[10px] text-ink-soft">{booking.boarding} · PF {booking.boardingPlatform} · {booking.boardingDep}</p>
            </div>
            <div>
              <p className="text-[9px] font-semibold uppercase tracking-wider text-ink-soft">To</p>
              <p className="text-sm font-bold text-navy-900">{STATION_MAP[booking.to]?.name}</p>
              <p className="text-[10px] text-ink-soft">{booking.to}</p>
            </div>
            <div>
              <p className="text-[9px] font-semibold uppercase tracking-wider text-ink-soft">Passengers</p>
              <p className="text-sm font-bold text-navy-900">{booking.passengers.length}</p>
              <p className="text-[10px] text-ink-soft">Total ₹0.00</p>
            </div>
          </div>

          {notice && (
            <p className="mx-5 mt-4 flex items-start gap-2 rounded-lg border border-rail-green/25 bg-rail-green/5 px-3 py-2 text-xs font-medium text-rail-green">
              <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0" /> {notice}
            </p>
          )}

          <div className="overflow-x-auto px-5 py-4 scroll-thin">
            <table className="w-full min-w-[560px] border-collapse text-left text-xs">
              <thead>
                <tr className="border-b border-navy-900/10 text-[9px] font-bold uppercase tracking-wider text-ink-soft">
                  <th className="py-1.5 pr-3">#</th>
                  <th className="py-1.5 pr-3">Roblox</th>
                  <th className="py-1.5 pr-3">Name</th>
                  <th className="py-1.5 pr-3">Status</th>
                  <th className="py-1.5 pr-3">Coach / Berth</th>
                  <th className="py-1.5 pr-3">Meal</th>
                  <th className="py-1.5">TTE</th>
                </tr>
              </thead>
              <tbody>
                {booking.passengers.map((p, i) => {
                  const st = statusTone(p.currentStatus);
                  const seatType = p.seat !== null ? seatsForClass(booking.classCode).find((s) => s.no === p.seat)?.type : undefined;
                  return (
                    <tr key={i} className="border-b border-navy-900/5 last:border-0">
                      <td className="py-2 pr-3 text-ink-soft">{i + 1}</td>
                      <td className="py-2 pr-3 font-semibold text-navy-900">@{p.roblox}</td>
                      <td className="py-2 pr-3 text-ink-soft">{p.name}</td>
                      <td className="py-2 pr-3">
                        <span className={`chip ${st.bg} ${st.text} ${st.border}`}>
                          <span className={`h-1.5 w-1.5 rounded-full ${st.dot}`} /> {p.currentStatus}
                        </span>
                      </td>
                      <td className="py-2 pr-3 text-ink-soft">
                        {p.coach && p.seat !== null ? (
                          <span className="mono font-semibold text-navy-900">{p.coach} / {p.seat} {seatType ? seatAbbr(seatType) : ""}</span>
                        ) : (
                          "—"
                        )}
                      </td>
                      <td className="py-2 pr-3 text-ink-soft">{p.meal}</td>
                      <td className="py-2 text-ink-soft">
                        {p.tte === "checked" ? <span className="font-semibold text-rail-green">Checked</span> : p.tte === "ntu" ? <span className="font-semibold text-rail-red">NTU</span> : "Pending"}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 border-t border-navy-900/8 px-5 py-4">
            <div className="flex flex-wrap gap-2">
              <Link href={`/ticket/${booking.pnr}`} className="btn-navy !py-2 text-xs">
                <Ticket className="h-3.5 w-3.5" /> View full ERS <ArrowRight className="h-3.5 w-3.5" />
              </Link>
              <Link href={`/ticket/${booking.pnr}?download=1`} className="btn-ghost !py-2 text-xs">
                <Download className="h-3.5 w-3.5" /> Download PDF
              </Link>
              <Link href={`/chart?train=${booking.trainNo}&date=${booking.date}`} className="btn-ghost !py-2 text-xs">
                <Users className="h-3.5 w-3.5" /> Staff chart
              </Link>
            </div>
            {booking.status === "active" ? (
              <button type="button" onClick={() => setCancelOpen(true)} className="btn-danger !py-2 text-xs">
                <Trash2 className="h-3.5 w-3.5" /> Cancel ticket
              </button>
            ) : (
              <span className="chip border-slate-200 bg-slate-100 text-slate-500">Cancelled · berth released</span>
            )}
          </div>
        </div>
      )}

      <Modal open={cancelOpen} onClose={() => setCancelOpen(false)} title="Cancel this reservation?" subtitle="This frees the berth immediately on the live seat map.">
        {booking && (
          <div className="space-y-4">
            <div className="rounded-xl border border-rail-red/20 bg-rail-red/5 p-4 text-sm">
              <p className="font-semibold text-navy-900">{booking.trainName} · {booking.classCode}</p>
              <p className="mt-1 text-xs text-ink-soft">
                PNR {pnrDisplay(booking.pnr)} · {booking.passengers.length} passenger(s) · {fmtDateShort(booking.date)} · fare ₹0.00
              </p>
              <p className="mt-2 text-xs text-ink-soft">
                Cancellation is instant and irreversible. Any RAC passenger at the top of the queue will be promoted automatically.
              </p>
            </div>
            <div>
              <label className="field-label" htmlFor="cancel-user">Roblox username on this ticket</label>
              <input
                id="cancel-user"
                className="field mono"
                value={cancelUser}
                onChange={(e) => setCancelUser(e.target.value)}
                placeholder="@username"
                autoComplete="off"
              />
              <p className="mt-1 text-[10px] text-ink-soft">Required so a guessed PNR cannot cancel someone else&apos;s booking.</p>
            </div>
            <div className="flex flex-col gap-2 sm:flex-row sm:justify-end">
              <button type="button" onClick={() => setCancelOpen(false)} className="btn-ghost">Keep ticket</button>
              <button type="button" onClick={cancel} disabled={cancelling} className="btn-danger">
                {cancelling ? <Loader2 className="h-4 w-4 animate-spin" /> : <Trash2 className="h-4 w-4" />}
                {cancelling ? "Cancelling…" : "Yes, cancel ticket"}
              </button>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}
