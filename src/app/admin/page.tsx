import Link from "next/link";
import { redirect } from "next/navigation";
import { ArrowLeft, LayoutDashboard, ShieldCheck, TrainFront } from "lucide-react";
import ChargesDesk from "@/components/ChargesDesk";
import BookingControlPanel from "@/components/BookingControlPanel";
import BookingsRegister from "@/components/BookingsRegister";
import StaffAdminPanel from "@/components/StaffAdminPanel";
import StaffSignOut from "@/components/StaffSignOut";
import { getStaffSession } from "@/lib/staffAuth";

export const dynamic = "force-dynamic";

export default async function AdminPage() {
  const session = await getStaffSession();
  if (!session) redirect("/staff/login?next=/admin");
  if (session.role !== "ADMIN") redirect("/staff");

  return (
    <>
      <section className="relative overflow-hidden bg-navy-950 text-cream">
        <div className="absolute -right-20 -top-24 h-72 w-72 rounded-full bg-gold-500/20 blur-3xl" />
        <div className="page-shell relative py-8">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div>
              <p className="eyebrow text-gold-400"><ShieldCheck className="h-3.5 w-3.5" /> NORS administration</p>
              <h1 className="mt-2 font-display text-3xl font-extrabold sm:text-4xl">Admin console</h1>
              <p className="mt-2 max-w-2xl text-sm text-cream/60">
                Signed in as <strong className="text-cream">{session.name}</strong> · {session.passId}
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <Link href="/staff" className="inline-flex items-center gap-1.5 rounded-lg border border-white/15 bg-white/5 px-3 py-2 text-[11px] font-semibold text-cream/80 transition hover:bg-white/10">
                <ArrowLeft className="h-4 w-4" /> Staff desk
              </Link>
              <Link href="/admin" className="inline-flex items-center gap-1.5 rounded-lg border border-gold-500/40 bg-gold-500/10 px-3 py-2 text-[11px] font-semibold text-gold-300">
                <LayoutDashboard className="h-4 w-4" /> Admin
              </Link>
              <Link href="/admin/trains" className="inline-flex items-center gap-1.5 rounded-lg border border-white/15 bg-white/5 px-3 py-2 text-[11px] font-semibold text-cream/80 transition hover:bg-white/10">
                <TrainFront className="h-4 w-4 text-gold-400" /> Train manager
              </Link>
              <StaffSignOut compact />
            </div>
          </div>
        </div>
      </section>

      <div className="page-shell relative z-10 -mt-5 space-y-5">
        <BookingControlPanel />
        <BookingsRegister canManage />
        <StaffAdminPanel />
        <ChargesDesk canWaive />
      </div>
    </>
  );
}
