"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { KeyRound, Loader2, LogIn, ShieldCheck, UserRound } from "lucide-react";

const DEMO = [
  { role: "Administrator", username: "simar", password: "nors123@", note: "Staff accounts, charges, full access" },
  { role: "TTE", username: "tte1", password: "norsstaff12@", note: "Verify passengers, issue charges" },
  { role: "Booking Clerk", username: "clerk1", password: "norsstaff12@", note: "Confirm tickets, allocate berths" },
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
    <div className="grid gap-6 lg:grid-cols-[1fr_1.1fr]">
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
                placeholder="e.g. tte1"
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
        <p className="eyebrow text-gold-400"><ShieldCheck className="h-3.5 w-3.5" /> Demo staff passes</p>
        <h3 className="mt-2 font-display text-xl font-extrabold">Try each desk</h3>
        <p className="mt-1 text-xs text-cream/55">Click a pass to fill the sign-in form. Change these passwords before going live.</p>
        <div className="mt-4 space-y-2">
          {DEMO.map((account) => (
            <button
              key={account.username}
              type="button"
              onClick={() => {
                setUsername(account.username);
                setPassword(account.password);
                setError("");
              }}
              className="w-full rounded-xl border border-white/10 bg-white/5 px-4 py-3 text-left transition hover:border-gold-400/40 hover:bg-white/10"
            >
              <div className="flex items-center justify-between gap-3">
                <span className="text-sm font-bold text-cream">{account.role}</span>
                <span className="mono text-[10px] text-gold-300">{account.username} / {account.password}</span>
              </div>
              <p className="mt-0.5 text-[11px] text-cream/50">{account.note}</p>
            </button>
          ))}
        </div>
        <div className="mt-5 rounded-xl border border-gold-500/25 bg-gold-500/10 px-4 py-3 text-[11px] leading-relaxed text-gold-100">
          Override the demo passwords with <span className="mono">NRP_STAFF_ADMIN_PASSWORD</span>,{" "}
          <span className="mono">NRP_STAFF_TTE_PASSWORD</span> and{" "}
          <span className="mono">NRP_STAFF_CLERK_PASSWORD</span>, and set a strong{" "}
          <span className="mono">STAFF_SESSION_SECRET</span>.
        </div>
      </div>
    </div>
  );
}
