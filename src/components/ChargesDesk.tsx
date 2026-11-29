"use client";

import { useEffect, useState } from "react";
import { BadgeIndianRupee, Loader2, ReceiptText, Search } from "lucide-react";
import type { Charge } from "@/lib/types";

export default function ChargesDesk({ canWaive }: { canWaive: boolean }) {
  const [charges, setCharges] = useState<Charge[]>([]);
  const [q, setQ] = useState("");
  const [status, setStatus] = useState("all");
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState("");
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [pnr, setPnr] = useState("");
  const [roblox, setRoblox] = useState("");
  const [amount, setAmount] = useState("250");
  const [reason, setReason] = useState("Travelling without a valid virtual ticket");

  useEffect(() => {
    let active = true;
    setLoading(true);
    fetch(`/api/staff/charges?q=${encodeURIComponent(q)}&status=${status}`)
      .then(async (res) => {
        const json = await res.json();
        if (!res.ok) throw new Error(json.error ?? "Could not load charges.");
        if (active) setCharges(json.charges as Charge[]);
      })
      .catch((err) => active && setError((err as Error).message))
      .finally(() => active && setLoading(false));
    return () => {
      active = false;
    };
  }, [q, status]);

  async function create(e: React.FormEvent) {
    e.preventDefault();
    setBusy("create");
    setError("");
    setNotice("");
    try {
      const res = await fetch("/api/staff/charges", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ pnr, roblox: roblox || null, amount: Number(amount), reason }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error ?? "Could not issue the charge.");
      setCharges((prev) => [json.charge as Charge, ...prev]);
      setPnr("");
      setRoblox("");
      setNotice(`Charge ${json.charge.id} issued for ₹${json.charge.amount}.`);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setBusy("");
    }
  }

  async function setChargeStatus(id: string, next: "paid" | "waived") {
    setBusy(id);
    setError("");
    setNotice("");
    try {
      const res = await fetch("/api/staff/charges", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id, status: next }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error ?? "Could not update the charge.");
      setCharges((prev) => prev.map((c) => (c.id === id ? (json.charge as Charge) : c)));
      setNotice(`${id} marked ${next}.`);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setBusy("");
    }
  }

  return (
    <div className="card p-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <p className="eyebrow text-gold-700"><BadgeIndianRupee className="h-3.5 w-3.5" /> TTE charges</p>
          <h2 className="mt-1 font-display text-xl font-extrabold text-navy-900">Virtual penalty register</h2>
          <p className="mt-1 text-xs text-ink-soft">Issue, view and settle on-board penalties. These are virtual roleplay amounts, not real fares.</p>
        </div>
        <span className="chip border-gold-500/30 bg-gold-500/10 text-gold-800">All fares remain ₹0.00</span>
      </div>

      <form onSubmit={create} className="mt-4 grid gap-3 rounded-xl border border-navy-900/10 bg-cream/60 p-4 sm:grid-cols-2 lg:grid-cols-5">
        <div>
          <label className="field-label" htmlFor="charge-pnr">PNR</label>
          <input id="charge-pnr" className="field mono" value={pnr} onChange={(e) => setPnr(e.target.value)} placeholder="10-digit PNR" required />
        </div>
        <div>
          <label className="field-label" htmlFor="charge-roblox">Roblox username (optional)</label>
          <input id="charge-roblox" className="field" value={roblox} onChange={(e) => setRoblox(e.target.value)} placeholder="@username" />
        </div>
        <div>
          <label className="field-label" htmlFor="charge-amount">Amount (₹)</label>
          <input id="charge-amount" type="number" min={0} max={5000} step={10} className="field" value={amount} onChange={(e) => setAmount(e.target.value)} required />
        </div>
        <div className="sm:col-span-2">
          <label className="field-label" htmlFor="charge-reason">Reason</label>
          <input id="charge-reason" className="field" value={reason} onChange={(e) => setReason(e.target.value)} required />
        </div>
        <div className="sm:col-span-2 lg:col-span-5">
          <button type="submit" disabled={busy === "create"} className="btn-gold">
            {busy === "create" ? <Loader2 className="h-4 w-4 animate-spin" /> : <ReceiptText className="h-4 w-4" />} Issue charge
          </button>
        </div>
      </form>

      {error && <p className="mt-3 rounded-lg border border-rail-red/30 bg-rail-red/5 px-3 py-2 text-xs font-semibold text-rail-red">{error}</p>}
      {notice && <p className="mt-3 rounded-lg border border-rail-green/30 bg-rail-green/5 px-3 py-2 text-xs font-semibold text-rail-green">{notice}</p>}

      <div className="mt-4 flex flex-wrap items-end gap-3">
        <div className="min-w-[200px] flex-1">
          <label className="field-label" htmlFor="charge-q">Find a charge</label>
          <div className="relative">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-soft" />
            <input id="charge-q" className="field pl-10" value={q} onChange={(e) => setQ(e.target.value)} placeholder="PNR, username or reason" />
          </div>
        </div>
        <select className="field max-w-[180px]" value={status} onChange={(e) => setStatus(e.target.value)} aria-label="Charge status">
          <option value="all">All statuses</option>
          <option value="due">Due</option>
          <option value="paid">Paid</option>
          <option value="waived">Waived</option>
        </select>
      </div>

      <div className="mt-3 overflow-x-auto rounded-xl border border-navy-900/10">
        <table className="w-full min-w-[720px] border-collapse text-left text-[11px]">
          <thead>
            <tr className="bg-navy-950 text-white">
              {["Charge", "PNR", "Passenger", "Amount", "Reason", "Issued by", "Status", "Action"].map((h) => (
                <th key={h} className="px-3 py-2 text-[9px] font-bold uppercase tracking-wider">{h}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {loading && (
              <tr><td colSpan={8} className="px-3 py-6 text-center text-ink-soft"><Loader2 className="mx-auto h-4 w-4 animate-spin" /></td></tr>
            )}
            {!loading && charges.length === 0 && (
              <tr><td colSpan={8} className="px-3 py-6 text-center text-ink-soft">No charges found.</td></tr>
            )}
            {!loading && charges.map((c) => (
              <tr key={c.id} className="border-t border-navy-900/10 odd:bg-white even:bg-cream/50">
                <td className="mono px-3 py-2 font-bold text-navy-900">{c.id}</td>
                <td className="mono px-3 py-2">{c.pnr}</td>
                <td className="px-3 py-2">{c.roblox ? `@${c.roblox}` : "—"}</td>
                <td className="mono px-3 py-2 font-bold">₹{c.amount}</td>
                <td className="max-w-[220px] px-3 py-2 text-ink-soft">{c.reason}</td>
                <td className="px-3 py-2">{c.issuedByName}</td>
                <td className="px-3 py-2">
                  <span className={`chip ${c.status === "due" ? "border-gold-500/40 bg-gold-500/10 text-gold-800" : c.status === "paid" ? "border-rail-green/30 bg-rail-green/10 text-rail-green" : "border-slate-300 bg-slate-100 text-slate-600"}`}>
                    {c.status.toUpperCase()}
                  </span>
                </td>
                <td className="px-3 py-2">
                  {c.status === "due" ? (
                    <div className="flex gap-1.5">
                      <button type="button" onClick={() => setChargeStatus(c.id, "paid")} disabled={busy === c.id} className="rounded-md border border-rail-green/40 bg-rail-green/10 px-2 py-1 text-[10px] font-bold text-rail-green">
                        Mark paid
                      </button>
                      {canWaive && (
                        <button type="button" onClick={() => setChargeStatus(c.id, "waived")} disabled={busy === c.id} className="rounded-md border border-slate-300 bg-white px-2 py-1 text-[10px] font-bold text-slate-600">
                          Waive
                        </button>
                      )}
                    </div>
                  ) : (
                    <span className="text-[10px] text-ink-soft">Settled</span>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
