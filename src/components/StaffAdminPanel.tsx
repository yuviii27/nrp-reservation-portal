"use client";

import { useEffect, useState } from "react";
import { KeyRound, Loader2, ShieldCheck, UserPlus, Users } from "lucide-react";
import type { StaffRole } from "@/lib/types";

interface StaffRow {
  id: string;
  username: string;
  name: string;
  role: StaffRole;
  passId: string;
  createdAt: string;
  active: boolean;
}

interface Overview {
  staff: number;
  pendingPass: number;
  waitlisted: number;
  chargesDue: number;
  chargesValue: number;
  bookings: number;
  passengers: number;
}

const ROLES: StaffRole[] = ["ADMIN", "TTE", "CLERK"];

export default function StaffAdminPanel() {
  const [staff, setStaff] = useState<StaffRow[]>([]);
  const [overview, setOverview] = useState<Overview | null>(null);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState("");
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [form, setForm] = useState({
    username: "",
    name: "",
    role: "TTE" as StaffRole,
    passId: "",
    password: "",
  });

  async function load() {
    setLoading(true);
    try {
      const [staffRes, overviewRes] = await Promise.all([fetch("/api/staff/users"), fetch("/api/staff/overview")]);
      const staffJson = await staffRes.json();
      const overviewJson = await overviewRes.json();
      if (!staffRes.ok) throw new Error(staffJson.error ?? "Could not load staff.");
      setStaff(staffJson.staff as StaffRow[]);
      if (overviewRes.ok) setOverview(overviewJson as Overview);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    void load();
  }, []);

  async function create(e: React.FormEvent) {
    e.preventDefault();
    setBusy("create");
    setError("");
    setNotice("");
    try {
      const res = await fetch("/api/staff/users", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(form),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error ?? "Could not create the staff account.");
      setNotice(`Staff account @${json.user.username} created.`);
      setForm({ username: "", name: "", role: "TTE", passId: "", password: "" });
      await load();
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setBusy("");
    }
  }

  async function patch(id: string, body: Record<string, unknown>, label: string) {
    setBusy(id);
    setError("");
    setNotice("");
    try {
      const res = await fetch("/api/staff/users", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id, ...body }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error ?? "Could not update the staff account.");
      setNotice(label);
      await load();
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setBusy("");
    }
  }

  function resetPassword(row: StaffRow) {
    const password = window.prompt(`New password for @${row.username} (minimum 8 characters)`);
    if (!password) return;
    if (password.length < 8) {
      setError("New password must be at least 8 characters.");
      return;
    }
    void patch(row.id, { password }, `Password reset for @${row.username}.`);
  }

  return (
    <div className="space-y-5">
      <div className="grid gap-3 sm:grid-cols-3 lg:grid-cols-6">
        {[
          ["Bookings", overview?.bookings ?? "—"],
          ["Passengers", overview?.passengers ?? "—"],
          ["Staff", overview?.staff ?? "—"],
          ["Duty passes", overview?.pendingPass ?? "—"],
          ["Waitlisted", overview?.waitlisted ?? "—"],
          ["Charges due", overview ? `₹${overview.chargesValue}` : "—"],
        ].map(([label, value]) => (
          <div key={label} className="rounded-xl border border-navy-900/10 bg-white px-3 py-3 shadow-sm">
            <p className="text-[9px] font-bold uppercase tracking-[0.16em] text-ink-soft">{label}</p>
            <p className="mono mt-1 font-display text-xl font-extrabold text-navy-900">{value}</p>
          </div>
        ))}
      </div>

      <div className="card p-5">
        <p className="eyebrow text-gold-700"><Users className="h-3.5 w-3.5" /> Staff accounts</p>
        <h2 className="mt-1 font-display text-xl font-extrabold text-navy-900">Access control</h2>
        <p className="mt-1 text-xs text-ink-soft">Create TTE and booking-clerk accounts, change roles, reset passwords or suspend access.</p>

        {error && <p className="mt-3 rounded-lg border border-rail-red/30 bg-rail-red/5 px-3 py-2 text-xs font-semibold text-rail-red">{error}</p>}
        {notice && <p className="mt-3 rounded-lg border border-rail-green/30 bg-rail-green/5 px-3 py-2 text-xs font-semibold text-rail-green">{notice}</p>}

        <div className="mt-4 overflow-x-auto rounded-xl border border-navy-900/10">
          <table className="w-full min-w-[680px] border-collapse text-left text-[11px]">
            <thead>
              <tr className="bg-navy-950 text-white">
                {["Staff", "Username", "Pass ID", "Role", "Status", "Actions"].map((h) => (
                  <th key={h} className="px-3 py-2 text-[9px] font-bold uppercase tracking-wider">{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {loading && <tr><td colSpan={6} className="px-3 py-6 text-center"><Loader2 className="mx-auto h-4 w-4 animate-spin text-ink-soft" /></td></tr>}
              {!loading && staff.map((row) => (
                <tr key={row.id} className="border-t border-navy-900/10 odd:bg-white even:bg-cream/50">
                  <td className="px-3 py-2 font-semibold text-navy-900">{row.name}</td>
                  <td className="mono px-3 py-2">@{row.username}</td>
                  <td className="mono px-3 py-2 text-ink-soft">{row.passId}</td>
                  <td className="px-3 py-2">
                    <select
                      className="rounded-md border border-navy-900/15 bg-white px-2 py-1 text-[10px] font-semibold"
                      value={row.role}
                      disabled={busy === row.id}
                      onChange={(e) => void patch(row.id, { role: e.target.value }, `Role updated for @${row.username}.`)}
                      aria-label={`Role for ${row.username}`}
                    >
                      {ROLES.map((role) => <option key={role} value={role}>{role}</option>)}
                    </select>
                  </td>
                  <td className="px-3 py-2">
                    <span className={`chip ${row.active ? "border-rail-green/30 bg-rail-green/10 text-rail-green" : "border-rail-red/30 bg-rail-red/10 text-rail-red"}`}>
                      {row.active ? "ACTIVE" : "SUSPENDED"}
                    </span>
                  </td>
                  <td className="px-3 py-2">
                    <div className="flex gap-1.5">
                      <button type="button" onClick={() => resetPassword(row)} disabled={busy === row.id} className="inline-flex items-center gap-1 rounded-md border border-navy-900/15 bg-white px-2 py-1 text-[10px] font-bold text-navy-800">
                        <KeyRound className="h-3 w-3" /> Reset
                      </button>
                      <button
                        type="button"
                        onClick={() => void patch(row.id, { active: !row.active }, `${row.active ? "Suspended" : "Reactivated"} @${row.username}.`)}
                        disabled={busy === row.id}
                        className={`rounded-md border px-2 py-1 text-[10px] font-bold ${row.active ? "border-rail-red/40 bg-rail-red/10 text-rail-red" : "border-rail-green/40 bg-rail-green/10 text-rail-green"}`}
                      >
                        {row.active ? "Suspend" : "Reactivate"}
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      <div className="card p-5">
        <p className="eyebrow text-gold-700"><UserPlus className="h-3.5 w-3.5" /> New staff pass</p>
        <h2 className="mt-1 font-display text-xl font-extrabold text-navy-900">Issue a staff account</h2>
        <form onSubmit={create} className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
          <div>
            <label className="field-label" htmlFor="new-name">Full name</label>
            <input id="new-name" className="field" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} required />
          </div>
          <div>
            <label className="field-label" htmlFor="new-username">Username</label>
            <input id="new-username" className="field mono" value={form.username} onChange={(e) => setForm({ ...form, username: e.target.value })} placeholder="tte2" required />
          </div>
          <div>
            <label className="field-label" htmlFor="new-pass">Pass ID</label>
            <input id="new-pass" className="field mono" value={form.passId} onChange={(e) => setForm({ ...form, passId: e.target.value })} placeholder="NRP-TTE-0000" required />
          </div>
          <div>
            <label className="field-label" htmlFor="new-role">Role</label>
            <select id="new-role" className="field" value={form.role} onChange={(e) => setForm({ ...form, role: e.target.value as StaffRole })}>
              {ROLES.map((role) => <option key={role} value={role}>{role}</option>)}
            </select>
          </div>
          <div>
            <label className="field-label" htmlFor="new-password">Password</label>
            <input id="new-password" type="password" className="field" value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} minLength={8} required />
          </div>
          <div className="sm:col-span-2 lg:col-span-5">
            <button type="submit" disabled={busy === "create"} className="btn-gold">
              {busy === "create" ? <Loader2 className="h-4 w-4 animate-spin" /> : <ShieldCheck className="h-4 w-4" />} Create staff pass
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
