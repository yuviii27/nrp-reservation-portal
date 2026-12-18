"use client";

import { useCallback, useEffect, useState } from "react";
import { Activity, ArrowRight, CalendarDays, Clock3, Loader2, MapPin, RefreshCw, TrainFront, TriangleAlert } from "lucide-react";
import type { Stop } from "@/lib/types";
import { formatDateLong, fmtDuration, todayIST } from "@/lib/rail";
import { DAY_LETTERS, fmtDateShort } from "@/lib/ui";

type StopState = "passed" | "current" | "upcoming";

interface TrackStop extends Stop {
  station: string;
}

interface LiveState {
  status: "SCHEDULED" | "BOARDING" | "RUNNING" | "AT_STATION" | "ARRIVED" | "COMPLETED" | "NOT_RUNNING";
  label: string;
  detail: string;
  lastStop: string | null;
  nextStop: string | null;
  nextEta: string | null;
  platform: string | null;
  progress: number;
  delayMinutes: number;
  stopStates: StopState[];
}

interface TimetableRow {
  number: string;
  name: string;
  direction: string;
  loco: string;
  rake: string;
  speed: number;
  runsOn: number[];
  pantry: boolean;
  classes: string[];
  origin: { code: string; name: string; dep: string | null; platform: string };
  destination: { code: string; name: string; arr: string | null; platform: string };
  duration: number;
}

interface TrackData {
  date: string;
  train: TimetableRow & { stops: TrackStop[] };
  live: LiveState;
  timetable: TimetableRow[];
}

function stateLabel(state: StopState) {
  return state === "passed" ? "PASSED" : state === "current" ? "HERE" : "UPCOMING";
}

