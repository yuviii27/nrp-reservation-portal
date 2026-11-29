import { redirect } from "next/navigation";
import { BadgeCheck, ShieldCheck, UserX } from "lucide-react";
import ChargesDesk from "@/components/ChargesDesk";
import StaffSignOut from "@/components/StaffSignOut";
import TtePortal from "@/components/TtePortal";
import { getStaffSession } from "@/lib/staffAuth";

export const dynamic = "force-dynamic";

export default async function TtePage() {
  const session = await getStaffSession();
  if (!session) redirect("/staff/login?next=/tte");
  if (session.role !== "TTE" && session.role !== "ADMIN") redirect("/staff");

  return (
    <>
      <section className="relative overflow-hidden bg-navy-950 text-cream">
        <div className="absolute -right-20 -top-24 h-64 w-64 rounded-full bg-gold-500/20 blur-3xl" />
        <div className="page-shell relative py-10">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div>
              <p className="eyebrow text-gold-400"><ShieldCheck className="h-3.5 w-3.5" /> TTE / Staff verification</p>
              <h1 className="mt-2 font-display text-3xl font-extrabold sm:text-4xl">On-board verification portal</h1>
              <p className="mt-2 max-w-2xl text-sm text-cream/60">
                Signed in as <strong className="text-cream">{session.name}</strong> · pass{" "}
                <span className="mono text-gold-300">{session.passId}</span>. Look up a player by PNR or Roblox username and
                mark them as checked & boarded, or not turned up (NTU).
              </p>
            </div>
            <StaffSignOut compact />
          </div>
          <div className="mt-4 flex flex-wrap gap-2">
            <span className="chip border-white/15 bg-white/5 text-cream/70"><BadgeCheck className="h-3 w-3 text-gold-400" /> Checked & boarded</span>
            <span className="chip border-white/15 bg-white/5 text-cream/70"><UserX className="h-3 w-3 text-gold-400" /> NTU marking</span>
          </div>
        </div>
      </section>

      <div className="page-shell relative z-10 -mt-5 space-y-5">
        <TtePortal />
        <ChargesDesk canWaive={session.role === "ADMIN"} />
      </div>
    </>
  );
}
