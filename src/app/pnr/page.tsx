import { FileSearch, ShieldCheck, Ticket } from "lucide-react";
import PnrLookup from "@/components/PnrLookup";
import { loadStore, samplePnr } from "@/lib/store";

export const dynamic = "force-dynamic";

export default async function PnrPage() {
  await loadStore();
  const sample = await samplePnr();
  return (
    <>
      <section className="relative overflow-hidden bg-navy-950 text-cream">
        <div className="absolute -right-20 -top-24 h-64 w-64 rounded-full bg-gold-500/20 blur-3xl" />
        <div className="page-shell relative py-10">
          <p className="eyebrow text-gold-400"><FileSearch className="h-3.5 w-3.5" /> PNR enquiry</p>
          <h1 className="mt-2 font-display text-3xl font-extrabold sm:text-4xl">Find your reservation</h1>
          <p className="mt-2 max-w-2xl text-sm text-cream/60">
            Pull up any NRP electronic reservation slip by its 10-digit PNR. Re-download the PDF, check berth
            allotment, or cancel instantly — cancellation frees the berth on the live seat map and promotes the RAC queue.
          </p>
          <div className="mt-4 flex flex-wrap gap-2">
            <span className="chip border-white/15 bg-white/5 text-cream/70"><Ticket className="h-3 w-3 text-gold-400" /> Instant lookup</span>
            <span className="chip border-white/15 bg-white/5 text-cream/70"><ShieldCheck className="h-3 w-3 text-gold-400" /> Free cancellation</span>
          </div>
        </div>
      </section>

      <div className="page-shell relative z-10 -mt-5">
        <PnrLookup samplePnr={sample} />
      </div>
    </>
  );
}