export default function TrainTracker({ initialTrain, initialDate }: { initialTrain: string; initialDate: string }) {
  const [trainNo, setTrainNo] = useState(initialTrain);
  const [date, setDate] = useState(initialDate);
  const [data, setData] = useState<TrackData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [refreshedAt, setRefreshedAt] = useState("");

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const res = await fetch(`/api/trains/track?trainNo=${encodeURIComponent(trainNo)}&date=${encodeURIComponent(date)}`);
      const json = await res.json();
      if (!res.ok) throw new Error(json.error ?? "Could not load the train.");
      setData(json as TrackData);
      setRefreshedAt(new Date().toLocaleTimeString("en-IN", { hour: "2-digit", minute: "2-digit", second: "2-digit", timeZone: "Asia/Kolkata" }));
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setLoading(false);
    }
  }, [trainNo, date]);

  useEffect(() => {
    void load();
    const timer = window.setInterval(() => void load(), 30_000);
    return () => window.clearInterval(timer);
  }, [load]);

  const train = data?.train;
  const live = data?.live;
  const statusTone =
    live?.status === "RUNNING" || live?.status === "AT_STATION"
      ? "border-rail-green/30 bg-rail-green/10 text-rail-green"
      : live?.status === "BOARDING"
        ? "border-gold-500/30 bg-gold-500/10 text-gold-800"
        : live?.status === "NOT_RUNNING"
          ? "border-rail-red/30 bg-rail-red/10 text-rail-red"
          : "border-white/20 bg-white/10 text-cream/70";

  return (
    <div className="space-y-5">
      <div className="card p-5">
        <div className="grid gap-3 sm:grid-cols-[1.4fr_1fr_auto] sm:items-end">
          <div>
            <label className="field-label" htmlFor="track-train">Train</label>
            <select id="track-train" className="field" value={trainNo} onChange={(e) => setTrainNo(e.target.value)}>
              {(data?.timetable ?? []).map((t) => (
                <option key={t.number} value={t.number}>{t.number} · {t.name}</option>
              ))}
            </select>
          </div>
          <div>
            <label className="field-label" htmlFor="track-date">Journey date</label>
            <input id="track-date" type="date" className="field" value={date} onChange={(e) => setDate(e.target.value)} />
          </div>
          <button type="button" onClick={() => void load()} disabled={loading} className="btn-gold h-[42px]">
            {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : <RefreshCw className="h-4 w-4" />} Refresh
          </button>
        </div>
        <div className="mt-2 flex flex-wrap items-center justify-between gap-2 text-[10px] text-ink-soft">
          <span className="inline-flex items-center gap-1.5"><Activity className="h-3 w-3 text-rail-green" /> Schedule-based live tracking · refreshes every 30 seconds</span>
          {refreshedAt && <span>Updated {refreshedAt} IST</span>}
        </div>
      </div>

      {error && (
        <div className="flex items-start gap-2 rounded-xl border border-rail-red/25 bg-rail-red/5 px-4 py-3 text-sm font-medium text-rail-red">
          <TriangleAlert className="mt-0.5 h-4 w-4 shrink-0" /> {error}
        </div>
      )}

      {data && train && live && (
        <>
          <section className="relative overflow-hidden rounded-2xl border border-white/10 bg-navy-950 p-5 text-cream shadow-card sm:p-6">
            <div className="absolute -right-16 -top-20 h-56 w-56 rounded-full bg-gold-500/20 blur-3xl" />
            <div className="relative">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <p className="eyebrow text-gold-400"><TrainFront className="h-3.5 w-3.5" /> {train.number} · {train.direction}</p>
                  <h2 className="mt-1 font-display text-2xl font-extrabold sm:text-3xl">{train.name}</h2>
                  <p className="mt-1 text-xs text-cream/55">{formatDateLong(date)} · {train.loco} · {train.rake}</p>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <span className={`chip border ${statusTone}`}>{live.status === "RUNNING" ? <><i className="h-1.5 w-1.5 animate-pulse-soft rounded-full bg-current" /> LIVE</> : live.label.toUpperCase()}</span>
                  <span className="chip border border-white/15 bg-white/5 text-cream/70">{live.delayMinutes === 0 ? "ON TIME" : `+${live.delayMinutes} MIN`}</span>
                </div>
              </div>

              <div className="mt-5 grid gap-3 sm:grid-cols-3">
                <div className="rounded-xl border border-white/10 bg-white/5 px-3 py-3">
                  <p className="text-[9px] font-bold uppercase tracking-[0.16em] text-cream/45">Last reported</p>
                  <p className="mt-1 font-display text-sm font-extrabold text-cream">{live.lastStop ? train.stops.find((s) => s.code === live.lastStop)?.station ?? live.lastStop : "Not departed"}</p>
                  <p className="mt-0.5 text-[10px] text-cream/45">{live.detail}</p>
                </div>
                <div className="rounded-xl border border-gold-500/25 bg-gold-500/10 px-3 py-3">
                  <p className="text-[9px] font-bold uppercase tracking-[0.16em] text-gold-300">Next stop</p>
                  <p className="mt-1 font-display text-sm font-extrabold text-gold-200">{live.nextStop ? train.stops.find((s) => s.code === live.nextStop)?.station ?? live.nextStop : "Destination reached"}</p>
                  <p className="mt-0.5 text-[10px] text-gold-200/70">{live.nextEta ? `ETA ${live.nextEta}` : "—"} {live.platform ? `· PF ${live.platform}` : ""}</p>
                </div>
                <div className="rounded-xl border border-white/10 bg-white/5 px-3 py-3">
                  <p className="text-[9px] font-bold uppercase tracking-[0.16em] text-cream/45">Journey progress</p>
                  <p className="mt-1 font-display text-2xl font-extrabold text-cream">{live.progress}%</p>
                  <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-white/10">
                    <div className="h-full rounded-full bg-gold-400 transition-all duration-700" style={{ width: `${live.progress}%` }} />
                  </div>
                </div>
              </div>

              <div className="mt-4 flex flex-wrap gap-x-5 gap-y-2 text-[11px] text-cream/55">
                <span className="inline-flex items-center gap-1.5"><MapPin className="h-3.5 w-3.5 text-gold-400" /> {train.origin.name} → {train.destination.name}</span>
                <span className="inline-flex items-center gap-1.5"><Clock3 className="h-3.5 w-3.5 text-gold-400" /> {train.duration ? fmtDuration(train.duration) : "—"}</span>
                <span className="inline-flex items-center gap-1.5"><CalendarDays className="h-3.5 w-3.5 text-gold-400" /> Runs {train.runsOn.map((d) => DAY_LETTERS[d]).join(" ")}</span>
              </div>
            </div>
          </section>

          <div className="grid gap-5 lg:grid-cols-[1.15fr_0.85fr]">
            <div className="card p-5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <p className="eyebrow text-gold-700">Stop-by-stop</p>
                  <h2 className="mt-1 font-display text-lg font-extrabold text-navy-900">Live journey timeline</h2>
                </div>
                <span className="chip border-navy-900/10 bg-cream text-ink-soft">{date === todayIST() ? "Today" : fmtDateShort(date)}</span>
              </div>
              <div className="mt-4 space-y-1">
                {train.stops.map((stop, index) => {
                  const state = live.stopStates[index] ?? "upcoming";
                  return (
                    <div key={`${stop.code}-${index}`} className={`relative flex gap-3 rounded-xl px-2 py-2 ${state === "current" ? "bg-gold-500/10" : ""}`}>
                      <div className="flex w-5 shrink-0 flex-col items-center">
                        <span className={`mt-1 h-2.5 w-2.5 rounded-full ${state === "passed" ? "bg-rail-green" : state === "current" ? "bg-gold-500 ring-4 ring-gold-500/20" : "bg-navy-900/15"}`} />
                        {index < train.stops.length - 1 && <span className={`mt-1 w-px flex-1 ${state === "passed" ? "bg-rail-green/40" : "bg-navy-900/10"}`} />}
                      </div>
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-baseline justify-between gap-2">
                          <p className="text-xs font-bold text-navy-900">{stop.station} <span className="mono text-[9px] font-medium text-ink-soft">({stop.code})</span></p>
                          <span className={`text-[9px] font-bold uppercase tracking-wider ${state === "current" ? "text-gold-700" : state === "passed" ? "text-rail-green" : "text-ink-soft"}`}>{stateLabel(state)}</span>
                        </div>
                        <p className="mt-0.5 text-[10px] text-ink-soft">
                          Arr <strong className="text-navy-800">{stop.arr ?? "—"}</strong> · Dep <strong className="text-navy-800">{stop.dep ?? "—"}</strong> · PF {stop.platform} · {stop.distance} km{stop.halt ? ` · ${stop.halt} min halt` : ""}
                        </p>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            <div className="card p-5">
              <p className="eyebrow text-gold-700">Quick facts</p>
              <dl className="mt-3 space-y-2 text-[11px]">
                {[
                  ["Classes", train.classes.join(" · ")],
                  ["Pantry", train.pantry ? "Available" : "Not available"],
                  ["Stops", String(train.stops.length)],
                  ["Direction", train.direction === "UP" ? "Up (ASR → BEAS)" : "Down (BEAS → ASR)"],
                ].map(([label, value]) => (
                  <div key={label} className="flex items-center justify-between gap-3 border-b border-navy-900/5 pb-2 last:border-0 last:pb-0">
                    <dt className="text-ink-soft">{label}</dt>
                    <dd className="font-semibold text-navy-900">{value}</dd>
                  </div>
                ))}
              </dl>
            </div>
          </div>

          <div className="card p-5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <p className="eyebrow text-gold-700">Full timetable</p>
                <h2 className="mt-1 font-display text-lg font-extrabold text-navy-900">All NRP services</h2>
              </div>
              <span className="chip border-navy-900/10 bg-cream text-ink-soft">Times in IST</span>
            </div>
            <div className="mt-4 overflow-x-auto rounded-xl border border-navy-900/10">
              <table className="w-full min-w-[820px] border-collapse text-left text-[11px]">
                <thead>
                  <tr className="bg-navy-950 text-white">
                    {["Train", "Route", "Departs", "Arrives", "Duration", "Runs", "Loco", ""].map((h) => (
                      <th key={h} className="px-3 py-2 text-[9px] font-bold uppercase tracking-wider">{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {data.timetable.map((t) => (
                    <tr key={t.number} className={`border-t border-navy-900/10 ${t.number === trainNo ? "bg-gold-500/10" : "odd:bg-white even:bg-cream/50"}`}>
                      <td className="px-3 py-2">
                        <span className="mono block font-bold text-navy-900">{t.number}</span>
                        <span className="block text-[9px] text-ink-soft">{t.name}</span>
                      </td>
                      <td className="px-3 py-2">{t.origin.code} <ArrowRight className="inline h-3 w-3 text-gold-600" /> {t.destination.code}</td>
                      <td className="px-3 py-2 font-semibold text-navy-800">{t.origin.dep ?? "—"}<span className="block text-[9px] text-ink-soft">PF {t.origin.platform}</span></td>
                      <td className="px-3 py-2 font-semibold text-navy-800">{t.destination.arr ?? "—"}<span className="block text-[9px] text-ink-soft">PF {t.destination.platform}</span></td>
                      <td className="px-3 py-2">{fmtDuration(t.duration)}</td>
                      <td className="px-3 py-2"><span className="mono text-[9px]">{t.runsOn.map((d) => DAY_LETTERS[d]).join(" ")}</span></td>
                      <td className="px-3 py-2">{t.loco}</td>
                      <td className="px-3 py-2">
                        <button type="button" onClick={() => setTrainNo(t.number)} className="rounded-md border border-navy-900/15 bg-white px-2 py-1 text-[10px] font-bold text-navy-800 hover:border-gold-500/50">
                          Track
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </>
      )}
    </div>
  );
}
