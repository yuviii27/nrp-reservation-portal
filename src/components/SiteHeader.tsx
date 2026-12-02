"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import { Menu, X, Ticket, ChevronRight } from "lucide-react";
import BrandCrest from "./BrandCrest";
import Clock from "./Clock";
import { BRAND } from "@/config/norsConfig";

const NAV = [
  { href: "/search", label: "Book Tickets" },
  { href: "/track", label: "Track Train" },
  { href: "/pnr", label: "PNR Status" },
  { href: "/chart", label: "Staff Chart" },
  { href: "/about", label: "About NORS" },
  { href: "/staff", label: "Staff Portal" },
];

export default function SiteHeader() {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);

  return (
    <header className="sticky top-9 z-40 print:hidden border-b border-white/10 bg-navy-950/95">
      <div className="page-shell flex h-16 items-center justify-between gap-4">
        <Link href="/" className="group flex items-center gap-3" onClick={() => setOpen(false)}>
          <BrandCrest size={38} />
          <span className="leading-none">
            <span className="block font-display text-[15px] font-extrabold tracking-tight text-cream">
              NORS <span className="text-gold-400">//</span> NRP
            </span>
            <span className="mt-1 block text-[9px] font-semibold uppercase tracking-[0.24em] text-cream/45">
              Reservation Portal
            </span>
          </span>
        </Link>

        <nav className="hidden items-center gap-1 lg:flex">
          {NAV.map((item) => {
            const active = pathname === item.href || pathname.startsWith(`${item.href}/`);
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`rounded-lg px-3 py-2 text-[13px] font-medium transition ${
                  active ? "bg-white/10 text-gold-300" : "text-cream/70 hover:bg-white/5 hover:text-cream"
                }`}
              >
                {item.label}
              </Link>
            );
          })}
        </nav>

        <div className="flex items-center gap-3">
          <Clock />
          <span className="hidden items-center gap-1.5 rounded-full border border-gold-500/30 bg-gold-500/10 px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider text-gold-300 sm:inline-flex">
            Virtual · ₹0.00
          </span>
          <Link href="/search" className="btn-gold hidden px-3.5! py-2! text-[13px] sm:inline-flex">
            <Ticket className="h-4 w-4" />
            Book Now
          </Link>
          <button
            type="button"
            aria-label={open ? "Close menu" : "Open menu"}
            aria-expanded={open}
            onClick={() => setOpen((v) => !v)}
            className="rounded-lg border border-white/15 p-2 text-cream lg:hidden"
          >
            {open ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
      </div>

      {open && (
        <div className="border-t border-white/10 bg-navy-950 lg:hidden">
          <div className="page-shell flex flex-col py-2">
            {NAV.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                onClick={() => setOpen(false)}
                className="flex items-center justify-between border-b border-white/5 py-3 text-sm font-medium text-cream/80"
              >
                {item.label}
                <ChevronRight className="h-4 w-4 text-gold-400" />
              </Link>
            ))}
            <div className="flex items-center justify-between py-3 text-[11px] text-cream/50">
              <span>{BRAND.studio} · Est. {BRAND.established}</span>
              <a href={BRAND.officialSite} className="font-semibold text-gold-400" target="_blank" rel="noreferrer">
                norsofficial.com
              </a>
            </div>
          </div>
        </div>
      )}
    </header>
  );
}
