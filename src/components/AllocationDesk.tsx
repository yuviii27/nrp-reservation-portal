"use client";

import { useEffect, useState } from "react";
import { BadgeCheck, CheckCircle2, Loader2, Search, Ticket, UserCheck, XCircle } from "lucide-react";
import type { Booking, Passenger } from "@/lib/types";

interface SearchResult {
  pnr: string;
  trainNo: string;
  trainName: string;
  date: string;
  classCode: string;
  status: string;
  coach: string | null;
  boarding: string;
  loco: string;
  passengers: Array<Passenger & { index: number }>;
}

interface Seat {
  no: number;
  type: string;
  bay: string;
  status: "booked" | "rac" | "available";
  occupant: { name: string; roblox: string; pnr: string } | null;
}

interface SeatMap {
  coaches: Array<{ code: string; position: number; label: string; seats: Seat[] }>;
  availability: { label: string; available: number; capacity: number };
}

interface Pending {
  pnr: string;
  trainNo: string;
  trainName: string;
  date: string;
  classCode: string;
  passengers: Array<{ name: string; roblox: string; status: string }>;
}

export default function AllocationDesk() {
  const [q, setQ] = useState("");
  const [results, setResults] = useState<SearchResult[]>([]);
  const [selected, setSelected] = useState<SearchResult | null>(null);
  const [passengerIndex, setPassengerIndex] = useState(0);
  const [seatMap, setSeatMap] = useState<SeatMap | null>(null);
  const [coachCode, setCoachCode] = useState("");
  const [seatNo, setSeatNo] = useState<number | null>(null);
  const [loading, setLoading] = useState(false);
  const [busy, setBusy] = useState("");
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [pending, setPending] = useState<Pending[]>([]);

  useEffect(() => {
    let active = true;
    fetch("/api/staff/overview")
      .then((res) => res.json())
      .then((json) => active && setPending((json.pendingSamples ?? []) as Pending[]))
      .catch(() => undefined);
    return () => {
      active = false;
    };
  }, []);

  async function runSearch(term: string, autoPick = false) {
    const value = term.trim();
    if (value.length < 3) {
      setError("Enter at least 3 characters of a PNR or Roblox username.");
      return;
    }
    setLoading(true);
    setError("");
    setNotice("");
    try {
      const res = await fetch(`/api/tte?q=${encodeURIComponent(value)}`);
      const json = await res.json();
      if (!res.ok) throw new Error(json.error ?? "Lookup failed.");
      const found = json.results as SearchResult[];
      setResults(found);
      setSelected(null);
      setSeatMap(null);
      if (autoPick && found[0]) pick(found[0]);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setLoading(false);
    }
  }

  async function search(e: React.FormEvent) {
    e.preventDefault();
    await runSearch(q);
  }

  useEffect(() => {
    const pnr = new URLSearchParams(window.location.search).get("pnr");
    if (!pnr) return;
    setQ(pnr);
    void runSearch(pnr, true);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  async function loadSeatMap(result: SearchResult) {
    setSeatMap(null);
    setSeatNo(null);
    setLoading(true);
    try {
      const res = await fetch(`/api/seatmap?trainNo=${result.trainNo}&class=${result.classCode}&date=${result.date}`);
      const json = await res.json();
      if (!res.ok) throw new Error(json.error ?? "Could not load the coach.");
      setSeatMap(json as SeatMap);
      setCoachCode((json.coaches as SeatMap["coaches"])[0]?.code ?? "");
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setLoading(false);
    }
  }

  function pick(result: SearchResult) {
    setSelected(result);
    setError("");
    setNotice("");
    const firstOpen = result.passengers.findIndex(
      (p) => p.currentStatus.startsWith("RAC") || p.currentStatus.includes("WL"),
    );
    setPassengerIndex(firstOpen >= 0 ? firstOpen : 0);
    void loadSeatMap(result);
  }

  async function allocate() {
    if (!selected || !coachCode || seatNo === null) return;
    setBusy("allocate");
    setError("");
    setNotice("");
    try {
      const res = await fetch("/api/staff/allocate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ pnr: selected.pnr, index: passengerIndex, coach: coachCode, seat: seatNo }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error ?? "Could not allocate the berth.");
      const booking = json.booking as Booking;
      const updated: SearchResult = {
        ...selected,
        passengers: booking.passengers.map((p, index) => ({ ...p, index })),
      };
      setNotice(`Confirmed ${booking.passengers[passengerIndex].roblox} on ${coachCode}/${seatNo}.`);
      setResults((prev) => prev.map((r) => (r.pnr === selected.pnr ? updated : r)));
      setSelected(updated);
      await loadSeatMap(updated);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setBusy("");
    }
  }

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
      setPending((prev) => prev.filter((p) => p.pnr !== pnr));
      const allocated = Number(json.allocated ?? 0);
      setNotice(
        action === "approve"
          ? `Duty pass ${pnr} approved${allocated ? `; ${allocated} berth(s) allotted.` : "; no free berth, still waitlisted."}`
          : `Duty pass ${pnr} rejected and released.`,
      );
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setBusy("");
    }
  }

  const coach = seatMap?.coaches.find((c) => c.code === coachCode);
  const passenger = selected?.passengers[passengerIndex];

  return (
    <div className="space-y-5">
      <div className="card p-5">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <p className="eyebrow text-gold-700"><UserCheck className="h-3.5 w-3.5" /> Booking clerk desk</p>
            <h2 className="mt-1 font-display text-xl font-extrabold text-navy-900">Confirm tickets & allocate berths</h2>
            <p className="mt-1 text-xs text-ink-soft">Pull a PNR, verify the passenger, pick any free berth and confirm the ticket. Duty passes can be allowed or rejected here.</p>
          </div>
          <span className="chip border-rail-green/30 bg-rail-green/10 text-rail-green">Seat-level control</span>
        </div>

        <form onSubmit={search} className="mt-4 flex flex-col gap-2 sm:flex-row">
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-soft" />
            <input className="field pl-10" value={q} onChange={(e) => setQ(e.target.value)} placeholder="PNR or Roblox username" aria-label="Search PNR or username" />
          </div>
          <button type="submit" className="btn-gold justify-center" disabled={loading}>
            {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Search className="h-4 w-4" />} Find ticket
          </button>
        </form>

        {error && <p className="mt-3 rounded-lg border border-rail-red/30 bg-rail-red/5 px-3 py-2 text-xs font-semibold text-rail-red">{error}</p>}
        {notice && <p className="mt-3 rounded-lg border border-rail-green/30 bg-rail-green/5 px-3 py-2 text-xs font-semibold text-rail-green">{notice}</p>}

        {results.length > 0 && (
          <div className="mt-4 grid gap-2 sm:grid-cols-2">
            {results.map((r) => (
              <button
                key={r.pnr}
                type="button"
                onClick={() => pick(r)}
                className={`rounded-xl border px-3 py-2.5 text-left transition ${selected?.pnr === r.pnr ? "border-gold-500 bg-gold-500/10" : "border-navy-900/10 bg-white hover:border-gold-500/40"}`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="mono text-xs font-bold text-navy-900">{r.pnr}</span>
                  <span className="text-[10px] font-semibold text-ink-soft">{r.date}</span>
                </div>
                <p className="mt-0.5 truncate text-[11px] font-semibold text-navy-800">{r.trainNo} · {r.trainName}</p>
                <p className="text-[10px] text-ink-soft">{r.classCode} · {r.passengers.length} passenger(s) · {r.passengers.map((p) => p.currentStatus).join(", ")}</p>
              </button>
            ))}
          </div>
        )}
      </div>

      {selected && (
        <div className="card p-5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-ink-soft">Allocating PNR</p>
              <p className="mono font-display text-lg font-extrabold text-navy-900">{selected.pnr}</p>
            </div>
            <div className="text-right text-[11px] text-ink-soft">
              <p>{selected.trainNo} · {selected.classCode}</p>
              <p>{selected.date}</p>
            </div>
          </div>

          <div className="mt-3 flex flex-wrap gap-2">
            {selected.passengers.map((p, index) => (
              <button
                key={`${p.roblox}-${index}`}
                type="button"
                onClick={() => {
                  setPassengerIndex(index);
                  setSeatNo(null);
                }}
                className={`rounded-lg border px-3 py-2 text-left text-[11px] transition ${passengerIndex === index ? "border-gold-500 bg-gold-500/10" : "border-navy-900/10 bg-white"}`}
              >
                <span className="block font-bold text-navy-900">@{p.roblox}</span>
                <span className="text-ink-soft">{p.currentStatus} · {p.coach ?? "—"}/{p.seat ?? "—"}</span>
              </button>
            ))}
          </div>

          {passenger && (
            <p className="mt-3 rounded-lg bg-cream/70 px-3 py-2 text-[11px] text-ink-soft">
              Selected: <strong className="text-navy-900">{passenger.name}</strong> · {passenger.age}/{passenger.gender} · currently{" "}
              <strong className={passenger.currentStatus === "CNF" ? "text-rail-green" : "text-gold-700"}>{passenger.currentStatus}</strong>
            </p>
          )}

          <div className="mt-4 flex flex-wrap gap-2">
            {seatMap?.coaches.map((c) => (
              <button
                key={c.code}
                type="button"
                onClick={() => {
                  setCoachCode(c.code);
                  setSeatNo(null);
                }}
                className={`rounded-lg border px-3 py-1.5 text-[11px] font-bold ${coachCode === c.code ? "border-navy-900 bg-navy-900 text-cream" : "border-navy-900/15 bg-white text-navy-800"}`}
              >
                {c.code}
              </button>
            ))}
          </div>

          {coach && (
            <>
              <div className="mt-3 flex flex-wrap items-center justify-between gap-2 text-[10px] text-ink-soft">
                <span>Coach {coach.code} · position {coach.position} from loco · {seatMap?.availability.label}</span>
                <span className="flex items-center gap-2">
                  <span className="inline-flex items-center gap-1"><i className="h-2 w-2 rounded-full bg-rail-green" /> free</span>
                  <span className="inline-flex items-center gap-1"><i className="h-2 w-2 rounded-full bg-rail-red" /> booked</span>
                  <span className="inline-flex items-center gap-1"><i className="h-2 w-2 rounded-full bg-gold-500" /> selected</span>
                </span>
              </div>
              <div className="mt-2 grid grid-cols-6 gap-1.5 rounded-xl border border-navy-900/10 bg-cream/40 p-3 sm:grid-cols-10 lg:grid-cols-12">
                {coach.seats.map((s) => {
                  const isSelected = seatNo === s.no;
                  const occupied = Boolean(s.occupant);
                  return (
                    <button
                      key={s.no}
                      type="button"
                      disabled={occupied}
                      onClick={() => setSeatNo(s.no)}
                      title={occupied ? `${s.no} · ${s.occupant?.roblox}` : `${s.no} · ${s.type}`}
                      className={`rounded-md border px-1 py-1.5 text-center text-[9px] font-bold leading-tight transition ${
                        isSelected
                          ? "border-gold-600 bg-gold-500 text-navy-950"
                          : occupied
                            ? "cursor-not-allowed border-rail-red/20 bg-rail-red/10 text-rail-red/60"
                            : "border-rail-green/30 bg-white text-navy-900 hover:border-rail-green hover:bg-rail-green/10"
                      }`}
                    >
                      <span className="block">{s.no}</span>
                      <span className="block text-[8px] font-medium opacity-70">{s.type}</span>
                    </button>
                  );
                })}
              </div>
            </>
          )}

          <div className="mt-4 flex flex-wrap items-center gap-3">
            <button type="button" onClick={allocate} disabled={busy === "allocate" || seatNo === null} className="btn-gold">
              {busy === "allocate" ? <Loader2 className="h-4 w-4 animate-spin" /> : <BadgeCheck className="h-4 w-4" />}
              Confirm & allocate {seatNo !== null ? `${coachCode}/${seatNo}` : "berth"}
            </button>
            <span className="text-[11px] text-ink-soft">This sets the passenger to CNF and updates the live seat map instantly.</span>
          </div>
        </div>
      )}

      <div className="card p-5">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <p className="eyebrow text-gold-700"><Ticket className="h-3.5 w-3.5" /> Duty pass approvals</p>
            <h2 className="mt-1 font-display text-xl font-extrabold text-navy-900">NORS Staff Duty Pass queue</h2>
            <p className="mt-1 text-xs text-ink-soft">Verify the staff pass ID, then allow the reservation or reject it and release the berth.</p>
          </div>
          <span className="chip border-gold-500/30 bg-gold-500/10 text-gold-800">{pending.length} pending shown</span>
        </div>
        {pending.length === 0 ? (
          <p className="mt-4 rounded-lg bg-cream/70 px-3 py-3 text-xs text-ink-soft">No pending duty passes right now.</p>
        ) : (
          <div className="mt-4 overflow-x-auto rounded-xl border border-navy-900/10">
            <table className="w-full min-w-[620px] border-collapse text-left text-[11px]">
              <thead>
                <tr className="bg-navy-950 text-white">
                  {["PNR", "Train", "Date", "Passengers", "Decision"].map((h) => (
                    <th key={h} className="px-3 py-2 text-[9px] font-bold uppercase tracking-wider">{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {pending.map((p) => (
                  <tr key={p.pnr} className="border-t border-navy-900/10 odd:bg-white even:bg-cream/50">
                    <td className="mono px-3 py-2 font-bold text-navy-900">{p.pnr}</td>
                    <td className="px-3 py-2">{p.trainNo}<span className="block text-[9px] text-ink-soft">{p.trainName}</span></td>
                    <td className="px-3 py-2">{p.date}<span className="block text-[9px] text-ink-soft">{p.classCode}</span></td>
                    <td className="px-3 py-2">{p.passengers.map((x) => `@${x.roblox}`).join(", ")}</td>
                    <td className="px-3 py-2">
                      <div className="flex gap-1.5">
                        <button type="button" onClick={() => decide(p.pnr, "approve")} disabled={busy === `${p.pnr}-approve`} className="inline-flex items-center gap-1 rounded-md border border-rail-green/40 bg-rail-green/10 px-2 py-1 text-[10px] font-bold text-rail-green">
                          <CheckCircle2 className="h-3 w-3" /> Allow
                        </button>
                        <button type="button" onClick={() => decide(p.pnr, "reject")} disabled={busy === `${p.pnr}-reject`} className="inline-flex items-center gap-1 rounded-md border border-rail-red/40 bg-rail-red/10 px-2 py-1 text-[10px] font-bold text-rail-red">
                          <XCircle className="h-3 w-3" /> Reject
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
