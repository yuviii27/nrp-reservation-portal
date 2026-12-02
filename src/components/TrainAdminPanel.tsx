"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { CheckCircle2, Clock3, Loader2, RotateCcw, Save, TrainFront, TriangleAlert } from "lucide-react";
import type { Stop, Train } from "@/lib/types";
import { STATION_MAP } from "@/config/norsConfig";

interface AdminTrain extends Train {
  isCustom: boolean;
}

const DAYS = [
  { value: 0, label: "Sun" },
  { value: 1, label: "Mon" },
  { value: 2, label: "Tue" },
  { value: 3, label: "Wed" },
  { value: 4, label: "Thu" },
  { value: 5, label: "Fri" },
  { value: 6, label: "Sat" },
];

function clone(train: Train): Train {
  return JSON.parse(JSON.stringify(train)) as Train;
}

export default function TrainAdminPanel() {
  const [trains, setTrains] = useState<AdminTrain[]>([]);
  const [selected, setSelected] = useState("");
  const [draft, setDraft] = useState<Train | null>(null);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState("");
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  async function load() {
    setLoading(true);
    setError("");
    try {
      const res = await fetch("/api/admin/trains");
      const json = await res.json();
      if (!res.ok) throw new Error(json.error ?? "Could not load trains.");
      const rows = json.trains as AdminTrain[];
      setTrains(rows);
      setSelected((prev) => (rows.some((t) => t.number === prev) ? prev : rows[0]?.number ?? ""));
      setDraft((prev) => {
        const current = rows.find((t) => t.number === (prev?.number ?? ""));
        return current ? clone(current) : rows[0] ? clone(rows[0]) : null;
      });
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    void load();
  }, []);

  const current = useMemo(() => trains.find((t) => t.number === selected) ?? null, [trains, selected]);

  function choose(number: string) {
    setSelected(number);
    const train = trains.find((t) => t.number === number);
    setDraft(train ? clone(train) : null);
    setError("");
    setNotice("");
  }

  function field<K extends keyof Train>(key: K, value: Train[K]) {
    setDraft((prev) => (prev ? { ...prev, [key]: value } : prev));
  }

  function stopField(index: number, key: keyof Stop, value: string | number | null) {
    setDraft((prev) => {
      if (!prev) return prev;
      const stops = prev.stops.map((stop, i) => (i === index ? { ...stop, [key]: value } : stop));
      return { ...prev, stops };
    });
  }

  async function save() {
    if (!draft) return;
    setBusy("save");
    setError("");
    setNotice("");
    try {
      const res = await fetch("/api/admin/trains", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          number: draft.number,
          name: draft.name,
          loco: draft.loco,
          rake: draft.rake,
          speed: draft.speed,
          runsOn: draft.runsOn,
          pantry: draft.pantry,
          tagline: draft.tagline,
          stops: draft.stops,
        }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error ?? "Could not save the train.");
      setNotice(`${draft.number} ${draft.name} saved. New searches and bookings will use these timings.`);
      await load();
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setBusy("");
    }
  }

  async function reset() {
    if (!draft || !window.confirm(`Reset ${draft.number} to its original name and timings?`)) return;
    setBusy("reset");
    setError("");
    setNotice("");
    try {
      const res = await fetch("/api/admin/trains", {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ number: draft.number }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error ?? "Could not reset the train.");
      setNotice(`${draft.number} restored to the original schedule.`);
      await load();
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setBusy("");
    }
  }

  if (loading) {
    return <div className="card p-10 text-center"><Loader2 className="mx-auto h-5 w-5 animate-spin text-ink-soft" /></div>;
  }

  if (!draft) {
    return <div className="card p-6 text-sm text-rail-red">{error || "No trains found."}</div>;
  }

  return (
    <div className="space-y-5">
      <div className="card p-5">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <p className="eyebrow text-gold-700"><TrainFront className="h-3.5 w-3.5" /> Train manager</p>
            <h2 className="mt-1 font-display text-xl font-extrabold text-navy-900">Names, days and timings</h2>
            <p className="mt-1 text-xs text-ink-soft">
              Changes apply to search results, booking pages, reservation charts and the public track page. Existing PNRs keep the name and timing they were booked with.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            {current?.isCustom && <span className="chip border-gold-500/30 bg-gold-500/10 text-gold-800">CUSTOM</span>}
            <Link href={`/track?train=${draft.number}`} className="btn-ghost">Open track page</Link>
          </div>
        </div>

        <div className="mt-4 grid gap-3 sm:grid-cols-[1.2fr_1fr]">
          <div>
            <label className="field-label" htmlFor="train-select">Train</label>
            <select id="train-select" className="field" value={selected} onChange={(e) => choose(e.target.value)}>
              {trains.map((train) => (
                <option key={train.number} value={train.number}>
                  {train.number} · {train.name}{train.isCustom ? " · custom" : ""}
                </option>
              ))}
            </select>
          </div>
          <div className="flex items-end gap-2">
            <button type="button" onClick={save} disabled={busy !== ""} className="btn-gold">
              {busy === "save" ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />} Save train
            </button>
            <button type="button" onClick={reset} disabled={busy !== ""} className="btn-ghost">
              {busy === "reset" ? <Loader2 className="h-4 w-4 animate-spin" /> : <RotateCcw className="h-4 w-4" />} Reset
            </button>
          </div>
        </div>

        {error && <p className="mt-3 rounded-lg border border-rail-red/30 bg-rail-red/5 px-3 py-2 text-xs font-semibold text-rail-red"><TriangleAlert className="mr-1 inline h-3.5 w-3.5" />{error}</p>}
        {notice && <p className="mt-3 rounded-lg border border-rail-green/30 bg-rail-green/5 px-3 py-2 text-xs font-semibold text-rail-green"><CheckCircle2 className="mr-1 inline h-3.5 w-3.5" />{notice}</p>}
      </div>

      <div className="card p-5">
        <p className="eyebrow text-gold-700">Train identity</p>
        <div className="mt-3 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <div className="sm:col-span-2">
            <label className="field-label" htmlFor="train-name">Train name</label>
            <input id="train-name" className="field" value={draft.name} onChange={(e) => field("name", e.target.value)} maxLength={80} />
          </div>
          <div>
            <label className="field-label" htmlFor="train-number">Train number</label>
            <input id="train-number" className="field mono" value={draft.number} readOnly />
          </div>
          <div>
            <label className="field-label" htmlFor="train-speed">Maximum speed (km/h)</label>
            <input id="train-speed" type="number" min={40} max={200} className="field" value={draft.speed} onChange={(e) => field("speed", Number(e.target.value))} />
          </div>
          <div>
            <label className="field-label" htmlFor="train-loco">Locomotive</label>
            <input id="train-loco" className="field" value={draft.loco} onChange={(e) => field("loco", e.target.value)} maxLength={60} />
          </div>
          <div>
            <label className="field-label" htmlFor="train-rake">Rake type</label>
            <input id="train-rake" className="field" value={draft.rake} onChange={(e) => field("rake", e.target.value)} maxLength={80} />
          </div>
          <div className="sm:col-span-2">
            <label className="field-label" htmlFor="train-tagline">Tagline</label>
            <input id="train-tagline" className="field" value={draft.tagline} onChange={(e) => field("tagline", e.target.value)} maxLength={160} />
          </div>
          <label className="flex items-center gap-2 self-end text-xs font-semibold text-navy-900">
            <input type="checkbox" checked={draft.pantry} onChange={(e) => field("pantry", e.target.checked)} className="h-4 w-4 accent-gold-600" />
            Pantry car available
          </label>
        </div>

        <div className="mt-4">
          <p className="field-label">Running days</p>
          <div className="mt-1 flex flex-wrap gap-1.5">
            {DAYS.map((day) => {
              const active = draft.runsOn.includes(day.value);
              return (
                <button
                  key={day.value}
                  type="button"
                  onClick={() => field("runsOn", active ? draft.runsOn.filter((d) => d !== day.value) : [...draft.runsOn, day.value].sort())}
                  className={`rounded-lg border px-3 py-1.5 text-[11px] font-bold transition ${active ? "border-navy-900 bg-navy-900 text-gold-300" : "border-navy-900/15 bg-white text-ink-soft"}`}
                >
                  {day.label}
                </button>
              );
            })}
          </div>
        </div>
      </div>

      <div className="card p-5">
        <div className="flex flex-wrap items-start justify-between gap-2">
          <div>
            <p className="eyebrow text-gold-700"><Clock3 className="h-3.5 w-3.5" /> Stop timings</p>
            <h2 className="mt-1 font-display text-lg font-extrabold text-navy-900">Route schedule</h2>
          </div>
          <span className="chip border-navy-900/10 bg-cream text-ink-soft">24-hour time · first departure and last arrival are required</span>
        </div>

        <div className="mt-4 overflow-x-auto rounded-xl border border-navy-900/10">
          <table className="w-full min-w-[880px] border-collapse text-left text-[11px]">
            <thead>
              <tr className="bg-navy-950 text-white">
                {["#", "Station", "Arrival", "Departure", "Platform", "Halt (min)", "Distance (km)", "Day"].map((h) => (
                  <th key={h} className="px-3 py-2 text-[9px] font-bold uppercase tracking-wider">{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {draft.stops.map((stop, index) => (
                <tr key={stop.code} className="border-t border-navy-900/10 odd:bg-white even:bg-cream/50">
                  <td className="px-3 py-2 font-bold text-ink-soft">{index + 1}</td>
                  <td className="px-3 py-2">
                    <span className="block font-bold text-navy-900">{STATION_MAP[stop.code]?.name ?? stop.code}</span>
                    <span className="mono text-[9px] text-ink-soft">{stop.code}</span>
                  </td>
                  <td className="px-3 py-2">
                    <input type="time" className="field w-[112px] px-2! py-1.5! text-[11px]" value={stop.arr ?? ""} disabled={index === 0} onChange={(e) => stopField(index, "arr", e.target.value || null)} aria-label={`${stop.code} arrival`} />
                  </td>
                  <td className="px-3 py-2">
                    <input type="time" className="field w-[112px] px-2! py-1.5! text-[11px]" value={stop.dep ?? ""} disabled={index === draft.stops.length - 1} onChange={(e) => stopField(index, "dep", e.target.value || null)} aria-label={`${stop.code} departure`} />
                  </td>
                  <td className="px-3 py-2">
                    <input className="field w-[64px] px-2! py-1.5! text-[11px]" value={stop.platform} onChange={(e) => stopField(index, "platform", e.target.value)} maxLength={4} aria-label={`${stop.code} platform`} />
                  </td>
                  <td className="px-3 py-2">
                    <input type="number" min={0} max={60} className="field w-[72px] px-2! py-1.5! text-[11px]" value={stop.halt ?? 0} onChange={(e) => stopField(index, "halt", Number(e.target.value))} aria-label={`${stop.code} halt`} />
                  </td>
                  <td className="px-3 py-2">
                    <input type="number" min={0} max={5000} className="field w-[82px] px-2! py-1.5! text-[11px]" value={stop.distance} onChange={(e) => stopField(index, "distance", Number(e.target.value))} aria-label={`${stop.code} distance`} />
                  </td>
                  <td className="px-3 py-2">
                    <select className="field w-[62px] px-2! py-1.5! text-[11px]" value={stop.day} onChange={(e) => stopField(index, "day", Number(e.target.value))} aria-label={`${stop.code} day`}>
                      <option value={0}>0</option>
                      <option value={1}>1</option>
                      <option value={2}>2</option>
                    </select>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p className="mt-2 text-[10px] text-ink-soft">Station order is locked so bookings and seat maps stay valid. Use the reset button to restore the original schedule.</p>
      </div>
    </div>
  );
}
