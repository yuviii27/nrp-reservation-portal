import { ClipboardList, Printer, Users } from "lucide-react";
import ChartView from "@/components/ChartView";
import { loadStore } from "@/lib/store";
import { todayIST } from "@/lib/rail";
import { TRAIN_MAP, TRAINS } from "@/config/norsConfig";
import { getStaffSession } from "@/lib/staffAuth";
import { redirect } from "next/navigation";

export const dynamic = "force-dynamic";

type SP = Promise<Record<string, string | string[] | undefined>>;
const one = (v: string | string[] | undefined, f: string) => (Array.isArray(v) ? v[0] ?? f : v ?? f);

export default async function ChartPage({ searchParams }: { searchParams: SP }) {
  const session = await getStaffSession();
  if (!session) redirect("/staff/login?next=/chart");
  const sp = await searchParams;
  await loadStore();
  const train = one(sp.train, "12266");
  const date = one(sp.date, todayIST());
  const initialTrain = TRAIN_MAP[train] ? train : "12266";

  return (
    <>
      <section className="relative overflow-hidden bg-navy-950 text-cream">
        <div className="absolute -right-20 -top-24 h-64 w-64 rounded-full bg-gold-500/20 blur-3xl" />
        <div className="page-shell relative py-10">
          <p className="eyebrow text-gold-400"><ClipboardList className="h-3.5 w-3.5" /> Reservation chart</p>
          <h1 className="mt-2 font-display text-3xl font-extrabold sm:text-4xl">First & second chart</h1>
          <p className="mt-2 max-w-2xl text-sm text-cream/60">
            Berth-by-berth occupancy across every coach, exactly as the TTE sees it after chart preparation. Filter by
            occupied or vacant, or search a Roblox username to find their seat.
          </p>
          <div className="mt-4 flex flex-wrap gap-2">
            <span className="chip border-white/15 bg-white/5 text-cream/70"><Users className="h-3 w-3 text-gold-400" /> Every coach</span>
            <span className="chip border-white/15 bg-white/5 text-cream/70"><Printer className="h-3 w-3 text-gold-400" /> Print-ready</span>
          </div>
        </div>
      </section>

      <div className="page-shell relative z-10 -mt-5">
        <ChartView initialTrain={initialTrain} initialDate={date} trains={TRAINS.map((t) => ({ number: t.number, name: t.name }))} />
      </div>
    </>
  );
}
