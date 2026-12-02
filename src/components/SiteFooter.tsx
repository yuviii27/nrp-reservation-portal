import Link from "next/link";
import { ArrowUpRight, Disc3, Gamepad2, Mail, ShieldAlert } from "lucide-react";
import BrandCrest from "./BrandCrest";
import { BRAND } from "@/config/norsConfig";

export default function SiteFooter() {
  return (
    <footer className="mt-24 bg-navy-950 print:hidden text-cream">
      <div className="page-shell grid gap-12 py-14 md:grid-cols-[1.4fr_1fr_1fr_1fr]">
        <div>
          <div className="flex items-center gap-3">
            <BrandCrest size={44} />
            <div>
              <p className="font-display text-lg font-extrabold leading-none">
                NORS <span className="text-gold-400">//</span> NRP
              </p>
              <p className="mt-1 text-[10px] font-semibold uppercase tracking-[0.22em] text-cream/45">
                Northern Railways of Punjab
              </p>
            </div>
          </div>
          <p className="mt-5 max-w-sm text-sm leading-relaxed text-cream/60">
            The official reservation desk of the Northern Studios Roblox project. Built for the community that runs
            the Punjab division every night — loco pilots, guards, TTEs and passengers.
          </p>
          <div className="mt-5 flex flex-wrap gap-2">
            <a href={BRAND.DISCORD_INVITE_URL} target="_blank" rel="noreferrer" className="btn-ghost border-white/15! bg-white/5! text-cream! hover:bg-white/10!">
              <Disc3 className="h-4 w-4 text-gold-400" /> Discord
            </a>
            <a href={BRAND.ROBLOX_GAME_URL} target="_blank" rel="noreferrer" className="btn-ghost border-white/15! bg-white/5! text-cream! hover:bg-white/10!">
              <Gamepad2 className="h-4 w-4 text-gold-400" /> Roblox Game
            </a>
          </div>
        </div>

        <div>
          <p className="eyebrow text-gold-400">Reservation</p>
          <ul className="mt-4 space-y-2.5 text-sm text-cream/65">
            <li><Link className="hover:text-gold-300" href="/search">Search trains</Link></li>
            <li><Link className="hover:text-gold-300" href="/track">Track a train</Link></li>
            <li><Link className="hover:text-gold-300" href="/pnr">PNR enquiry</Link></li>
            <li><Link className="hover:text-gold-300" href="/chart">Staff chart</Link></li>
            <li><Link className="hover:text-gold-300" href="/tte">TTE verification</Link></li>
            <li><Link className="hover:text-gold-300" href="/staff">Staff portal</Link></li>
            <li><Link className="hover:text-gold-300" href="/admin">Admin console</Link></li>
          </ul>
        </div>

        <div>
          <p className="eyebrow text-gold-400">The Studio</p>
          <ul className="mt-4 space-y-2.5 text-sm text-cream/65">
            <li><a className="inline-flex items-center gap-1 hover:text-gold-300" href={BRAND.officialSite} target="_blank" rel="noreferrer">norsofficial.com <ArrowUpRight className="h-3 w-3" /></a></li>
            <li><Link className="hover:text-gold-300" href="/about">About NORS</Link></li>
            <li>Est. {BRAND.established}</li>
            <li className="inline-flex items-center gap-1.5"><Mail className="h-3.5 w-3.5 text-gold-400" /> {BRAND.supportEmail}</li>
          </ul>
        </div>

        <div>
          <p className="eyebrow text-gold-400">Leadership</p>
          <ul className="mt-4 space-y-3 text-sm">
            {BRAND.leadership.map((l) => (
              <li key={l.name} className="flex items-baseline gap-2">
                <span className="font-display font-bold text-cream">{l.name}</span>
                <span className="text-[11px] uppercase tracking-wider text-cream/45">{l.role}</span>
              </li>
            ))}
          </ul>
          {BRAND.contributors.length > 0 && (
            <div className="mt-5 border-t border-white/10 pt-4">
              <p className="text-[10px] font-semibold uppercase tracking-[0.18em] text-cream/35">Portal development</p>
              {BRAND.contributors.map((c) => (
                <p key={c.name} className="mt-2 flex items-baseline gap-2 text-sm">
                  <span className="font-display font-bold text-cream">{c.name}</span>
                  <span className="text-[11px] uppercase tracking-wider text-cream/45">{c.role}</span>
                </p>
              ))}
            </div>
          )}
        </div>
      </div>

      <div className="border-t border-white/10">
        <div className="page-shell flex flex-col gap-4 py-6">
          <p className="flex items-start gap-2 text-[11px] leading-relaxed text-cream/45">
            <ShieldAlert className="mt-0.5 h-3.5 w-3.5 shrink-0 text-gold-500" />
            {BRAND.disclaimer}
          </p>
          <div className="flex flex-col items-start justify-between gap-2 text-[11px] text-cream/35 sm:flex-row sm:items-center">
            <span>© {new Date().getFullYear()} {BRAND.studio} · {BRAND.game}. Virtual fares only.</span>
            <span className="mono">NRP-ERS · build 1.0 · Punjab Division</span>
          </div>
        </div>
      </div>
    </footer>
  );
}
