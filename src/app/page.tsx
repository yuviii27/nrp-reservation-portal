import Link from "next/link";
import {
  ArrowRight,
  ArrowUpRight,
  BedDouble,
  Clock3,
  FileDown,
  Gauge,
  MapPinned,
  QrCode,
  ShieldCheck,
  Sparkles,
  Ticket,
  TrainFront,
  Users,
} from "lucide-react";
import HeroScene from "@/components/HeroScene";
import SearchPanel from "@/components/SearchPanel";
import TestRunScene from "@/components/TestRunScene";
import RakeDiagram from "@/components/RakeDiagram";
import { BRAND, CLASSES, STATIONS, TRAINS } from "@/config/norsConfig";
import { fmtDuration, journeyMinutes, todayIST, trainRunsOn } from "@/lib/rail";
import { loadTrainConfig } from "@/lib/trainStore";
import { classTone } from "@/lib/ui";

export const revalidate = 60;

const FEATURED = ["11701", "21701", "21702", "11702"];

export default async function HomePage() {
  await loadTrainConfig();
  const today = todayIST();
  const departures = TRAINS.filter((t) => t.direction === "UP" && trainRunsOn(t, today)).slice(0, 4);
  const coaches = TRAINS.reduce((n, t) => n + t.composition.filter((c) => c.kind === "coach").length, 0);

  return (
    <>
      <section className="relative overflow-hidden bg-navy-950 text-cream">
        <HeroScene />
        <div className="page-shell relative pb-40 pt-12 sm:pt-16 lg:pb-48 lg:pt-20">
          <div className="grid items-center gap-10 lg:grid-cols-[1.12fr_0.88fr]">
            <div className="min-w-0">
              <span className="eyebrow max-w-full rounded-full border border-gold-500/30 bg-gold-500/10 px-3 py-1.5 text-[10px] text-gold-300 sm:text-[11px]">
                <Sparkles className="h-3.5 w-3.5 shrink-0" />
                NORS // NRP · Est. <span className="hidden sm:inline">21 September </span>2025
              </span>
              <h1 className="mt-5 font-display text-4xl font-extrabold leading-[1.03] sm:text-5xl lg:text-6xl">
                The Punjab division,
                <br />
                <span className="text-gold-400">on the rails.</span>
              </h1>
              <p className="mt-5 max-w-xl text-sm leading-relaxed text-cream/70 sm:text-base">
                Reserve a berth on the Northern Railways of Punjab — Beas Mail and Superfast rakes running
                Amritsar, Jandiala and Beas. Pick your exact berth on a live seat map, change your boarding station,
                and carry a scannable ERS. Every fare is ₹0.00, always.
              </p>
              <div className="mt-7 flex flex-wrap gap-3">
                <Link href="/search" className="btn-gold">
                  <Ticket className="h-4 w-4" /> Reserve a berth
                </Link>
                <Link href="/pnr" className="btn-ghost border-white/20! bg-white/5! text-cream! hover:bg-white/10!">
                  <QrCode className="h-4 w-4 text-gold-400" /> PNR status
                </Link>
                <Link href="/track" className="btn-ghost border-white/20! bg-white/5! text-cream! hover:bg-white/10!">
                  <TrainFront className="h-4 w-4 text-gold-400" /> Track a train
                </Link>
              </div>
              <dl className="mt-9 flex flex-wrap gap-x-8 gap-y-4">
                {[
                  { label: "Stations", value: String(STATIONS.length), icon: MapPinned },
                  { label: "Rakes", value: String(BRAND.stats.rakes), icon: TrainFront },
                  { label: "Classes", value: String(Object.keys(CLASSES).length), icon: Ticket },
                  { label: "Fare", value: "₹0.00", icon: ShieldCheck },
                ].map((s) => (
                  <div key={s.label} className="flex items-center gap-2.5">
                    <s.icon className="h-4 w-4 text-gold-400" />
                    <div>
                      <dt className="text-[10px] font-semibold uppercase tracking-[0.18em] text-cream/40">{s.label}</dt>
                      <dd className="font-display text-lg font-bold text-cream">{s.value}</dd>
                    </div>
                  </div>
                ))}
              </dl>
            </div>

            <div className="w-full min-w-0 justify-self-end lg:max-w-md">
              <div className="rounded-2xl border border-white/15 bg-navy-900/85 p-4 shadow-float">
                <div className="flex items-center justify-between border-b border-white/10 pb-3">
                  <div>
                    <p className="text-[10px] font-semibold uppercase tracking-[0.2em] text-gold-400">ASR · Departures</p>
                    <p className="mt-0.5 font-display text-sm font-bold">Amritsar</p>
                  </div>
                  <span className="inline-flex items-center gap-1.5 text-[10px] font-semibold text-rail-green">
                    <span className="h-1.5 w-1.5 animate-pulse-soft rounded-full bg-rail-green" /> LIVE
                  </span>
                </div>
                <ul className="divide-y divide-white/8">
                  {departures.map((t) => {
                    const from = t.stops[0];
                    const to = t.stops[t.stops.length - 1];
                    return (
                      <li key={t.number} className="flex items-center gap-3 py-3">
                        <div className="w-12 text-right">
                          <p className="mono text-sm font-bold text-cream">{from.dep}</p>
                          <p className="text-[9px] uppercase tracking-wider text-cream/35">PF {from.platform}</p>
                        </div>
                        <div className="min-w-0 flex-1">
                          <p className="truncate text-[13px] font-semibold text-cream">{t.name}</p>
                          <p className="text-[10px] text-cream/45">
                            {t.number} · {to.code} · {fmtDuration(journeyMinutes(from, to))}
                          </p>
                        </div>
                        <span className="rounded-md border border-rail-green/30 bg-rail-green/10 px-1.5 py-0.5 text-[9px] font-bold uppercase tracking-wider text-rail-green">
                          On time
                        </span>
                      </li>
                    );
                  })}
                </ul>
                <div className="mt-2 flex items-center justify-between border-t border-white/10 pt-3 text-[10px] text-cream/40">
                  <span className="inline-flex items-center gap-1"><Clock3 className="h-3 w-3" /> Simulated live board</span>
                  <span className="mono">{today}</span>
                </div>
              </div>
            </div>
          </div>
        </div>
        <div className="absolute inset-x-0 bottom-0 h-24 bg-gradient-to-t from-cream/10 to-transparent" />
      </section>

      <div className="page-shell relative z-10 -mt-20">
        <SearchPanel today={today} />
      </div>

      <div className="page-shell mt-16">
        <TestRunScene />
      </div>

      <section className="page-shell mt-16">
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
          <div>
            <p className="eyebrow text-gold-700"><MapPinned className="h-3.5 w-3.5" /> The division</p>
            <h2 className="mt-2 font-display text-2xl font-extrabold text-navy-900 sm:text-3xl">Three stations. One continuous line.</h2>
            <p className="mt-2 max-w-2xl text-sm text-ink-soft">
              From the foggy platforms of Amritsar through Jandiala to the river halt at Beas — every halt is wired into
              the reservation system, with platforms, distances and rake positions.
            </p>
          </div>
          <Link href="/search" className="btn-ghost shrink-0">
            Open timetable <ArrowRight className="h-4 w-4" />
          </Link>
        </div>

        <div className="mt-8 overflow-x-auto pb-3 scroll-thin">
          <div className="relative min-w-[360px] px-2">
            <div className="absolute left-6 right-6 top-[18px] h-1 rounded-full bg-gradient-to-r from-gold-500 via-navy-700 to-gold-500" />
            <div className="relative flex justify-between">
              {STATIONS.map((s, i) => (
                <div key={s.code} className="flex w-28 flex-col items-center text-center">
                  <span className={`relative z-10 flex h-9 w-9 items-center justify-center rounded-full border-2 ${i === 0 || i === STATIONS.length - 1 ? "border-gold-500 bg-navy-900 text-gold-300" : "border-navy-900/20 bg-cream text-navy-800"}`}>
                    <span className="h-2 w-2 rounded-full bg-current" />
                  </span>
                  <p className="mt-2 text-xs font-bold text-navy-900">{s.code}</p>
                  <p className="mt-0.5 text-[10px] leading-tight text-ink-soft">{s.name.replace(" Junction", " Jn")}</p>
                  <p className="mt-1 text-[9px] uppercase tracking-wider text-ink-soft/70">{s.note}</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      <section className="page-shell mt-20">
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
          <div>
            <p className="eyebrow text-gold-700"><TrainFront className="h-3.5 w-3.5" /> Rolling stock</p>
            <h2 className="mt-2 font-display text-2xl font-extrabold text-navy-900 sm:text-3xl">Four daily services</h2>
            <p className="mt-2 max-w-2xl text-sm text-ink-soft">
              WAP-7 and WAP-4 haulage, LHB shells and a Deen Dayalu mixed rake — diagrammed exactly as they run in-game,
              engine to tail.
            </p>
          </div>
          <span className="chip border-navy-900/10 bg-white text-navy-800">
            <Gauge className="h-3.5 w-3.5 text-gold-600" /> {coaches} coaches indexed
          </span>
        </div>

        <div className="mt-8 grid gap-5 lg:grid-cols-2">
          {FEATURED.map((num) => {
            const t = TRAINS.find((x) => x.number === num)!;
            const from = t.stops[0].code;
            const to = t.stops[t.stops.length - 1].code;
            const link = `/book?train=${t.number}&class=${t.classes.includes("3A") ? "3A" : t.classes[0]}&date=${today}&from=${from}&to=${to}&quota=GENERAL`;
            return (
              <article key={t.number} className="card flex min-w-0 flex-col p-5">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="rounded-md bg-navy-900 px-2 py-0.5 font-display text-[11px] font-bold text-gold-300">{t.number}</span>
                      <span className="text-[10px] font-semibold uppercase tracking-[0.16em] text-ink-soft">{t.rake}</span>
                    </div>
                    <h3 className="mt-1.5 font-display text-lg font-extrabold text-navy-900">{t.name}</h3>
                    <p className="mt-0.5 text-xs text-ink-soft">{t.tagline}</p>
                  </div>
                  <span className="chip shrink-0 border-gold-600/30 bg-gold-100 text-gold-700">
                    <TrainFront className="h-3 w-3" /> {t.loco}
                  </span>
                </div>

                <div className="mt-4 min-w-0">
                  <RakeDiagram composition={t.composition} compact />
                </div>

                <div className="mt-3 flex flex-wrap gap-1.5">
                  {t.classes.map((c) => {
                    const tone = classTone(c);
                    return (
                      <span key={c} className={`chip ${tone.bg} ${tone.border} ${tone.text}`}>
                        {c} · {CLASSES[c].short}
                      </span>
                    );
                  })}
                </div>

                <div className="mt-auto flex items-center justify-between gap-3 border-t border-navy-900/8 pt-4">
                  <p className="text-[11px] text-ink-soft">
                    {t.stops[0].dep} → {t.stops[t.stops.length - 1].arr} · {fmtDuration(journeyMinutes(t.stops[0], t.stops[t.stops.length - 1]))}
                  </p>
                  <Link href={link} className="btn-navy py-2! text-xs">
                    Book <ArrowUpRight className="h-3.5 w-3.5" />
                  </Link>
                </div>
              </article>
            );
          })}
        </div>
      </section>

      <section className="page-shell mt-20">
        <div className="rounded-3xl border border-navy-900/10 bg-white p-6 shadow-card sm:p-10">
          <div className="max-w-2xl">
            <p className="eyebrow text-gold-700"><Sparkles className="h-3.5 w-3.5" /> Beyond a booking form</p>
            <h2 className="mt-2 font-display text-2xl font-extrabold text-navy-900 sm:text-3xl">Built like a real reservation system</h2>
            <p className="mt-2 text-sm text-ink-soft">
              Seat-level inventory, RAC and waitlist logic, boarding point changes, chart preparation and TTE verification —
              the full loop, not a mock-up.
            </p>
          </div>

          <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {[
              { icon: BedDouble, title: "Live LHB seat map", text: "72-berth 3AC, 52-berth 2AC, 24-berth 1AC and 78-seat chair cars — click exact berths before you book." },
              { icon: MapPinned, title: "Flexible boarding", text: "Book ASR→BEAS but board at Jandiala. The ERS highlights your boarding point and platform." },
              { icon: QrCode, title: "Scannable ERS", text: "Every ticket carries a QR that opens a mobile copy and triggers a one-tap PDF download." },
              { icon: FileDown, title: "One-click PDF", text: "Crisp A4 electronic reservation slips rendered with html2canvas and jsPDF." },
              { icon: Users, title: "Chart & TTE mode", text: "Berth-by-berth occupancy charts plus a staff portal to mark Checked & Boarded or NTU." },
              { icon: ShieldCheck, title: "₹0.00 always", text: "Base fare, superfast charge, reservation fee, GST and convenience fee are all zero." },
            ].map((f) => (
              <div key={f.title} className="rounded-2xl border border-navy-900/8 bg-cream/60 p-5">
                <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-navy-900 text-gold-300">
                  <f.icon className="h-5 w-5" />
                </span>
                <h3 className="mt-3 font-display text-sm font-bold text-navy-900">{f.title}</h3>
                <p className="mt-1.5 text-xs leading-relaxed text-ink-soft">{f.text}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="page-shell mt-20">
        <div className="relative overflow-hidden rounded-3xl bg-navy-950 px-6 py-12 text-cream sm:px-12">
          <div className="absolute -right-16 -top-24 h-72 w-72 rounded-full bg-[radial-gradient(circle,rgba(245,158,11,0.28),rgba(245,158,11,0.10)_45%,transparent_72%)]" />
          <div className="relative grid gap-8 lg:grid-cols-[1.3fr_0.7fr] lg:items-center">
            <div>
              <p className="eyebrow text-gold-400">Northern Studios</p>
              <h2 className="mt-2 max-w-xl font-display text-2xl font-extrabold sm:text-3xl">
                Led by Simar, Raghav and Manik.
              </h2>
              <p className="mt-3 max-w-xl text-sm text-cream/60">
                NORS // STUDIO has been building the Punjab division since {BRAND.established}. This portal is the
                community front door: book, board, get checked, and ride the wheat belt.
              </p>
              <div className="mt-5 flex flex-wrap gap-3">
                <a href={BRAND.officialSite} target="_blank" rel="noreferrer" className="btn-gold">
                  norsofficial.com <ArrowUpRight className="h-4 w-4" />
                </a>
                <a href={BRAND.DISCORD_INVITE_URL} target="_blank" rel="noreferrer" className="btn-ghost border-white/20! bg-white/5! text-cream! hover:bg-white/10!">
                  Join the Discord
                </a>
              </div>
            </div>
            <ul className="space-y-3">
              {BRAND.leadership.map((l) => (
                <li key={l.name} className="flex items-center justify-between rounded-xl border border-white/10 bg-white/5 px-4 py-3">
                  <span className="font-display text-base font-bold">{l.name}</span>
                  <span className="text-[10px] font-semibold uppercase tracking-[0.18em] text-gold-400">{l.role}</span>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </section>
    </>
  );
}
