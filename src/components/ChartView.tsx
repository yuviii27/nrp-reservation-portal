"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import {
  Armchair,
  BedDouble,
  Loader2,
  Printer,
  RefreshCw,
  Search,
  Ticket,
  TriangleAlert,
  Users,
} from "lucide-react";
import { CLASSES, STATIONS } from "@/config/norsConfig";
import { todayIST } from "@/lib/rail";
import { classTone, fmtDateShort } from "@/lib/ui";

interface ChartSeat {
  no: number;
  type: string;
  bay: string;
  status: "occupied" | "vacant";
  name: string | null;
  roblox: string | null;
  pnr: string | null;
  tte: "checked" | "ntu" | null;
}

interface ChartCoach {
  code: string;
  position: number;
  classCode: string;
  capacity: number;
  filled: number;
  seats: ChartSeat[];
  availability: { available: number; label: string; rac: number; wl: number };
}

interface ChartData {
  trainNo: string;
  trainName: string;
  date: string;
  coaches: ChartCoach[];
  totals: { capacity: number; filled: number };
}

export default function ChartView({ initialTrain, initialDate, trains }: { initialTrain: string; initialDate: string; trains: { number: string; name: string }[] }) {
  const [trainNo, setTrainNo] = useState(initialTrain);
  const [date, setDate] = useState(initialDate);
  const [data, setData] = useState<ChartData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [coachCode, setCoachCode] = useState("");
  const [filter, setFilter] = useState<"all" | "occupied" | "vacant">("all");
  const [query, setQuery] = useState("");

  const load = useCallback(() => {
    setLoading(true);
    setError("");
    fetch(`/api/chart?trainNo=${trainNo}&date=${date}`)
      .then(async (r) => {
        const json = await r.json();
        if (!r.ok) throw new Error(json.error ?? "Unable to load chart");
        return json as ChartData;
      })
      .then((json) => {
        setData(json);
        setCoachCode((prev) => (json.coaches.some((c) => c.code === prev) ? prev : json.coaches[0]?.code ?? ""));
      })
      .catch((e: Error) => {
        setData(null);
        setError(e.message);
      })
      .finally(() => setLoading(false));
  }, [trainNo, date]);

  useEffect(() => {
    void load();
  }, [load]);

  const coach = data?.coaches.find((c) => c.code === coachCode) ?? data?.coaches[0];
  const rows = useMemo(() => {
    if (!coach) return [];
    const q = query.trim().toLowerCase().replace(/^@/, "");
    return coach.seats.filter((s) => {
      if (filter === "occupied" && s.status !== "occupied") return false;
      if (filter === "vacant" && s.status !== "vacant") return false;
      if (q && !(s.roblox?.toLowerCase().includes(q) || s.pnr?.includes(q))) return false;
      return true;
    });
  }, [coach, filter, query]);

  const occupancy = data && data.totals.capacity > 0 ? Math.round((data.totals.filled / data.totals.capacity) * 100) : 0;

  return (
    <div className="space-y-5">
      <div className="card p-5">
        <div className="grid gap-3 sm:grid-cols-[1.4fr_1fr_auto] sm:items-end">
          <div>
            <label className="field-label" htmlFor="chart-train">Train</label>
            <select id="chart-train" className="field" value={trainNo} onChange={(e) => setTrainNo(e.target.value)}>
              {trains.map((t) => (
                <option key={t.number} value={t.number}>{t.number} · {t.name}</option>
              ))}
            </select>
          </div>
          <div>
            <label className="field-label" htmlFor="chart-date">Chart date</label>
            <input id="chart-date" type="date" className="field" value={date} onChange={(e) => setDate(e.target.value)} />
          </div>
          <div className="flex gap-2">
            <button type="button" onClick={load} disabled={loading} className="btn-gold h-[42px]">
              {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : <RefreshCw className="h-4 w-4" />} Load
            </button>
            <button type="button" onClick={() => window.print()} className="btn-ghost h-[42px]">
              <Printer className="h-4 w-4" />
            </button>
          </div>
        </div>
        <p className="mt-2 text-[10px] text-ink-soft">
          First & second reservation chart · berth-level occupancy for every coach. Vacancy excludes RAC holds and waitlist.
        </p>
      </div>

      {error && (
        <div className="flex items-start gap-2 rounded-xl border border-rail-red/25 bg-rail-red/5 px-4 py-3 text-sm font-medium text-rail-red">
          <TriangleAlert className="mt-0.5 h-4 w-4 shrink-0" /> {error}
        </div>
      )}

      {data && (
        <>
          <div className="grid gap-3 sm:grid-cols-4">
            {[
              { label: "Chart capacity", value: data.totals.capacity, icon: Users },
              { label: "Occupied", value: data.totals.filled, icon: Ticket },
              { label: "Vacant", value: data.totals.capacity - data.totals.filled, icon: Armchair },
              { label: "Occupancy", value: `${occupancy}%`, icon: BedDouble },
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

          <div className="card p-5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <p className="eyebrow text-gold-700">Chart prepared</p>
                <h2 className="mt-1 font-display text-lg font-extrabold text-navy-900">{data.trainName} · {fmtDateShort(data.date)}</h2>
              </div>
              <span className="chip border-navy-900/10 bg-cream text-navy-800">{STATIONS.length} stations · Punjab division</span>
            </div>

            <div className="mt-4 flex flex-wrap gap-1.5">
              {data.coaches.map((c) => {
                const tone = classTone(c.classCode);
                const active = c.code === coach?.code;
                return (
                  <button
                    key={c.code}
                    type="button"
                    onClick={() => { setCoachCode(c.code); setQuery(""); }}
                    className={`rounded-lg border px-2.5 py-1.5 text-[11px] font-bold transition ${
                      active ? "border-navy-900 bg-navy-900 text-gold-300" : `${tone.bg} ${tone.border} ${tone.text} hover:border-navy-900/40`
                    }`}
                  >
                    {c.code}
                    <span className="ml-1.5 text-[9px] font-medium opacity-70">{c.filled}/{c.capacity}</span>
                  </button>
                );
              })}
            </div>

            {coach && (
              <div className="mt-4 rounded-xl border border-navy-900/10 bg-cream/40 p-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <p className="text-xs font-bold text-navy-900">
                    Coach {coach.code} · {CLASSES[coach.classCode as keyof typeof CLASSES]?.label} · {coach.position}th from locomotive
                  </p>
                  <div className="flex flex-wrap items-center gap-1.5">
                    {(["all", "occupied", "vacant"] as const).map((f) => (
                      <button
                        key={f}
                        type="button"
                        onClick={() => setFilter(f)}
                        className={`rounded-full border px-2.5 py-1 text-[10px] font-semibold capitalize transition ${
                          filter === f ? "border-navy-900 bg-navy-900 text-gold-300" : "border-navy-900/15 bg-white text-navy-800"
                        }`}
                      >
                        {f}
                      </button>
                    ))}
                    <div className="relative">
                      <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-ink-soft" />
                      <input
                        className="field w-44 py-1.5! pl-8 text-[11px]"
                        placeholder="Username or PNR"
                        value={query}
                        onChange={(e) => setQuery(e.target.value)}
                      />
                    </div>
                  </div>
                </div>

                <div className="scroll-thin mt-3 max-h-[520px] overflow-auto rounded-lg border border-navy-900/10 bg-white">
                  <table className="w-full min-w-[620px] border-collapse text-left text-[11px]">
                    <thead className="sticky top-0 bg-navy-950 text-cream">
                      <tr>
                        {["Berth", "Type", "Bay", "Status", "Roblox username", "Passenger", "PNR", "TTE"].map((h) => (
                          <th key={h} className="px-2.5 py-2 text-[8px] font-bold uppercase tracking-wider">{h}</th>
                        ))}
                      </tr>
                    </thead>
                    <tbody>
                      {rows.map((s) => (
                        <tr key={s.no} className={`border-t border-navy-900/5 ${s.status === "vacant" ? "bg-rail-green/5" : ""}`}>
                          <td className="px-2.5 py-1.5 font-bold text-navy-900">{s.no}</td>
                          <td className="px-2.5 py-1.5 text-ink-soft">{s.type}</td>
                          <td className="px-2.5 py-1.5 text-ink-soft">{s.bay}</td>
                          <td className="px-2.5 py-1.5">
                            <span className={`chip ${s.status === "occupied" ? "border-rail-red/25 bg-rail-red/5 text-rail-red" : "border-rail-green/25 bg-rail-green/5 text-rail-green"}`}>
                              {s.status === "occupied" ? "Occupied" : "Vacant"}
                            </span>
                          </td>
                          <td className="px-2.5 py-1.5 font-semibold text-navy-900">{s.roblox ? `@${s.roblox}` : "—"}</td>
                          <td className="px-2.5 py-1.5 text-ink-soft">{s.name ?? "—"}</td>
                          <td className="px-2.5 py-1.5 text-ink-soft">
                            {s.pnr ? <span className="mono">{s.pnr.slice(0, 3)}-{s.pnr.slice(3)}</span> : "—"}
                          </td>
                          <td className="px-2.5 py-1.5">
                            {s.tte === "checked" ? <span className="font-semibold text-rail-green">Checked</span> : s.tte === "ntu" ? <span className="font-semibold text-rail-red">NTU</span> : <span className="text-slate-400">—</span>}
                          </td>
                        </tr>
                      ))}
                      {rows.length === 0 && (
                        <tr><td colSpan={8} className="px-3 py-6 text-center text-ink-soft">No berths match this filter.</td></tr>
                      )}
                    </tbody>
                  </table>
                </div>
                <p className="mt-2 text-[10px] text-ink-soft">
                  Showing {rows.length} of {coach.seats.length} berths · {coach.filled} occupied · {coach.capacity - coach.filled} vacant · RAC {coach.availability.rac} · WL {coach.availability.wl}
                </p>
              </div>
            )}
          </div>
        </>
      )}
    </div>
  );
}
