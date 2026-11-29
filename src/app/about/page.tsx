import type { Metadata } from "next";
import Link from "next/link";
import {
  ArrowRight,
  ArrowUpRight,
  CalendarDays,
  Code2,
  Disc3,
  Gamepad2,
  Globe2,
  Heart,
  MapPinned,
  ShieldCheck,
  Sparkles,
  TrainFront,
  Users,
} from "lucide-react";
import { BRAND } from "@/config/norsConfig";

export const metadata: Metadata = {
  title: `About NORS · ${BRAND.gameShort} Reservation Portal`,
  description: `Meet ${BRAND.studio}, the independent Roblox studio behind ${BRAND.game}.`,
};

const PRINCIPLES = [
  {
    icon: TrainFront,
    title: "Built around the railway",
    text: "Every screen starts with the Punjab division: the rakes, the halts, the fog, the platform boards.",
  },
  {
    icon: Users,
    title: "Made for the community",
    text: "Loco pilots, guards, TTEs and passengers all use the same reservation desk during a run.",
  },
  {
    icon: ShieldCheck,
    title: "Free and independent",
    text: "A virtual Roblox project. No real fares, no IRCTC affiliation, no paywalls.",
  },
];

export default function AboutPage() {
  return (
    <>
      <section className="relative overflow-hidden bg-navy-950 text-cream">
        <div className="absolute -right-24 top-0 h-80 w-80 rounded-full bg-gold-500/15 blur-3xl" />
        <div className="absolute -left-20 bottom-0 h-64 w-64 rounded-full bg-navy-500/25 blur-3xl" />
        <div className="page-shell relative py-16 lg:py-24">
          <span className="eyebrow rounded-full border border-gold-500/30 bg-gold-500/10 px-3 py-1.5 text-gold-300">
            <Sparkles className="h-3.5 w-3.5" />
            About NORS
          </span>
          <h1 className="mt-5 max-w-3xl font-display text-4xl font-extrabold leading-[1.04] sm:text-5xl lg:text-6xl">
            A studio built around
            <br />
            <span className="text-gold-400">one railway.</span>
          </h1>
          <p className="mt-5 max-w-2xl text-sm leading-relaxed text-cream/70 sm:text-base">
            {BRAND.studio} is an independent Roblox development studio founded on {BRAND.established}. We build
            immersive railway experiences, and {BRAND.game} is our flagship line — a Punjab division that runs on
            detail, community and a shared love of trains.
          </p>
          <div className="mt-7 flex flex-wrap gap-3">
            <a href={BRAND.DISCORD_INVITE_URL} target="_blank" rel="noreferrer" className="btn-gold">
              <Disc3 className="h-4 w-4" /> Join the Discord
            </a>
            <a
              href={BRAND.ROBLOX_GAME_URL}
              target="_blank"
              rel="noreferrer"
              className="btn-ghost border-white/20! bg-white/5! text-cream! hover:bg-white/10!"
            >
              <Gamepad2 className="h-4 w-4 text-gold-400" /> Play NRP
            </a>
          </div>
        </div>
      </section>

      <div className="page-shell relative z-10 -mt-8 grid gap-4 sm:grid-cols-3">
        {[
          { icon: CalendarDays, label: "Established", value: BRAND.established },
          { icon: Globe2, label: "Studio", value: "Independent Roblox developer" },
          { icon: MapPinned, label: "Flagship", value: "Punjab Division · NRP" },
        ].map((item) => (
          <div key={item.label} className="card flex items-center gap-3 p-4">
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-navy-950 text-gold-300">
              <item.icon className="h-5 w-5" />
            </span>
            <div>
              <p className="text-[10px] font-semibold uppercase tracking-[0.18em] text-ink-soft">{item.label}</p>
              <p className="mt-0.5 font-display text-sm font-bold text-navy-900">{item.value}</p>
            </div>
          </div>
        ))}
      </div>

      <section className="page-shell mt-16 grid gap-8 lg:grid-cols-[1.15fr_0.85fr] lg:items-start">
        <div>
          <p className="eyebrow text-gold-700">
            <TrainFront className="h-3.5 w-3.5" /> The studio
          </p>
          <h2 className="mt-2 font-display text-2xl font-extrabold text-navy-900 sm:text-3xl">
            We build worlds people return to.
          </h2>
          <p className="mt-4 text-sm leading-relaxed text-ink-soft">
            Northern Studios started with a simple idea: a Roblox railway should feel like a place, not a menu. That
            means accurate rakes, readable platforms, a proper reservation desk and staff who can run the line during
            an event night.
          </p>
          <p className="mt-3 text-sm leading-relaxed text-ink-soft">
            The NRP portal is the reservation side of that world. It gives passengers a live seat map and a scannable
            ERS, and gives the team a staff desk for TTE checks, duty passes, charges and berth allocation. Every fare
            is ₹0.00 because the railway is virtual, and the community is the point.
          </p>

          <div className="mt-8 grid gap-3 sm:grid-cols-3">
            {PRINCIPLES.map((p) => (
              <div key={p.title} className="rounded-xl border border-navy-900/10 bg-white p-4 shadow-card">
                <p.icon className="h-5 w-5 text-gold-600" />
                <h3 className="mt-3 font-display text-sm font-bold text-navy-900">{p.title}</h3>
                <p className="mt-1.5 text-xs leading-relaxed text-ink-soft">{p.text}</p>
              </div>
            ))}
          </div>
        </div>

        <aside className="card overflow-hidden">
          <div className="bg-navy-950 p-6 text-cream">
            <p className="eyebrow text-gold-400">
              <Code2 className="h-3.5 w-3.5" /> Portal credits
            </p>
            <h2 className="mt-2 font-display text-xl font-extrabold">Built by the team, for the line.</h2>
            <p className="mt-2 text-xs leading-relaxed text-cream/60">
              Development, design and railway lore from Northern Studios and contributors.
            </p>
          </div>
          <div className="divide-y divide-navy-900/10">
            {BRAND.contributors.map((c) => (
              <div key={c.name} className="flex items-center justify-between gap-3 p-5">
                <div className="flex items-center gap-3">
                  <span className="flex h-9 w-9 items-center justify-center rounded-full bg-gold-500/15 font-display text-xs font-extrabold text-gold-700">
                    {c.name.slice(0, 2).toUpperCase()}
                  </span>
                  <div>
                    <p className="font-display text-sm font-bold text-navy-900">{c.name}</p>
                    <p className="text-[10px] font-semibold uppercase tracking-[0.16em] text-ink-soft">{c.role}</p>
                  </div>
                </div>
                <Code2 className="h-4 w-4 text-gold-600" />
              </div>
            ))}
            <div className="flex items-center justify-between gap-3 p-5">
              <div className="flex items-center gap-3">
                <span className="flex h-9 w-9 items-center justify-center rounded-full bg-navy-950 font-display text-xs font-extrabold text-gold-300">
                  NS
                </span>
                <div>
                  <p className="font-display text-sm font-bold text-navy-900">{BRAND.studio}</p>
                  <p className="text-[10px] font-semibold uppercase tracking-[0.16em] text-ink-soft">Design & lore</p>
                </div>
              </div>
              <Heart className="h-4 w-4 text-gold-600" />
            </div>
          </div>
        </aside>
      </section>

      <section className="page-shell mt-16">
        <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-end">
          <div>
            <p className="eyebrow text-gold-700">
              <Users className="h-3.5 w-3.5" /> Leadership
            </p>
            <h2 className="mt-2 font-display text-2xl font-extrabold text-navy-900 sm:text-3xl">The people behind NORS.</h2>
          </div>
          <a href={BRAND.officialSite} target="_blank" rel="noreferrer" className="btn-ghost shrink-0">
            norsofficial.com <ArrowUpRight className="h-4 w-4" />
          </a>
        </div>

        <div className="mt-8 grid gap-4 sm:grid-cols-3">
          {BRAND.leadership.map((l) => (
            <div key={l.name} className="card p-6">
              <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-navy-950 font-display text-sm font-extrabold text-gold-300">
                {l.name.slice(0, 2).toUpperCase()}
              </span>
              <h3 className="mt-4 font-display text-lg font-extrabold text-navy-900">{l.name}</h3>
              <p className="mt-1 text-[10px] font-semibold uppercase tracking-[0.18em] text-gold-700">{l.role}</p>
            </div>
          ))}
        </div>
      </section>

      <section className="page-shell mt-16">
        <div className="overflow-hidden rounded-2xl bg-navy-950 p-8 text-cream sm:p-10">
          <div className="flex flex-col justify-between gap-6 lg:flex-row lg:items-center">
            <div>
              <p className="eyebrow text-gold-400">
                <Sparkles className="h-3.5 w-3.5" /> Ride the line
              </p>
              <h2 className="mt-2 font-display text-2xl font-extrabold sm:text-3xl">The Punjab division is waiting.</h2>
              <p className="mt-2 max-w-xl text-sm text-cream/60">
                Book a berth, check a PNR, or open the reservation chart. Every fare is ₹0.00, always.
              </p>
            </div>
            <div className="flex flex-wrap gap-3">
              <Link href="/search" className="btn-gold">
                Book a berth <ArrowRight className="h-4 w-4" />
              </Link>
              <Link href="/pnr" className="btn-ghost border-white/20! bg-white/5! text-cream! hover:bg-white/10!">
                Check PNR
              </Link>
            </div>
          </div>
        </div>
      </section>
    </>
  );
}
