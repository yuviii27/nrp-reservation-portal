"use client";

import { useEffect, useState } from "react";
import { Loader2, Power, ShieldAlert, Trash2 } from "lucide-react";

async function parseJson<T>(res: Response): Promise<T> {
  const text = await res.text();
  try {
    return JSON.parse(text) as T;
  } catch {
    throw new Error(`The server returned an unexpected response (HTTP ${res.status}).`);
  }
}

interface Settings {
  bookingsOpen: boolean;
  closedMessage: string;
  updatedAt: string | null;
  updatedBy: string | null;
}

export default function BookingControlPanel() {
  const [settings, setSettings] = useState<Settings | null>(null);
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState("");
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  async function load() {
    try {
      const res = await fetch("/api/settings", { cache: "no-store" });
      const json = await parseJson<Settings>(res);
      setSettings(json);
      setMessage(json.closedMessage);
    } catch {
      setError("Could not load the booking window.");
    }
  }

  useEffect(() => {
    void load();
  }, []);

  async function save(bookingsOpen: boolean) {
    setBusy(bookingsOpen ? "open" : "close");
    setError("");
    setNotice("");
    try {
      const res = await fetch("/api/settings", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ bookingsOpen, closedMessage: message }),
      });
      const json = await parseJson<{ error?: string; settings: Settings }>(res);
      if (!res.ok) throw new Error(json.error ?? "Could not update the booking window.");
      setSettings(json.settings as Settings);
      setNotice(bookingsOpen ? "Bookings are now OPEN." : "Bookings are now CLOSED.");
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setBusy("");
    }
  }

  async function cleanup(action: "purge-seeds" | "reset-all") {
    const promptText =
      action === "purge-seeds"
        ? "Remove every demo/seed booking and test booking? Real passenger bookings will be kept."
        : "Delete EVERY booking, including real passengers? This cannot be undone.";
    if (!window.confirm(promptText)) return;
    let confirm = "";
    if (action === "reset-all") {
      confirm = window.prompt('Type RESET to delete every booking') ?? "";
      if (confirm !== "RESET") {
        setError("Reset cancelled: RESET was not typed.");
        return;
      }
    }
    setBusy(action);
    setError("");
    setNotice("");
    try {
      const res = await fetch("/api/admin/data", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action, confirm }),
      });
      const json = await parseJson<{ error?: string; removedSeeds: number; removedTests: number; remaining: number }>(res);
      if (!res.ok) throw new Error(json.error ?? "Cleanup failed.");
      setNotice(`Cleanup complete: ${json.removedSeeds} seed and ${json.removedTests} test bookings removed. ${json.remaining} bookings remain.`);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setBusy("");
    }
  }

  return (
    <div className="card p-5">
      <p className="eyebrow text-gold-700"><Power className="h-3.5 w-3.5" /> Booking window</p>
      <h2 className="mt-1 font-display text-xl font-extrabold text-navy-900">Open or close reservations</h2>
      <p className="mt-1 text-xs text-ink-soft">
        When closed, the public site shows your message and the booking API rejects new reservations. Existing PNRs stay available.
      </p>

      {error && <p className="mt-3 rounded-lg border border-rail-red/30 bg-rail-red/5 px-3 py-2 text-xs font-semibold text-rail-red">{error}</p>}
      {notice && <p className="mt-3 rounded-lg border border-rail-green/30 bg-rail-green/5 px-3 py-2 text-xs font-semibold text-rail-green">{notice}</p>}

      <div className="mt-4 flex flex-wrap items-center gap-2">
        <span className={`chip ${settings?.bookingsOpen ? "border-rail-green/30 bg-rail-green/10 text-rail-green" : "border-rail-red/30 bg-rail-red/10 text-rail-red"}`}>
          {settings ? (settings.bookingsOpen ? "BOOKINGS OPEN" : "BOOKINGS CLOSED") : "LOADING"}
        </span>
        <button type="button" onClick={() => void save(true)} disabled={Boolean(busy) || settings?.bookingsOpen} className="btn-gold py-2! text-xs">
          {busy === "open" ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Power className="h-3.5 w-3.5" />} Open bookings
        </button>
        <button type="button" onClick={() => void save(false)} disabled={Boolean(busy) || settings?.bookingsOpen === false} className="btn-danger py-2! text-xs">
          {busy === "close" ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Power className="h-3.5 w-3.5" />} Close bookings
        </button>
      </div>

      <div className="mt-3">
        <label className="field-label" htmlFor="closed-message">Message shown when closed</label>
        <input id="closed-message" className="field" value={message} onChange={(e) => setMessage(e.target.value)} maxLength={300} />
      </div>

      <div className="mt-5 border-t border-navy-900/10 pt-4">
        <p className="eyebrow text-rail-red"><ShieldAlert className="h-3.5 w-3.5" /> Data cleanup</p>
        <p className="mt-1 text-xs text-ink-soft">Remove the generated demo passengers so only real bookings remain.</p>
        <div className="mt-3 flex flex-wrap gap-2">
          <button type="button" onClick={() => void cleanup("purge-seeds")} disabled={Boolean(busy)} className="btn-ghost py-2! text-xs">
            {busy === "purge-seeds" ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Trash2 className="h-3.5 w-3.5" />} Purge demo bookings
          </button>
          <button type="button" onClick={() => void cleanup("reset-all")} disabled={Boolean(busy)} className="btn-danger py-2! text-xs">
            {busy === "reset-all" ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <ShieldAlert className="h-3.5 w-3.5" />} Reset all bookings
          </button>
        </div>
      </div>
    </div>
  );
}
