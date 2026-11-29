import Link from "next/link";
import { headers } from "next/headers";
import { ArrowLeft, FileWarning, Ticket } from "lucide-react";
import TicketView from "@/components/TicketView";
import { TRAIN_MAP } from "@/config/norsConfig";
import { getBooking } from "@/lib/store";
import { pnrDisplay } from "@/lib/rail";

export const dynamic = "force-dynamic";

type Params = Promise<{ pnr: string }>;
type SP = Promise<Record<string, string | string[] | undefined>>;
const one = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v);

export default async function TicketPage({ params, searchParams }: { params: Params; searchParams: SP }) {
  const { pnr } = await params;
  const sp = await searchParams;
  const booking = await getBooking(pnr);
  const h = await headers();
  const host = h.get("host") ?? "localhost:3000";
  const proto = h.get("x-forwarded-proto") ?? (host.startsWith("localhost") || host.startsWith("127.") ? "http" : "https");
  const baseUrl = process.env.NEXT_PUBLIC_SITE_URL || `${proto}://${host}`;
  const autoDownload = one(sp.download) === "1";
  const isNew = one(sp.new) === "1";

  if (!booking) {
    return (
      <section className="page-shell py-16">
        <div className="card mx-auto flex max-w-xl flex-col items-center gap-3 p-10 text-center">
          <FileWarning className="h-8 w-8 text-rail-red" />
          <h1 className="font-display text-xl font-extrabold text-navy-900">No ERS found for this PNR</h1>
          <p className="text-sm text-ink-soft">
            The PNR <span className="mono font-semibold text-navy-900">{pnrDisplay(pnr)}</span> does not exist in the reservation register. Check the number or start a new booking.
          </p>
          <div className="mt-1 flex flex-wrap justify-center gap-2">
            <Link href="/pnr" className="btn-gold">PNR enquiry</Link>
            <Link href="/search" className="btn-ghost">Book a ticket</Link>
          </div>
        </div>
      </section>
    );
  }

  const train = TRAIN_MAP[booking.trainNo];

  return (
    <>
      <section className="relative overflow-hidden bg-navy-950 text-cream">
        <div className="absolute -right-20 -top-24 h-64 w-64 rounded-full bg-gold-500/20 blur-3xl" />
        <div className="page-shell relative py-7">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <Link href="/pnr" className="inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-[0.16em] text-cream/50 hover:text-gold-300">
                <ArrowLeft className="h-3.5 w-3.5" /> PNR enquiry
              </Link>
              <h1 className="mt-2 font-display text-2xl font-extrabold sm:text-3xl">Electronic Reservation Slip</h1>
              <p className="mt-1 text-sm text-cream/60">
                {booking.trainName} · {pnrDisplay(booking.pnr)} · {booking.passengers.length} passenger(s)
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <span className="chip border-white/15 bg-white/5 text-cream/75">
                <Ticket className="h-3 w-3 text-gold-400" /> {booking.classCode} · {booking.quota}
              </span>
              <span className="chip border-rail-green/30 bg-rail-green/10 text-rail-green">Virtual · ₹0.00</span>
            </div>
          </div>
        </div>
      </section>

      <div className="page-shell relative z-10 -mt-4 pb-6">
        <TicketView
          booking={booking}
          train={train ? { number: train.number, name: train.name, loco: train.loco, composition: train.composition } : null}
          baseUrl={baseUrl}
          autoDownload={autoDownload}
          isNew={isNew}
        />
      </div>
    </>
  );
}
