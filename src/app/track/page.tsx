import { Activity, Clock3, MapPinned, TrainFront } from "lucide-react";
import TrainTracker from "@/components/TrainTracker";
import { TRAIN_MAP } from "@/config/norsConfig";
import { todayIST } from "@/lib/rail";

export const dynamic = "force-dynamic";

type SP = Promise<Record<string, string | string[] | undefined>>;
const one = (v: string | string[] | undefined, f: string) => (Array.isArray(v) ? v[0] ?? f : v ?? f);

export default async function TrackPage({ searchParams }: { searchParams: SP }) {
  const sp = await searchParams;
  const requested = one(sp.train, "12266");
  const initialTrain = TRAIN_MAP[requested] ? requested : "12266";
  const initialDate = one(sp.date, todayIST());

  return (
    <>
      <section className="relative overflow-hidden bg-navy-950 text-cream">
        <div className="absolute -right-20 -top-24 h-72 w-72 rounded-full bg-gold-500/20 blur-3xl" />
        <div className="page-shell relative py-9">
          <p className="eyebrow text-gold-400"><TrainFront className="h-3.5 w-3.5" /> NRP train tracking</p>
          <h1 className="mt-2 font-display text-3xl font-extrabold sm:text-4xl">Track a train</h1>
          <p className="mt-2 max-w-2xl text-sm text-cream/60">
            Follow any NRP service stop by stop, check its next platform and ETA, and read the full Punjab division timetable on one page.
          </p>
          <div className="mt-4 flex flex-wrap gap-2">
            <span className="chip border-white/15 bg-white/5 text-cream/70"><Activity className="h-3 w-3 text-rail-green" /> Live running status</span>
            <span className="chip border-white/15 bg-white/5 text-cream/70"><Clock3 className="h-3 w-3 text-gold-400" /> Full timetable</span>
            <span className="chip border-white/15 bg-white/5 text-cream/70"><MapPinned className="h-3 w-3 text-gold-400" /> Platform & ETA</span>
          </div>
          <p className="mt-3 text-[10px] text-cream/35">Virtual, schedule-based tracking for the Roblox NRP experience. It is not connected to real-world train GPS.</p>
        </div>
      </section>

      <div className="page-shell relative z-10 -mt-5">
        <TrainTracker initialTrain={initialTrain} initialDate={initialDate} />
      </div>
    </>
  );
}
