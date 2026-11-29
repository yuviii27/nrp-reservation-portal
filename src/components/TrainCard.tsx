"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowRight,
  Map,
  BadgeCheck,
  ChevronDown,
  Clock3,
  Coffee,
  Loader2,
  MapPin,
  Navigation,
  TrainFront,
  UtensilsCrossed,
} from "lucide-react";
import type { SearchClass, SearchTrain } from "@/lib/search";
import type { SeatChoice } from "@/lib/bookingService";
import { fmtDateShort, fmtDay, statusTone } from "@/lib/ui";
import { fmtDuration } from "@/lib/rail";
import RakeDiagram from "./RakeDiagram";
import SeatMap from "./SeatMap";
import Modal from "./Modal";

interface RangeItem {
  date: string;
  label: string;
  tone: "green" | "amber" | "red" | "muted";
  available: number;
  rac: number;
  wl: number;
}

interface Props {
  train: SearchTrain;
  date: string;
  from: string;
  to: string;
  quota: string;
  classFilter: string;
}

const DAY_ORDER = [1, 2, 3, 4, 5, 6, 0];
const DAY_LABEL: Record<number, string> = { 0: "S", 1: "M", 2: "T", 3: "W", 4: "T", 5: "F", 6: "S" };

export default function TrainCard({ train, date, from, to, quota, classFilter }: Props) {
  const router = useRouter();
  const [activeClass, setActiveClass] = useState<string>(train.classes[0]?.classCode ?? "");
  const [openClass, setOpenClass] = useState<string | null>(null);
  const [ranges, setRanges] = useState<Record<string, RangeItem[]>>({});
  const [loadingClass, setLoadingClass] = useState<string | null>(null);
  const [mapOpen, setMapOpen] = useState(false);
  const [selected, setSelected] = useState<SeatChoice[]>([]);

  function openAvailability(c: SearchClass) {
    setActiveClass(c.classCode);
    if (openClass === c.classCode) {
      setOpenClass(null);
      return;
    }
    setOpenClass(c.classCode);
    if (ranges[c.classCode]) return;
    setLoadingClass(c.classCode);
    const q = new URLSearchParams({ trainNo: train.number, class: c.classCode, date, quota, days: "6" });
    fetch(`/api/availability?${q}`)
      .then((r) => r.json())
      .then((json) => setRanges((prev) => ({ ...prev, [c.classCode]: json.range ?? [] })))
      .catch(() => setRanges((prev) => ({ ...prev, [c.classCode]: [] })))
      .finally(() => setLoadingClass(null));
  }

  const bookHref = `/book?train=${train.number}&class=${activeClass}&date=${date}&from=${from}&to=${to}&quota=${encodeURIComponent(quota)}`;
  const continueHref = `${bookHref}&seats=${selected.map((s) => `${s.coach}-${s.seat}`).join(",")}`;

  return (
    <article className="card min-w-0 overflow-hidden">
      <div className="flex flex-col gap-4 p-5 lg:flex-row lg:items-start lg:justify-between">
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <span className="rounded-md bg-navy-900 px-2 py-0.5 font-display text-[11px] font-bold text-gold-300">{train.number}</span>
            <h3 className="font-display text-lg font-extrabold text-navy-900">{train.name}</h3>
            <span className="chip border-gold-600/25 bg-gold-100 text-gold-700">
              <TrainFront className="h-3 w-3" /> Loco: {train.loco}
            </span>
            {train.pantry ? (
              <span className="chip border-rail-green/25 bg-rail-green/10 text-rail-green">
                <UtensilsCrossed className="h-3 w-3" /> Pantry
              </span>
            ) : (
              <span className="chip border-slate-200 bg-slate-50 text-slate-500">
                <Coffee className="h-3 w-3" /> No pantry
              </span>
            )}
          </div>
          <p className="mt-1 text-[11px] text-ink-soft">
            {train.rake} · max {train.speed} km/h · {train.tagline}
          </p>

          <div className="mt-4 flex items-center gap-3 sm:gap-5">
            <div className="text-left">
              <p className="font-display text-2xl font-extrabold leading-none text-navy-900">{train.from.dep}</p>
              <p className="mt-1 text-[11px] font-semibold text-navy-800">{train.from.code}</p>
              <p className="text-[10px] text-ink-soft">PF {train.from.platform}</p>
            </div>
            <div className="flex min-w-[92px] flex-1 flex-col items-center">
              <p className="text-[10px] font-semibold uppercase tracking-wider text-ink-soft">{fmtDuration(train.duration)}</p>
              <div className="my-1 flex w-full items-center gap-1">
                <span className="h-2 w-2 rounded-full border-2 border-gold-500" />
                <span className="h-px flex-1 border-t border-dashed border-navy-900/30" />
                <ArrowRight className="h-3.5 w-3.5 text-gold-600" />
              </div>
              <p className="text-[10px] text-ink-soft">{train.distance} km · {fmtDateShort(date)}</p>
            </div>
            <div className="text-right">
              <p className="font-display text-2xl font-extrabold leading-none text-navy-900">{train.to.arr}</p>
              <p className="mt-1 text-[11px] font-semibold text-navy-800">{train.to.code}</p>
              <p className="text-[10px] text-ink-soft">PF {train.to.platform}</p>
            </div>
          </div>

          <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1.5 text-[10px] text-ink-soft">
            <span className="inline-flex items-center gap-1"><MapPin className="h-3 w-3" /> Boarding change allowed</span>
            <span className="inline-flex items-center gap-1"><Navigation className="h-3 w-3" /> {train.stops.length} halts</span>
            <span className="inline-flex items-center gap-1"><BadgeCheck className="h-3 w-3" /> Instant PNR</span>
            <span className="flex items-center gap-1">
              <Clock3 className="h-3 w-3" /> Runs
              <span className="ml-1 flex gap-0.5">
                {DAY_ORDER.map((d) => (
                  <span
                    key={d}
                    className={`flex h-4 w-4 items-center justify-center rounded text-[8px] font-bold ${
                      train.runsOn.includes(d) ? "bg-navy-900 text-gold-300" : "bg-slate-100 text-slate-300"
                    }`}
                  >
                    {DAY_LABEL[d]}
                  </span>
                ))}
              </span>
            </span>
          </div>
        </div>

        <div className="flex shrink-0 flex-col gap-2 lg:w-56">
          <Link href={bookHref} className="btn-gold w-full">
            Book Now <ArrowRight className="h-4 w-4" />
          </Link>
          <button
            type="button"
            onClick={() => {
              setSelected([]);
              setMapOpen(true);
            }}
            className="btn-ghost w-full"
          >
            <Map className="h-4 w-4" /> Live Seat Map
          </button>
          <p className="text-center text-[10px] text-ink-soft">
            Virtual fare <span className="font-bold text-rail-green">₹0.00</span> · no payment
          </p>
        </div>
      </div>

      <div className="border-t border-navy-900/8 bg-cream/40 px-5 py-4">
        <RakeDiagram composition={train.composition} compact />

        <div className="mt-4 grid gap-2 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5">
          {train.classes.map((c) => {
            const tone = statusTone(c.tone === "green" ? "CNF" : c.tone === "amber" ? "RAC 1" : "GNWL1/WL1");
            const active = activeClass === c.classCode;
            return (
              <button
                key={c.classCode}
                type="button"
                onClick={() => openAvailability(c)}
                className={`rounded-xl border p-3 text-left transition ${
                  active ? "border-navy-900/40 bg-white shadow-sm" : "border-navy-900/10 bg-white/70 hover:border-gold-500/60 hover:bg-white"
                }`}
              >
                <div className="flex items-center justify-between">
                  <span className="font-display text-sm font-extrabold text-navy-900">{c.classCode}</span>
                  <span className={`h-2 w-2 rounded-full ${tone.dot}`} />
                </div>
                <p className="mt-0.5 text-[10px] text-ink-soft">{c.label}</p>
                <p className={`mt-1.5 text-[11px] font-bold ${tone.text}`}>{c.statusLabel}</p>
                <div className="mt-1 flex items-center justify-between text-[10px]">
                  <span className="text-ink-soft">₹0.00</span>
                  <ChevronDown className={`h-3.5 w-3.5 text-ink-soft transition ${openClass === c.classCode ? "rotate-180" : ""}`} />
                </div>
              </button>
            );
          })}
        </div>

        {openClass && (
          <div className="mt-3 rounded-xl border border-navy-900/10 bg-white p-3">
            <div className="mb-2 flex items-center justify-between">
              <p className="text-[10px] font-bold uppercase tracking-[0.16em] text-ink-soft">
                {openClass} availability · next 6 days
              </p>
              {loadingClass === openClass && <Loader2 className="h-3.5 w-3.5 animate-spin text-gold-600" />}
            </div>
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-6">
              {(ranges[openClass] ?? []).map((r) => (
                <Link
                  key={r.date}
                  href={`/book?train=${train.number}&class=${openClass}&date=${r.date}&from=${from}&to=${to}&quota=${encodeURIComponent(quota)}`}
                  className={`rounded-lg border p-2 text-center transition hover:border-gold-500 ${
                    r.tone === "muted"
                      ? "border-slate-200 bg-slate-50 opacity-70"
                      : r.tone === "green"
                        ? "border-rail-green/25 bg-rail-green/5"
                        : r.tone === "amber"
                          ? "border-rail-amber/25 bg-rail-amber/5"
                          : "border-rail-red/25 bg-rail-red/5"
                  }`}
                >
                  <p className="text-[10px] font-semibold text-navy-900">
                    {fmtDay(r.date)} {fmtDateShort(r.date)}
                  </p>
                  <p
                    className={`mt-0.5 text-[10px] font-bold ${
                      r.tone === "green" ? "text-rail-green" : r.tone === "amber" ? "text-gold-700" : r.tone === "red" ? "text-rail-red" : "text-slate-400"
                    }`}
                  >
                    {r.label}
                  </p>
                  <p className="text-[9px] text-ink-soft">₹0.00</p>
                </Link>
              ))}
              {loadingClass === openClass && (ranges[openClass]?.length ?? 0) === 0 && (
                <p className="col-span-full py-2 text-center text-[11px] text-ink-soft">Fetching availability…</p>
              )}
            </div>
          </div>
        )}
      </div>

      <Modal
        open={mapOpen}
        onClose={() => setMapOpen(false)}
        title={`Live seat map · ${train.number}`}
        subtitle={`${train.name} · ${activeClass} · ${fmtDateShort(date)} · ${from} → ${to}`}
        wide
      >
        {activeClass && (
          <SeatMap
            trainNo={train.number}
            classCode={activeClass as SearchClass["classCode"]}
            date={date}
            mode="select"
            maxSelect={6}
            selected={selected}
            onChange={setSelected}
          />
        )}
        <div className="mt-4 flex flex-col items-center justify-between gap-3 rounded-xl bg-navy-900 px-4 py-3 sm:flex-row">
          <p className="text-xs text-cream/70">
            {selected.length > 0
              ? `${selected.length} berth(s) locked · ${selected.map((s) => `${s.coach}-${s.seat}`).join(", ")}`
              : "Pick exact berths, or continue and let the system allot them."}
          </p>
          <button
            type="button"
            className="btn-gold w-full sm:w-auto"
            onClick={() => {
              setMapOpen(false);
              router.push(continueHref);
            }}
          >
            Continue to booking <ArrowRight className="h-4 w-4" />
          </button>
        </div>
      </Modal>
    </article>
  );
}
