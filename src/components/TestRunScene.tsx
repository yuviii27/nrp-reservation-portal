import Link from "next/link";
import { ArrowRight, CalendarDays, Clock3, MapPin, Sparkles, Ticket, TrainFront } from "lucide-react";
import { STATION_MAP, TRAIN_MAP } from "@/config/norsConfig";
import { addDays, classCoaches, formatDateLong, todayIST } from "@/lib/rail";
import { loadTrainConfig } from "@/lib/trainStore";

const TEST_TRAIN = "01701";
const RETURN_TRAIN = "11702";

function upcomingSunday(departure: string): string {
  const today = todayIST();
  const day = new Date(`${today}T00:00:00Z`).getUTCDay();
  const diff = (7 - day) % 7;
  if (diff !== 0) return addDays(today, diff);
  const [hours, minutes] = departure.split(":").map(Number);
  const ist = new Date(Date.now() + 330 * 60_000);
  return addDays(today, ist.getUTCHours() * 60 + ist.getUTCMinutes() >= hours * 60 + minutes ? 7 : 0);
}

export default async function TestRunScene() {
  await loadTrainConfig();
  const test = TRAIN_MAP[TEST_TRAIN];
  if (!test) return null;

  const departure = test.stops[0]?.dep ?? "16:00";
  const date = upcomingSunday(departure);
  const stops = test.stops.map((stop) => ({
    code: stop.code,
    name: STATION_MAP[stop.code]?.name ?? stop.code,
    time: stop.dep ?? stop.arr ?? "",
  }));
  const distance = test.stops[test.stops.length - 1].distance - test.stops[0].distance;
  const classCode = test.classes[0];
  const coachCodes = classCode ? classCoaches(test, classCode).map((coach) => coach.code) : [];
  const coachLabel = coachCodes.length > 1 ? `${coachCodes[0]}–${coachCodes[coachCodes.length - 1]}` : coachCodes[0] ?? "—";
  const returnDep = TRAIN_MAP[RETURN_TRAIN]?.stops[0]?.dep;

  const bookHref = `/book?train=${TEST_TRAIN}&class=${classCode ?? "2S"}&date=${date}&from=ASR&to=BEAS&quota=GENERAL`;
  const returnHref = `/book?train=${RETURN_TRAIN}&class=${classCode ?? "2S"}&date=${date}&from=BEAS&to=ASR&quota=GENERAL`;

  return (
    <section className="relative overflow-hidden rounded-3xl border border-gold-500/25 bg-navy-950 text-cream shadow-float">
      <div aria-hidden className="pointer-events-none absolute -left-24 -top-28 h-72 w-72 rounded-full bg-gold-500/20 blur-3xl" />
      <div aria-hidden className="pointer-events-none absolute -bottom-36 -right-16 h-80 w-80 rounded-full bg-rail-green/10 blur-3xl" />
      <div
        aria-hidden
        className="pointer-events-none absolute inset-x-0 bottom-0 h-24 opacity-[0.12]"
        style={{
          backgroundImage: "repeating-linear-gradient(90deg, #F8F4E9 0 2px, transparent 2px 42px)",
          maskImage: "linear-gradient(to top, black, transparent)",
          WebkitMaskImage: "linear-gradient(to top, black, transparent)",
        }}
      />
      <div aria-hidden className="pointer-events-none absolute inset-x-0 bottom-8 h-px bg-cream/15" />
      <div aria-hidden className="pointer-events-none absolute inset-x-0 bottom-4 h-px bg-cream/10" />

      <div className="relative grid gap-10 px-5 py-8 sm:px-8 sm:py-10 lg:grid-cols-[1.15fr_0.85fr] lg:items-center lg:px-10">
        <div className="min-w-0">
          <span className="inline-flex items-center gap-1.5 rounded-full border border-gold-500/40 bg-gold-500/10 px-3 py-1 text-[10px] font-bold uppercase tracking-[0.18em] text-gold-300">
            <Sparkles className="h-3.5 w-3.5" /> Special movement · Every Sunday
          </span>
          <h2 className="mt-4 font-display text-3xl font-extrabold leading-[1.08] sm:text-4xl lg:text-[2.6rem]">
            The Sunday
            <br />
            <span className="text-gold-400">Test Run.</span>
          </h2>
          <p className="mt-3 max-w-xl text-sm leading-relaxed text-cream/70">
            The proving rake leaves Amritsar at {departure} sharp. Ride the consist, check the fittings, and help us
            sign off the section before the evening return — every seat is free, as always.
          </p>

          <div className="mt-6 flex flex-wrap items-center gap-x-3 gap-y-4">
            {stops.map((stop, index) => (
              <div key={stop.code} className="flex items-center gap-3">
                {index > 0 && <span aria-hidden className="hidden h-px w-7 border-t border-dashed border-cream/30 sm:block" />}
                <div>
                  <p className="mono text-lg font-bold leading-none">{stop.time}</p>
                  <p className="mt-1 text-[10px] uppercase tracking-[0.16em] text-cream/45">
                    {stop.code} · {stop.name}
                  </p>
                </div>
              </div>
            ))}
          </div>

          <div className="mt-5 flex flex-wrap gap-x-5 gap-y-2 text-[11px] font-semibold text-cream/60">
            <span className="inline-flex items-center gap-1.5"><CalendarDays className="h-3.5 w-3.5 text-gold-400" /> {formatDateLong(date)}</span>
            <span className="inline-flex items-center gap-1.5"><Clock3 className="h-3.5 w-3.5 text-gold-400" /> {departure} IST</span>
            <span className="inline-flex items-center gap-1.5"><MapPin className="h-3.5 w-3.5 text-gold-400" /> PF {test.stops[0]?.platform ?? "1"} · Amritsar</span>
          </div>

          <div className="mt-6 flex flex-wrap gap-3">
            <Link href={bookHref} className="btn-gold">
              <Ticket className="h-4 w-4" /> Book the test run <ArrowRight className="h-4 w-4" />
            </Link>
            {returnDep && (
              <Link href={returnHref} className="btn-ghost border-white/20! bg-white/5! text-cream! hover:bg-white/10!">
                <TrainFront className="h-4 w-4 text-gold-400" /> Return on {RETURN_TRAIN} · {returnDep}
              </Link>
            )}
          </div>
          <p className="mt-3 text-[10px] font-semibold uppercase tracking-[0.14em] text-cream/35">
            Free boarding · ₹0.00 · limited proving-rake seats
          </p>
        </div>

        <div className="mx-auto w-full max-w-sm lg:rotate-1">
          <div className="overflow-hidden rounded-2xl bg-cream text-navy-900 shadow-float">
            <div className="flex items-center justify-between border-b border-dashed border-navy-900/25 px-5 py-3">
              <p className="font-display text-[11px] font-extrabold uppercase tracking-[0.22em] text-gold-700">Boarding pass</p>
              <span className="rounded bg-navy-950 px-2 py-0.5 font-display text-[10px] font-bold tracking-wider text-gold-300">TEST {TEST_TRAIN}</span>
            </div>

            <div className="px-5 pb-4 pt-5">
              <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-ink-soft">Departs</p>
              <p className="font-display text-5xl font-extrabold leading-none">{departure}</p>
              <p className="mt-1 text-[11px] font-bold uppercase tracking-[0.14em] text-ink-soft">
                {formatDateLong(date)}
              </p>

              <div className="mt-4 flex items-center justify-between gap-2 rounded-xl bg-navy-950 px-3 py-2.5 text-cream">
                <div>
                  <p className="mono text-lg font-bold leading-none">{stops[0]?.code}</p>
                  <p className="mt-1 text-[9px] uppercase tracking-wider text-cream/50">{stops[0]?.name}</p>
                </div>
                <div className="min-w-0 flex-1 px-2">
                  <div className="flex items-center gap-1">
                    <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-gold-400" />
                    <span className="h-px flex-1 border-t border-dashed border-cream/30" />
                    <TrainFront className="h-3.5 w-3.5 shrink-0 text-gold-400" />
                    <span className="h-px flex-1 border-t border-dashed border-cream/30" />
                    <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-gold-400" />
                  </div>
                  <p className="mt-1 text-center text-[9px] uppercase tracking-[0.14em] text-cream/45">
                    {distance} km · via {stops[stops.length - 2]?.code ?? "—"}
                  </p>
                </div>
                <div className="text-right">
                  <p className="mono text-lg font-bold leading-none">{stops[stops.length - 1]?.code}</p>
                  <p className="mt-1 text-[9px] uppercase tracking-wider text-cream/50">{stops[stops.length - 1]?.name}</p>
                </div>
              </div>

              <dl className="mt-4 grid grid-cols-3 gap-2 text-center">
                {[
                  ["Coach", coachLabel],
                  ["Class", classCode ?? "2S"],
                  ["Platform", test.stops[0]?.platform ?? "1"],
                ].map(([label, value]) => (
                  <div key={label} className="rounded-lg border border-navy-900/10 bg-white/60 px-2 py-1.5">
                    <dt className="text-[8px] font-bold uppercase tracking-[0.14em] text-ink-soft">{label}</dt>
                    <dd className="mono mt-0.5 text-xs font-bold">{value}</dd>
                  </div>
                ))}
              </dl>
            </div>

            <div className="flex items-center justify-between border-t border-dashed border-navy-900/25 px-5 py-3">
              <div className="flex items-end gap-[3px]" aria-hidden>
                {Array.from({ length: 24 }).map((_, index) => (
                  <span
                    key={index}
                    className={`w-[2px] bg-navy-900 ${index % 4 === 0 ? "h-6" : index % 3 === 0 ? "h-4" : "h-5"} ${index % 2 === 0 ? "opacity-90" : "opacity-45"}`}
                  />
                ))}
              </div>
              <p className="mono text-[11px] font-bold">₹0.00</p>
            </div>
          </div>
          <p className="mt-2 text-center text-[9px] font-semibold uppercase tracking-[0.16em] text-cream/35">
            Non-transferable · virtual only
          </p>
        </div>
      </div>
    </section>
  );
}
