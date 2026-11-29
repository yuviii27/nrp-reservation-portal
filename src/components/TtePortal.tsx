"use client";

import { useState } from "react";
import {
  BadgeCheck,
  CheckCircle2,
  Loader2,
  ScanLine,
  Search,
  ShieldCheck,
  Ticket,
  TrainFront,
  UserX,
  Users,
} from "lucide-react";
import type { Booking } from "@/lib/types";
import { STATION_MAP } from "@/config/norsConfig";
import { pnrDisplay } from "@/lib/rail";
import { fmtDateShort, statusTone } from "@/lib/ui";

interface TteResult {
  pnr: string;
  trainNo: string;
  trainName: string;
  date: string;
  classCode: string;
  status: string;
  coach: string | null;
  boarding: string;
  loco: string;
  passengers: Array<Booking["passengers"][number] & { index: number }>;
}

export default function TtePortal() {
  const [q, setQ] = useState("");
  const [results, setResults] = useState<TteResult[]>([]);
  const [loading, setLoading] = useState(false);
  const [busyKey, setBusyKey] = useState("");
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [searched, setSearched] = useState(false);

  async function search(value: string) {
    if (value.trim().length < 3) {
      setError("Enter at least 3 characters of a PNR or Roblox username.");
      return;
    }
    setLoading(true);
    setError("");
    setNotice("");
    try {
      const res = await fetch(`/api/tte?q=${encodeURIComponent(value.trim())}`);
      const json = await res.json();
      if (!res.ok) throw new Error(json.error ?? "Lookup failed.");
      setResults(json.results as TteResult[]);
      setSearched(true);
    } catch (e) {
      setResults([]);
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  }

  async function mark(result: TteResult, action: "checked" | "ntu", index?: number) {
    const key = `${result.pnr}-${index ?? "all"}`;
    setBusyKey(key);
    setError("");
    setNotice("");
    try {
      const res = await fetch("/api/tte", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ pnr: result.pnr, action, ...(typeof index === "number" ? { index } : {}) }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error ?? "Could not update.");
      const updated = json.booking as Booking;
      setResults((prev) =>
        prev.map((r) =>
          r.pnr === result.pnr
            ? {
                ...r,
                passengers: r.passengers.map((p, i) => ({
                  ...p,
                  tte: updated.passengers[i]?.tte ?? p.tte,
                  tteAt: updated.passengers[i]?.tteAt ?? p.tteAt,
                })),
              }
            : r,
        ),
      );
      setNotice(action === "checked" ? "Marked as checked & boarded." : "Marked as not turned up (NTU).");
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusyKey("");
    }
  }

  const checked = results.reduce((n, r) => n + r.passengers.filter((p) => p.tte === "checked").length, 0);
  const ntu = results.reduce((n, r) => n + r.passengers.filter((p) => p.tte === "ntu").length, 0);
  const pending = results.reduce((n, r) => n + r.passengers.filter((p) => !p.tte).length, 0);

  return (
    <div className="space-y-5">
      <div className="card p-5">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            void search(q);
          }}
          className="flex flex-col gap-3 sm:flex-row sm:items-end"
        >
          <div className="flex-1">
            <label className="field-label" htmlFor="tte-q">Roblox username or PNR</label>
            <div className="relative">
              <ScanLine className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-soft" />
              <input
                id="tte-q"
                className="field pl-10"
                placeholder="@simar_pb02 or 248-9104821"
                value={q}
                onChange={(e) => setQ(e.target.value)}
                autoComplete="off"
              />
            </div>
          </div>
          <button type="submit" disabled={loading} className="btn-gold h-[42px] shrink-0">
            {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Search className="h-4 w-4" />}
            {loading ? "Scanning…" : "Verify passenger"}
          </button>
        </form>
        <div className="mt-3 flex flex-wrap gap-1.5">
          {["simar", "gurpreet", "jasleen", "harleen"].map((u) => (
            <button
              key={u}
              type="button"
              onClick={() => { setQ(`@${u}`); void search(u); }}
              className="rounded-full border border-navy-900/10 bg-cream px-2.5 py-1 text-[10px] font-semibold text-navy-800 hover:border-gold-500"
            >
              @{u}
            </button>
          ))}
          <span className="self-center text-[10px] text-ink-soft">quick demo handles</span>
        </div>
        {error && <p className="mt-3 rounded-lg border border-rail-red/25 bg-rail-red/5 px-3 py-2 text-xs font-medium text-rail-red">{error}</p>}
        {notice && <p className="mt-3 rounded-lg border border-rail-green/25 bg-rail-green/5 px-3 py-2 text-xs font-medium text-rail-green">{notice}</p>}
      </div>

      {searched && (
        <div className="grid gap-3 sm:grid-cols-4">
          {[
            { label: "Bookings found", value: results.length, icon: Ticket },
            { label: "Checked & boarded", value: checked, icon: BadgeCheck },
            { label: "NTU", value: ntu, icon: UserX },
            { label: "Pending", value: pending, icon: Users },
          ].map((s) => (
            <div key={s.label} className="card flex items-center gap-3 p-4">
              <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-navy-900 text-gold-300"><s.icon className="h-4 w-4" /></span>
              <div>
                <p className="text-[9px] font-bold uppercase tracking-[0.16em] text-ink-soft">{s.label}</p>
                <p className="font-display text-lg font-extrabold text-navy-900">{s.value}</p>
              </div>
            </div>
          ))}
        </div>
      )}

      {results.map((r) => (
        <div key={r.pnr} className="card overflow-hidden">
          <div className="flex flex-wrap items-center justify-between gap-3 bg-navy-950 px-5 py-3.5 text-cream">
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <span className="rounded bg-gold-500 px-2 py-0.5 font-display text-[10px] font-bold text-navy-950">{r.trainNo}</span>
                <p className="font-display text-sm font-bold">{r.trainName}</p>
                {r.status === "cancelled" && <span className="chip border-rail-red/40 bg-rail-red/15 text-rail-red">Cancelled</span>}
              </div>
              <p className="mt-1 text-[10px] text-cream/55">
                PNR {pnrDisplay(r.pnr)} · {r.classCode} · {fmtDateShort(r.date)} · boarding {STATION_MAP[r.boarding]?.name ?? r.boarding}
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <span className="chip border-white/15 bg-white/5 text-cream/70"><TrainFront className="h-3 w-3 text-gold-400" /> {r.loco}</span>
              <button type="button" onClick={() => mark(r, "checked")} disabled={busyKey === `${r.pnr}-all`} className="btn-gold py-1.5! text-[11px]">
                {busyKey === `${r.pnr}-all` ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <CheckCircle2 className="h-3.5 w-3.5" />} Check all
              </button>
            </div>
          </div>

          <div className="divide-y divide-navy-900/5">
            {r.passengers.map((p) => {
              const st = statusTone(p.currentStatus);
              return (
                <div key={p.index} className="flex flex-col gap-2 px-5 py-3 sm:flex-row sm:items-center sm:justify-between">
                  <div className="flex flex-wrap items-center gap-x-4 gap-y-1">
                    <p className="text-xs font-bold text-navy-900">@{p.roblox}</p>
                    <p className="text-[11px] text-ink-soft">{p.name}</p>
                    <span className={`chip ${st.bg} ${st.text} ${st.border}`}>
                      <span className={`h-1.5 w-1.5 rounded-full ${st.dot}`} /> {p.currentStatus}
                    </span>
                    <span className="text-[11px] text-ink-soft">
                      {p.coach && p.seat !== null ? `${p.coach} / ${p.seat}` : "RAC / WL"}
                    </span>
                    {p.tte === "checked" && <span className="chip border-rail-green/30 bg-rail-green/10 text-rail-green"><BadgeCheck className="h-3 w-3" /> Checked</span>}
                    {p.tte === "ntu" && <span className="chip border-rail-red/30 bg-rail-red/10 text-rail-red"><UserX className="h-3 w-3" /> NTU</span>}
                  </div>
                  <div className="flex gap-2">
                    <button
                      type="button"
                      onClick={() => mark(r, "checked", p.index)}
                      disabled={busyKey === `${r.pnr}-${p.index}`}
                      className="inline-flex items-center gap-1 rounded-lg border border-rail-green/30 bg-rail-green/10 px-2.5 py-1.5 text-[10px] font-bold text-rail-green transition hover:bg-rail-green/20 disabled:opacity-50"
                    >
                      <CheckCircle2 className="h-3 w-3" /> Checked & Boarded
                    </button>
                    <button
                      type="button"
                      onClick={() => mark(r, "ntu", p.index)}
                      disabled={busyKey === `${r.pnr}-${p.index}`}
                      className="inline-flex items-center gap-1 rounded-lg border border-rail-red/30 bg-rail-red/10 px-2.5 py-1.5 text-[10px] font-bold text-rail-red transition hover:bg-rail-red/20 disabled:opacity-50"
                    >
                      <UserX className="h-3 w-3" /> Not Turned Up
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      ))}

      {searched && results.length === 0 && !loading && (
        <div className="card flex flex-col items-center gap-2 p-10 text-center">
          <ShieldCheck className="h-7 w-7 text-gold-600" />
          <p className="font-display text-base font-bold text-navy-900">No matching reservation</p>
          <p className="max-w-md text-xs text-ink-soft">Check the PNR or Roblox username. Seeded demo handles include simar, gurpreet, jasleen and harleen.</p>
        </div>
      )}
    </div>
  );
}
