import { ArrowRight } from "lucide-react";
import type { CoachSpec } from "@/lib/types";
import { classTone } from "@/lib/ui";

export default function RakeDiagram({ composition, compact = false }: { composition: CoachSpec[]; compact?: boolean }) {
  return (
    <div className="min-w-0">
      <div className="mb-2 flex items-center justify-between text-[10px] font-semibold uppercase tracking-[0.18em] text-ink-soft">
        <span className="inline-flex items-center gap-1.5">
          Rake composition <ArrowRight className="h-3 w-3 text-gold-600" /> engine to tail
        </span>
        {!compact && <span className="hidden sm:inline">{composition.length} vehicles</span>}
      </div>
      <div className="scroll-thin min-w-0 overflow-x-auto pb-2">
        <div className="flex min-w-max items-stretch gap-1.5">
          {composition.map((c, i) => {
            if (c.kind === "loco") {
              return (
                <div
                  key={`${c.code}-${i}`}
                  className={`flex ${compact ? "h-16 w-16" : "h-20 w-20"} flex-col items-center justify-center rounded-lg border-2 border-gold-500 bg-navy-900 text-cream shadow-md`}
                  title={c.label}
                >
                  <span className="text-[8px] font-bold uppercase tracking-widest text-gold-400">Loco</span>
                  <span className="font-display text-[11px] font-extrabold leading-tight">{c.label}</span>
                </div>
              );
            }
            if (c.kind === "eog" || c.kind === "sldr" || c.kind === "gs") {
              return (
                <div
                  key={`${c.code}-${i}`}
                  className={`flex ${compact ? "h-16 w-10" : "h-20 w-12"} flex-col items-center justify-center rounded-md border border-slate-300 bg-slate-100 text-slate-500`}
                  title={c.label}
                >
                  <span className="text-[9px] font-bold">{c.code}</span>
                  <span className="mt-0.5 text-[7px] uppercase leading-tight">{c.kind === "gs" ? "Gen" : "Svc"}</span>
                </div>
              );
            }
            if (c.kind === "pc") {
              return (
                <div
                  key={`${c.code}-${i}`}
                  className={`flex ${compact ? "h-16 w-10" : "h-20 w-12"} flex-col items-center justify-center rounded-md border border-gold-600/40 bg-gold-100 text-gold-700`}
                  title={c.label}
                >
                  <span className="text-[9px] font-bold">PC</span>
                  <span className="mt-0.5 text-[7px] uppercase">Pantry</span>
                </div>
              );
            }
            const tone = classTone(c.classCode ?? "");
            return (
              <div
                key={`${c.code}-${i}`}
                className={`flex ${compact ? "h-16 w-11" : "h-20 w-13"} flex-col items-center justify-between rounded-md border px-1 py-1.5 ${tone.bg} ${tone.border}`}
                title={c.label}
              >
                <span className={`text-[10px] font-extrabold ${tone.text}`}>{c.code}</span>
                <span className={`rounded px-1 text-[7px] font-bold uppercase ${tone.text}`}>{c.classCode}</span>
                <span className="flex gap-0.5">
                  <span className="h-1 w-1 rounded-full bg-slate-400" />
                  <span className="h-1 w-1 rounded-full bg-slate-400" />
                </span>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
