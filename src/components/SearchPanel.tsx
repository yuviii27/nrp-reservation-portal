"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { ArrowLeftRight, CalendarDays, Search, Sparkles, Ticket } from "lucide-react";
import { BERTH_PREFERENCES, QUOTAS, STATIONS } from "@/config/norsConfig";

interface Props {
  today: string;
  defaults?: { from?: string; to?: string; date?: string; class?: string; quota?: string };
  variant?: "hero" | "page";
}

const CLASS_OPTIONS = ["ALL", "1A", "2A", "3A", "3E", "SL", "2S", "CC", "EC", "EA"];

export default function SearchPanel({ today, defaults, variant = "hero" }: Props) {
  const router = useRouter();
  const [from, setFrom] = useState(defaults?.from ?? "ASR");
  const [to, setTo] = useState(defaults?.to ?? "UMB");
  const [date, setDate] = useState(defaults?.date ?? today);
  const [cls, setCls] = useState(defaults?.class ?? "ALL");
  const [quota, setQuota] = useState(defaults?.quota ?? "GENERAL");
  const [error, setError] = useState("");

  const stations = useMemo(() => STATIONS, []);

  function swap() {
    setFrom(to);
    setTo(from);
  }

  function submit(e: React.FormEvent) {
    e.preventDefault();
    if (from === to) {
      setError("Origin and destination must be different stations.");
      return;
    }
    setError("");
    const q = new URLSearchParams({ from, to, date, class: cls, quota });
    router.push(`/search?${q.toString()}`);
  }

  return (
    <form
      onSubmit={submit}
      className={`card relative overflow-hidden p-4 sm:p-5 ${variant === "hero" ? "shadow-float ring-1 ring-white/60" : ""}`}
    >
      <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
        <div>
          <p className="eyebrow text-gold-700">
            <Ticket className="h-3.5 w-3.5" /> Reservation desk
          </p>
          <h2 className="mt-1 font-display text-lg font-extrabold text-navy-900">Plan your journey</h2>
        </div>
        <span className="chip border-rail-green/30 bg-rail-green/10 text-rail-green">
          <Sparkles className="h-3 w-3" /> All fares ₹0.00
        </span>
      </div>

      <div className="grid gap-3 md:grid-cols-12">
        <div className="md:col-span-4">
          <label className="field-label" htmlFor="from">From</label>
          <select id="from" className="field" value={from} onChange={(e) => setFrom(e.target.value)}>
            {stations.map((s) => (
              <option key={s.code} value={s.code}>{s.name} ({s.code})</option>
            ))}
          </select>
        </div>

        <div className="flex items-end justify-center md:col-span-1">
          <button
            type="button"
            onClick={swap}
            aria-label="Swap origin and destination"
            className="mb-0.5 inline-flex h-10 w-10 items-center justify-center rounded-full border border-navy-900/15 bg-cream text-navy-900 transition hover:rotate-180 hover:border-gold-500 hover:bg-gold-100"
          >
            <ArrowLeftRight className="h-4 w-4" />
          </button>
        </div>

        <div className="md:col-span-4">
          <label className="field-label" htmlFor="to">To</label>
          <select id="to" className="field" value={to} onChange={(e) => setTo(e.target.value)}>
            {stations.map((s) => (
              <option key={s.code} value={s.code}>{s.name} ({s.code})</option>
            ))}
          </select>
        </div>

        <div className="md:col-span-3">
          <label className="field-label" htmlFor="date">Travel date</label>
          <div className="relative">
            <CalendarDays className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-soft" />
            <input id="date" type="date" min={today} value={date} onChange={(e) => setDate(e.target.value)} className="field pl-9" required />
          </div>
        </div>

        <div className="md:col-span-3">
          <label className="field-label" htmlFor="class">Class</label>
          <select id="class" className="field" value={cls} onChange={(e) => setCls(e.target.value)}>
            <option value="ALL">All Classes</option>
            {CLASS_OPTIONS.filter((c) => c !== "ALL").map((c) => (
              <option key={c} value={c}>{c}</option>
            ))}
          </select>
        </div>

        <div className="md:col-span-5">
          <label className="field-label" htmlFor="quota">Quota</label>
          <select id="quota" className="field" value={quota} onChange={(e) => setQuota(e.target.value)}>
            {QUOTAS.map((q) => (
              <option key={q} value={q}>{q}</option>
            ))}
          </select>
        </div>

        <div className="md:col-span-4">
          <label className="field-label opacity-0" htmlFor="go">Search</label>
          <button id="go" type="submit" className="btn-gold h-[42px] w-full">
            <Search className="h-4 w-4" /> Search Trains
          </button>
        </div>
      </div>

      {error && <p className="mt-3 rounded-lg border border-rail-red/25 bg-rail-red/5 px-3 py-2 text-xs font-medium text-rail-red">{error}</p>}

      <div className="mt-4 flex flex-wrap items-center gap-2 border-t border-navy-900/8 pt-3">
        <span className="text-[10px] font-semibold uppercase tracking-[0.18em] text-ink-soft">Quick routes</span>
        {[
          { from: "ASR", to: "UMB", label: "Amritsar → Ambala" },
          { from: "ASR", to: "LDH", label: "Amritsar → Ludhiana" },
          { from: "JUC", to: "UMB", label: "Jalandhar → Ambala" },
          { from: "LDH", to: "ASR", label: "Ludhiana → Amritsar" },
        ].map((r) => (
          <button
            key={r.label}
            type="button"
            onClick={() => { setFrom(r.from); setTo(r.to); setError(""); }}
            className="rounded-full border border-navy-900/10 bg-cream/70 px-2.5 py-1 text-[11px] font-medium text-navy-800 transition hover:border-gold-500 hover:bg-gold-100"
          >
            {r.label}
          </button>
        ))}
      </div>
      <p className="mt-2 text-[10px] text-ink-soft">
        Quota options include NORS Staff Duty Pass. Berth preferences: {BERTH_PREFERENCES.slice(1, 4).join(" / ")} and more at booking.
      </p>
    </form>
  );
}
