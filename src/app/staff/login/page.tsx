import { redirect } from "next/navigation";
import { ShieldCheck } from "lucide-react";
import StaffLoginForm from "@/components/StaffLoginForm";
import { getStaffSession } from "@/lib/staffAuth";

export const dynamic = "force-dynamic";

export default async function StaffLoginPage({ searchParams }: { searchParams: Promise<{ next?: string }> }) {
  const session = await getStaffSession();
  if (session) redirect("/staff");
  const { next } = await searchParams;
  return (
    <>
      <section className="relative overflow-hidden bg-navy-950 text-cream">
        <div className="absolute -right-24 -top-28 h-72 w-72 rounded-full bg-gold-500/20 blur-3xl" />
        <div className="page-shell relative py-10">
          <p className="eyebrow text-gold-400"><ShieldCheck className="h-3.5 w-3.5" /> Staff & administration</p>
          <h1 className="mt-2 font-display text-3xl font-extrabold sm:text-4xl">NRP staff portal</h1>
          <p className="mt-2 max-w-2xl text-sm text-cream/60">
            For Travelling Ticket Examiners, booking clerks and NORS administrators. Passenger tools remain available to everyone;
            these desks are restricted.
          </p>
        </div>
      </section>
      <div className="page-shell relative z-10 -mt-5">
        <StaffLoginForm next={next ?? "/staff"} />
      </div>
    </>
  );
}
