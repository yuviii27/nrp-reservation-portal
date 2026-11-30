"use client";

import { useEffect, useState } from "react";
import { ArrowRight, TriangleAlert } from "lucide-react";
import Link from "next/link";

interface Settings {
  bookingsOpen: boolean;
  closedMessage: string;
}

export default function BookingStatusBanner() {
  const [settings, setSettings] = useState<Settings | null>(null);

  useEffect(() => {
    let alive = true;
    fetch("/api/settings")
      .then((res) => res.json())
      .then((json: Settings) => {
        if (alive) setSettings(json);
      })
      .catch(() => undefined);
    return () => {
      alive = false;
    };
  }, []);

  const closed = Boolean(settings && !settings.bookingsOpen);

  useEffect(() => {
    if (!closed) return;
    document.body.dataset.bookingsClosed = "true";
    return () => {
      delete document.body.dataset.bookingsClosed;
    };
  }, [closed]);

  if (!settings || settings.bookingsOpen) return null;

  return (
    <div
      role="status"
      aria-live="polite"
      className="fixed inset-x-0 bottom-0 z-[80] animate-slide-up border-t-2 border-gold-500/80 bg-rail-red text-white shadow-[0_-18px_45px_-22px_rgba(0,0,0,0.65)] motion-reduce:animate-none"
    >
      <div className="page-shell flex flex-col gap-2 py-2.5 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-start gap-2.5">
          <span className="mt-0.5 inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-white/15">
            <TriangleAlert className="h-3.5 w-3.5" />
          </span>
          <div>
            <p className="text-[9px] font-bold uppercase tracking-[0.22em] text-white/70">Booking window closed</p>
            <p className="text-[11px] font-semibold leading-snug sm:text-xs">{settings.closedMessage}</p>
          </div>
        </div>
        <Link
          href="/pnr"
          className="inline-flex shrink-0 items-center gap-1 self-start rounded-lg border border-white/25 bg-white/10 px-3 py-1.5 text-[10px] font-bold text-white transition hover:bg-white/20 sm:self-auto"
        >
          Check an existing PNR <ArrowRight className="h-3 w-3" />
        </Link>
      </div>
    </div>
  );
}
