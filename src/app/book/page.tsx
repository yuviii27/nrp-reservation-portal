import Link from "next/link";
import { ArrowLeft, ArrowRight, CalendarDays, MapPin, TrainFront, TriangleAlert } from "lucide-react";
import BookingFlow from "@/components/BookingFlow";
import RakeDiagram from "@/components/RakeDiagram";
import { CLASSES, STATION_MAP, TRAIN_MAP } from "@/config/norsConfig";
import { classCoaches, formatDateLong, journeyMinutes, routeSlice, todayIST, trainRunsOn } from "@/lib/rail";
import { classAvailability, loadStore } from "@/lib/store";
import { loadSettings } from "@/lib/settingsStore";
import type { ClassCode } from "@/lib/types";
import type { SeatChoice } from "@/lib/bookingService";

export const dynamic = "force-dynamic";

type SP = Promise<Record<string, string | string[] | undefined>>;
const one = (v: string | string[] | undefined, f: string) => (Array.isArray(v) ? v[0] ?? f : v ?? f);

export default async function BookPage({ searchParams }: { searchParams: SP }) {
  const sp = await searchParams;
  await loadStore();
  const settings = await loadSettings();
  const today = todayIST();
  const trainNo = one(sp.train, "11701");
  const classCode = one(sp.class, "3A") as ClassCode;
  const date = one(sp.date, today);
  const from = one(sp.from, "ASR").toUpperCase();
  const to = one(sp.to, "BEAS").toUpperCase();
  const quota = one(sp.quota, "GENERAL");
  const seatParam = one(sp.seats, "");

  const train = TRAIN_MAP[trainNo];
  const slice = train ? routeSlice(train, from, to) : null;
  const validClass = Boolean(train && train.classes.includes(classCode));
  const valid = Boolean(train && slice && validClass && trainRunsOn(train, date));

  if (!train || !valid || !slice) {
    return (
      <section className="page-shell py-16">
        <div className="card mx-auto flex max-w-xl flex-col items-center gap-3 p-10 text-center">
          <TriangleAlert className="h-8 w-8 text-rail-red" />
          <h1 className="font-display text-xl font-extrabold text-navy-900">This booking link is not valid</h1>
          <p className="text-sm text-ink-soft">
            The train, class, date or route in this link cannot be reserved. Start a fresh search to pick a service.
          </p>
          <Link href="/search" className="btn-gold mt-1">Search trains <ArrowRight className="h-4 w-4" /></Link>
        </div>
      </section>
    );
  }

  const availability = classAvailability(train.number, classCode, date, quota);
  const coaches = classCoaches(train, classCode).map((c) => c.code);
  const initialSeats: SeatChoice[] = seatParam
    .split(",")
    .map((s) => s.split("-"))
    .filter(([coach, seat]) => coaches.includes(coach) && Number(seat) > 0)
    .map(([coach, seat]) => ({ coach, seat: Number(seat) }))
    .slice(0, 6);

  const dep = slice.from;
  const arr = slice.to;

  return (
    <>
      <section className="relative overflow-hidden bg-navy-950 text-cream">
        <div className="absolute -right-24 -top-24 h-72 w-72 rounded-full bg-gold-500/20 blur-3xl" />
        <div className="page-shell relative py-8">
          <Link href={`/search?from=${from}&to=${to}&date=${date}&class=${classCode}&quota=${encodeURIComponent(quota)}`} className="inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-[0.16em] text-cream/50 hover:text-gold-300">
            <ArrowLeft className="h-3.5 w-3.5" /> Back to search
          </Link>
          <div className="mt-4 flex flex-wrap items-center gap-2">
            <span className="rounded-md bg-gold-500 px-2 py-0.5 font-display text-[11px] font-bold text-navy-950">{train.number}</span>
            <h1 className="font-display text-2xl font-extrabold sm:text-3xl">{train.name}</h1>
            <span className="chip border-white/15 bg-white/5 text-cream/70"><TrainFront className="h-3 w-3 text-gold-400" /> {train.loco}</span>
          </div>
          <div className="mt-4 flex flex-wrap items-center gap-x-6 gap-y-2 text-sm">
            <span className="inline-flex items-center gap-1.5"><MapPin className="h-4 w-4 text-gold-400" /> {STATION_MAP[from]?.name} <span className="text-cream/40">→</span> {STATION_MAP[to]?.name}</span>
            <span className="inline-flex items-center gap-1.5 text-cream/70"><CalendarDays className="h-4 w-4 text-gold-400" /> {formatDateLong(date)}</span>
            <span className="text-cream/70">{dep.dep} → {arr.arr} · {Math.floor(journeyMinutes(dep, arr) / 60)}h {journeyMinutes(dep, arr) % 60}m</span>
          </div>
        </div>
      </section>

      <div className="page-shell relative z-10 -mt-6">
        <div className="card mb-5 min-w-0 p-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-ink-soft">Coach composition · engine to tail</p>
            <div className="flex flex-wrap gap-1.5 text-[10px]">
              <span className="chip border-gold-600/25 bg-gold-100 text-gold-700">{CLASSES[classCode].label}</span>
              <span className="chip border-navy-900/10 bg-cream text-navy-800">{quota}</span>
              <span className={`chip ${availability.available > 0 ? "border-rail-green/25 bg-rail-green/10 text-rail-green" : "border-rail-amber/25 bg-rail-amber/10 text-gold-700"}`}>
                {availability.label}
              </span>
            </div>
          </div>
          <div className="mt-3">
            <RakeDiagram composition={train.composition} compact />
          </div>
        </div>

        <BookingFlow
          train={{
            number: train.number,
            name: train.name,
            loco: train.loco,
            rake: train.rake,
            pantry: train.pantry,
            composition: train.composition,
            stops: train.stops,
          }}
          classCode={classCode}
          date={date}
          from={from}
          to={to}
          quota={quota}
          initialSeats={initialSeats}
          availability={{ available: availability.available, label: availability.label, rac: availability.rac, wl: availability.wl }}
          bookingsOpen={settings.bookingsOpen}
          closedMessage={settings.closedMessage}
        />
      </div>
    </>
  );
}
