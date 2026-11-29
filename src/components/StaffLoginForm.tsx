"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { ArrowUpRight, KeyRound, Loader2, LogIn, ScanLine, ShieldCheck, Ticket, UserRound } from "lucide-react";
import { BRAND } from "@/config/norsConfig";

const DESKS = [
  { role: "Administrator", note: "Staff accounts, duty passes, charges and full oversight.", icon: ShieldCheck },
  { role: "Travelling Ticket Examiner", note: "On-board verification, NTU marking and penalty charges.", icon: ScanLine },
  { role: "Booking Clerk", note: "Ticket confirmation, berth allocation and duty-pass approval.", icon: Ticket },
];

export default function StaffLoginForm({ next }: { next: string }) {
  const router = useRouter();
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError("");
    try {
      const res = await fetch("/api/staff/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ username, password }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error ?? "Sign-in failed.");
      router.push(next || "/staff");
      router.refresh();
    } catch (err) {
      setError((err as Error).message);
      setBusy(false);
    }
  }

  return (
    <div className="grid items-start gap-6 lg:grid-cols-[1fr_1.1fr]">
      <div className="card p-6">
        <div className="flex items-center gap-2 text-[10px] font-bold uppercase tracking-[0.2em] text-gold-700">
          <ShieldCheck className="h-4 w-4" /> NORS staff access
        </div>
        <h2 className="mt-2 font-display text-2xl font-extrabold text-navy-900">Sign in to the staff portal</h2>
        <p className="mt-1 text-sm text-ink-soft">
          TTE verification, virtual penalty charges, duty-pass approvals and berth allocation.
        </p>
        <form onSubmit={submit} className="mt-5 space-y-4">
          <div>
            <label className="field-label" htmlFor="staff-username">Staff username</label>
            <div className="relative">
              <UserRound className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-soft" />
              <input
                id="staff-username"
                className="field pl-10"
                autoComplete="username"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                placeholder="Your staff username"
                required
              />
            </div>
          </div>
          <div>
            <label className="field-label" htmlFor="staff-password">Password</label>
            <div className="relative">
              <KeyRound className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-soft" />
              <input
                id="staff-password"
                type="password"
                className="field pl-10"
                autoComplete="current-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Staff password"
                required
              />
            </div>
          </div>
          {error && <p className="rounded-lg border border-rail-red/30 bg-rail-red/5 px-3 py-2 text-xs font-semibold text-rail-red">{error}</p>}
          <button type="submit" disabled={busy} className="btn-gold w-full justify-center">
            {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <LogIn className="h-4 w-4" />}
            {busy ? "Signing in..." : "Open staff portal"}
          </button>
        </form>
        <p className="mt-3 text-[11px] leading-relaxed text-ink-soft">
          Staff sessions last 8 hours. This portal is for NRP roleplay staff only; never share a staff pass ID or password.
        </p>
      </div>

      <div className="rounded-2xl border border-navy-900/10 bg-navy-950 p-6 text-cream shadow-card">
        <p className="eyebrow text-gold-400"><ShieldCheck className="h-3.5 w-3.5" /> Duty staff guide</p>
        <h3 className="mt-2 font-display text-xl font-extrabold">Before you sign in</h3>
        <p className="mt-1 text-xs leading-relaxed text-cream/55">
          The staff portal is restricted to NORS duty staff. Passes are issued by the leadership team and tied to one desk.
        </p>

        <div className="mt-5 space-y-2">
          {DESKS.map((desk) => (
            <div key={desk.role} className="flex gap-3 rounded-xl border border-white/10 bg-white/5 px-4 py-3">
              <desk.icon className="mt-0.5 h-4 w-4 shrink-0 text-gold-400" />
              <div>
                <p className="text-sm font-bold text-cream">{desk.role}</p>
                <p className="mt-0.5 text-[11px] leading-relaxed text-cream/50">{desk.note}</p>
              </div>
            </div>
          ))}
        </div>

        <div className="mt-5 border-t border-white/10 pt-4">
          <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-cream/40">Access rules</p>
          <ul className="mt-2.5 space-y-2 text-[11px] leading-relaxed text-cream/60">
            <li className="flex gap-2"><KeyRound className="mt-0.5 h-3.5 w-3.5 shrink-0 text-gold-400" /> Passwords and staff pass IDs are personal. Never share them.</li>
            <li className="flex gap-2"><KeyRound className="mt-0.5 h-3.5 w-3.5 shrink-0 text-gold-400" /> Sessions expire after 8 hours. Sign out on shared devices.</li>
            <li className="flex gap-2"><KeyRound className="mt-0.5 h-3.5 w-3.5 shrink-0 text-gold-400" /> Lost or compromised pass? Ask an administrator to reset it.</li>
          </ul>
        </div>

        <a
          href={BRAND.DISCORD_INVITE_URL}
          target="_blank"
          rel="noreferrer"
          className="mt-5 inline-flex items-center gap-1.5 text-xs font-bold text-gold-300 transition hover:text-gold-200"
        >
          Request staff access in Discord <ArrowUpRight className="h-3.5 w-3.5" />
        </a>
      </div>
    </div>
  );
}
