import Link from "next/link";
import { Info, ShieldCheck } from "lucide-react";
import { BRAND } from "@/config/norsConfig";

export default function DisclaimerTicker() {
  return (
    <div className="fixed inset-x-0 top-0 z-50 h-9 border-b border-white/10 bg-navy-950 text-[11px] font-medium tracking-wide text-cream/85 print:hidden">
      <div className="page-shell flex h-full items-center gap-3">
        <Link
          href="/about"
          className="inline-flex shrink-0 items-center gap-1.5 font-semibold text-gold-300 transition hover:text-gold-200"
        >
          <Info className="h-3.5 w-3.5" aria-hidden />
          About NORS
        </Link>
        <span className="hidden h-3 w-px bg-white/15 sm:block" aria-hidden />
        <p className="hidden min-w-0 flex-1 items-center gap-2 text-cream/60 sm:flex">
          <ShieldCheck className="h-3.5 w-3.5 shrink-0 text-gold-400" aria-hidden />
          <span className="truncate">{BRAND.disclaimer}</span>
        </p>
        <span className="ml-auto shrink-0 text-[10px] font-semibold uppercase tracking-[0.16em] text-gold-200">
          ₹0.00 · Virtual
        </span>
      </div>
    </div>
  );
}
