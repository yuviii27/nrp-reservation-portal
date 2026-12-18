import Link from "next/link";
import { redirect } from "next/navigation";
import { BadgeCheck, ClipboardList, LayoutDashboard, ShieldCheck, TicketCheck, Users } from "lucide-react";
import AllocationDesk from "@/components/AllocationDesk";
import BookingsRegister from "@/components/BookingsRegister";
import ChargesDesk from "@/components/ChargesDesk";
import StaffSignOut from "@/components/StaffSignOut";
import StaffPasswordForm from "@/components/StaffPasswordForm";
import TtePortal from "@/components/TtePortal";
import { getStaffSession, roleLabel } from "@/lib/staffAuth";
import { staffOverview } from "@/lib/staffStore";

export const dynamic = "force-dynamic";

export default async function StaffPage() {
  const session = await getStaffSession();
  if (!session) redirect("/staff/login?next=/staff");
  const overview = await staffOverview();
  const isAdmin = session.role === "ADMIN";
  const isTte = session.role === "TTE" || isAdmin;
  const isClerk = session.role === "CLERK" || isAdmin;

  return (
    <>
      <section className="relative overflow-hidden bg-navy-950 text-cream">
        <div className="absolute -right-20 -top-24 h-72 w-72 rounded-full bg-gold-500/20 blur-3xl" />
        <div className="page-shell relative py-8">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div>
              <p className="eyebrow text-gold-400"><ShieldCheck className="h-3.5 w-3.5" /> NORS staff portal</p>
              <h1 className="mt-2 font-display text-3xl font-extrabold sm:text-4xl">Operations desk</h1>
              <p className="mt-2 max-w-2xl text-sm text-cream/60">
                Signed in as <strong className="text-cream">{session.name}</strong> · {roleLabel(session.role)} · pass{" "}
                <span className="mono text-gold-300">{session.passId}</span>
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              {isAdmin && (
                <Link href="/admin" className="inline-flex items-center gap-1.5 rounded-lg border border-gold-500/40 bg-gold-500/10 px-3 py-2 text-[11px] font-semibold text-gold-300 transition hover:bg-gold-500/20">
                  <LayoutDashboard className="h-4 w-4" /> Admin console
                </Link>
              )}
              <StaffSignOut compact />
            </div>
          </div>

          <div className="mt-5 grid grid-cols-2 gap-2 sm:grid-cols-5">
            {[
              ["Bookings", overview.bookings],
              ["Passengers", overview.passengers],
              ["Duty passes", overview.pendingPass],
              ["Waitlisted", overview.waitlisted],
              ["Charges due", `₹${overview.chargesValue}`],
            ].map(([label, value]) => (
              <div key={label} className="rounded-xl border border-white/10 bg-white/5 px-3 py-2.5">
                <p className="text-[9px] font-bold uppercase tracking-[0.16em] text-cream/45">{label}</p>
                <p className="mono mt-1 font-display text-lg font-extrabold text-cream">{value}</p>
              </div>
            ))}
          </div>

          <div className="mt-4 flex flex-wrap gap-2">
            <Link href="/chart" className="chip border-white/15 bg-white/5 text-cream/70">
              <ClipboardList className="h-3 w-3 text-gold-400" /> Reservation chart
            </Link>
            {isTte && <a href="#tte" className="chip border-white/15 bg-white/5 text-cream/70"><BadgeCheck className="h-3 w-3 text-gold-400" /> TTE verification</a>}
            {isClerk && <a href="#allocation" className="chip border-white/15 bg-white/5 text-cream/70"><TicketCheck className="h-3 w-3 text-gold-400" /> Seat allocation</a>}
            {isTte && <a href="#charges" className="chip border-white/15 bg-white/5 text-cream/70"><Users className="h-3 w-3 text-gold-400" /> Charges</a>}
          </div>
        </div>
      </section>

      <div className="page-shell relative z-10 -mt-5 space-y-5">
        {isTte && (
          <section id="tte" className="scroll-mt-24">
            <TtePortal />
          </section>
        )}

        {isTte && (
          <section id="charges" className="scroll-mt-24">
            <ChargesDesk canWaive={isAdmin} />
          </section>
        )}

        {isClerk && (
          <section className="scroll-mt-24">
            <BookingsRegister canManage />
          </section>
        )}

        {isClerk && (
          <section id="allocation" className="scroll-mt-24">
            <AllocationDesk />
          </section>
        )}

        <StaffPasswordForm />

        {isAdmin && (
          <div className="card flex flex-wrap items-center justify-between gap-3 p-5">
            <div>
              <p className="font-display text-lg font-extrabold text-navy-900">Administrator console</p>
              <p className="mt-0.5 text-xs text-ink-soft">Create staff passes, change roles, reset passwords and review the penalty register.</p>
            </div>
            <Link href="/admin" className="btn-gold"><LayoutDashboard className="h-4 w-4" /> Open admin console</Link>
          </div>
        )}
      </div>
    </>
  );
}
