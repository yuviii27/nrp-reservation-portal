"use client";

import { useState } from "react";
import { KeyRound, Loader2 } from "lucide-react";

export default function StaffPasswordForm() {
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setNotice("");
    if (newPassword !== confirm) {
      setError("The new passwords do not match.");
      return;
    }
    if (newPassword.length < 10) {
      setError("New password must be at least 10 characters.");
      return;
    }
    setBusy(true);
    try {
      const res = await fetch("/api/staff/password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ currentPassword, newPassword }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error ?? "Could not change the password.");
      setCurrentPassword("");
      setNewPassword("");
      setConfirm("");
      setNotice("Password changed. Use the new password next time you sign in.");
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="card p-5">
      <p className="eyebrow text-gold-700"><KeyRound className="h-3.5 w-3.5" /> Your account</p>
      <h2 className="mt-1 font-display text-xl font-extrabold text-navy-900">Change your password</h2>
      <p className="mt-1 text-xs text-ink-soft">Use a personal password that only you know. Never share a staff pass.</p>
      <form onSubmit={submit} className="mt-4 grid gap-3 sm:grid-cols-3">
        <div>
          <label className="field-label" htmlFor="current-password">Current password</label>
          <input id="current-password" type="password" className="field" autoComplete="current-password" value={currentPassword} onChange={(e) => setCurrentPassword(e.target.value)} required />
        </div>
        <div>
          <label className="field-label" htmlFor="new-password">New password</label>
          <input id="new-password" type="password" className="field" autoComplete="new-password" value={newPassword} onChange={(e) => setNewPassword(e.target.value)} minLength={10} required />
        </div>
        <div>
          <label className="field-label" htmlFor="confirm-password">Confirm new password</label>
          <input id="confirm-password" type="password" className="field" autoComplete="new-password" value={confirm} onChange={(e) => setConfirm(e.target.value)} minLength={10} required />
        </div>
        <div className="sm:col-span-3">
          <button type="submit" disabled={busy} className="btn-gold py-2! text-xs">
            {busy ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <KeyRound className="h-3.5 w-3.5" />} Save new password
          </button>
        </div>
      </form>
      {error && <p className="mt-3 rounded-lg border border-rail-red/30 bg-rail-red/5 px-3 py-2 text-xs font-semibold text-rail-red">{error}</p>}
      {notice && <p className="mt-3 rounded-lg border border-rail-green/30 bg-rail-green/5 px-3 py-2 text-xs font-semibold text-rail-green">{notice}</p>}
    </div>
  );
}
