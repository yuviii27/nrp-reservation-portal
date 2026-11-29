"use client";

import Link from "next/link";
import { AlertTriangle, Home, RotateCcw } from "lucide-react";

export default function ErrorPage({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return (
    <section className="page-shell py-16">
      <div className="card mx-auto flex max-w-xl flex-col items-center gap-4 p-8 text-center sm:p-10">
        <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-rail-amber/10 text-rail-amber">
          <AlertTriangle className="h-6 w-6" />
        </span>
        <h1 className="font-display text-2xl font-extrabold text-navy-900">The page hit a temporary problem</h1>
        <p className="text-sm leading-relaxed text-ink-soft">
          Your bookings are safe. Reload the page or return to the reservation desk.
        </p>
        {error?.message && (
          <p className="mono max-w-full break-words text-[10px] leading-relaxed text-ink-soft/70">
            Details: {error.message.slice(0, 180)}
          </p>
        )}
        <div className="mt-2 flex flex-wrap justify-center gap-2">
          <button type="button" onClick={reset} className="btn-gold">
            <RotateCcw className="h-4 w-4" /> Try again
          </button>
          <Link href="/" className="btn-ghost">
            <Home className="h-4 w-4" /> Home
          </Link>
        </div>
      </div>
    </section>
  );
}
