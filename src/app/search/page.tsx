import Link from "next/link";
import { ArrowRight, CalendarX2, Filter, Info, SearchX, TrainFront } from "lucide-react";
import SearchPanel from "@/components/SearchPanel";
import TrainCard from "@/components/TrainCard";
import { QUOTAS, STATION_MAP } from "@/config/norsConfig";
import { addDays, formatDateLong, todayIST, trainRunsOn, trainsBetween } from "@/lib/rail";
import { searchTrains } from "@/lib/search";
import { loadStore } from "@/lib/store";

export const dynamic = "force-dynamic";

type SP = Promise<Record<string, string | string[] | undefined>>;

function one(v: string | string[] | undefined, fallback: string): string {
  if (Array.isArray(v)) return v[0] ?? fallback;
  return v ?? fallback;
}

export default async function SearchPage({ searchParams }: { searchParams: SP }) {
  const sp = await searchParams;
  await loadStore();
  const today = todayIST();
  const from = one(sp.from, "ASR").toUpperCase();
  const to = one(sp.to, "UMB").toUpperCase();
  const date = one(sp.date, today);
  const cls = one(sp.class, "ALL");
  const quota = one(sp.quota, "GENERAL");

  const fromStation = STATION_MAP[from];
  const toStation = STATION_MAP[to];
  const valid = Boolean(fromStation && toStation && from !== to);
  const results = valid ? searchTrains(from, to, date, cls, quota) : [];
  const notRunning = valid
    ? trainsBetween(from, to).filter((t) => !trainRunsOn(t, date))
    : [];

  const q = (patch: Record<string, string>) => {
    const params = new URLSearchParams({ from, to, date, class: cls, quota, ...patch });
    return `/search?${params.toString()}`;
  };

  return (
    <>
      <section className="relative overflow-hidden bg-navy-950 text-cream">
        <div className="absolute -right-20 -top-28 h-72 w-72 rounded-full bg-gold-500/20 blur-3xl" />
        <div className="page-shell relative pb-20 pt-10">
          <p className="eyebrow text-gold-400"><TrainFront className="h-3.5 w-3.5" /> Reservation search</p>
          <div className="mt-3 flex flex-wrap items-end gap-x-4 gap-y-2">
            <h1 className="min-w-0 font-display text-2xl font-extrabold sm:text-3xl lg:text-4xl">
              {fromStation ? fromStation.name : from}
              <span className="mx-3 text-gold-400">→</span>
              {toStation ? toStation.name : to}
            </h1>
            <span className="rounded-full border border-white/15 bg-white/5 px-3 py-1 text-[11px] font-semibold text-cream/70">
              {formatDateLong(date)}
            </span>
          </div>
          <p className="mt-2 max-w-2xl text-sm text-cream/60">
            {valid
              ? `${results.length} train${results.length === 1 ? "" : "s"} found on the ${from} → ${to} corridor · ${cls === "ALL" ? "all classes" : cls} · ${quota} quota · every fare ₹0.00.`
              : "Choose two different stations on the Punjab division to see services."}
          </p>
        </div>
      </section>

      <div className="page-shell relative z-10 -mt-12">
        <SearchPanel today={today} defaults={{ from, to, date, class: cls, quota }} variant="page" />
      </div>

      <section className="page-shell mt-10">
        <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
          <div>
            <h2 className="font-display text-xl font-extrabold text-navy-900">
              {results.length > 0 ? `${results.length} service${results.length === 1 ? "" : "s"} available` : "No services found"}
            </h2>
            <p className="mt-0.5 text-xs text-ink-soft">
              {formatDateLong(date)} · {from} → {to} · {QUOTAS.includes(quota as never) ? quota : "GENERAL"}
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="inline-flex items-center gap-1 text-[10px] font-semibold uppercase tracking-wider text-ink-soft">
              <Filter className="h-3 w-3" /> Class
            </span>
            {["ALL", "1A", "2A", "3A", "SL", "CC", "2S"].map((c) => (
              <Link
                key={c}
                href={q({ class: c })}
                className={`rounded-full border px-2.5 py-1 text-[11px] font-semibold transition ${
                  cls === c ? "border-navy-900 bg-navy-900 text-gold-300" : "border-navy-900/15 bg-white text-navy-800 hover:border-gold-500"
                }`}
              >
                {c === "ALL" ? "All" : c}
              </Link>
            ))}
          </div>
        </div>

        {!valid ? (
          <div className="card mt-6 flex flex-col items-center gap-3 px-6 py-14 text-center">
            <SearchX className="h-8 w-8 text-rail-red" />
            <h3 className="font-display text-lg font-bold text-navy-900">Invalid journey</h3>
            <p className="max-w-md text-sm text-ink-soft">
              Origin and destination must be two different stations on the division. Use the search desk above to pick a pair.
            </p>
            <Link href="/search?from=ASR&to=UMB" className="btn-gold mt-1">Try ASR → UMB <ArrowRight className="h-4 w-4" /></Link>
          </div>
        ) : results.length === 0 ? (
          <div className="card mt-6 flex flex-col items-center gap-3 px-6 py-14 text-center">
            <CalendarX2 className="h-8 w-8 text-gold-600" />
            <h3 className="font-display text-lg font-bold text-navy-900">No trains on {formatDateLong(date)}</h3>
            <p className="max-w-md text-sm text-ink-soft">
              {notRunning.length > 0
                ? "The rakes that work this corridor do not run today. Try the next date or widen the class filter."
                : "This pair is not served directly. Try a major junction such as Ludhiana or Jalandhar City."}
            </p>
            <div className="mt-1 flex flex-wrap justify-center gap-2">
              <Link href={q({ date: addDays(date, 1) })} className="btn-gold">Try {formatDateLong(addDays(date, 1))}</Link>
              <Link href={q({ date: today })} className="btn-ghost">Back to today</Link>
            </div>
          </div>
        ) : (
          <div className="mt-5 space-y-4">
            {results.map((t) => (
              <TrainCard key={t.number} train={t} date={date} from={from} to={to} quota={quota} classFilter={cls} />
            ))}
          </div>
        )}

        {notRunning.length > 0 && (
          <div className="mt-6 rounded-2xl border border-navy-900/10 bg-white/60 p-4">
            <p className="flex items-center gap-2 text-[11px] font-bold uppercase tracking-[0.16em] text-ink-soft">
              <Info className="h-3.5 w-3.5 text-gold-600" /> Not running on this date
            </p>
            <ul className="mt-2 divide-y divide-navy-900/5">
              {notRunning.map((t) => (
                <li key={t.number} className="flex flex-wrap items-center justify-between gap-2 py-2 text-xs">
                  <span className="text-ink-soft">
                    <span className="mono mr-2 font-semibold text-navy-900">{t.number}</span>
                    {t.name} · {t.loco}
                  </span>
                  <span className="flex items-center gap-1">
                    {[1, 2, 3, 4, 5, 6, 0].map((d) => (
                      <span
                        key={d}
                        className={`flex h-4 w-4 items-center justify-center rounded text-[8px] font-bold ${
                          t.runsOn.includes(d) ? "bg-navy-900 text-gold-300" : "bg-slate-100 text-slate-300"
                        }`}
                      >
                        {["S", "M", "T", "W", "T", "F", "S"][d]}
                      </span>
                    ))}
                  </span>
                </li>
              ))}
            </ul>
          </div>
        )}
      </section>
    </>
  );
}
