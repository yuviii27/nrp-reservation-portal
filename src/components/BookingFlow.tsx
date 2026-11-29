"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import {
  ArrowRight,
  BedDouble,
  CheckCircle2,
  ChevronDown,
  Info,
  Loader2,
  Lock,
  MapPin,
  Plus,
  ShieldCheck,
  Ticket,
  TrainFront,
  Trash2,
  TriangleAlert,
  UserRound,
  UtensilsCrossed,
} from "lucide-react";
import { BERTH_PREFERENCES, CLASSES, MEALS, STATION_MAP } from "@/config/norsConfig";
import type { Booking, ClassCode, CoachSpec, Stop } from "@/lib/types";
import type { SeatChoice } from "@/lib/bookingService";
import { fmtDuration, journeyMinutes } from "@/lib/rail";
import { fmtDateShort } from "@/lib/ui";
import SeatMap from "./SeatMap";
import Modal from "./Modal";

interface PassengerForm {
  name: string;
  roblox: string;
  age: string;
  gender: "M" | "F" | "O";
  berthPreference: string;
  meal: string;
}

interface Props {
  train: { number: string; name: string; loco: string; rake: string; pantry: boolean; composition: CoachSpec[]; stops: Stop[] };
  classCode: ClassCode;
  date: string;
  from: string;
  to: string;
  quota: string;
  initialSeats: SeatChoice[];
  availability: { available: number; label: string; rac: number; wl: number };
  bookingsOpen: boolean;
  closedMessage: string;
}

const emptyPassenger = (pantry: boolean): PassengerForm => ({
  name: "",
  roblox: "",
  age: "",
  gender: "M",
  berthPreference: "No Preference",
  meal: pantry ? "Veg Meal" : "Opt-Out (No Food)",
});

export default function BookingFlow({ train, classCode, date, from, to, quota, initialSeats, availability, bookingsOpen, closedMessage }: Props) {
  const router = useRouter();
  const stops = useMemo(() => train.stops, [train.stops]);
  const slice = useMemo(() => {
    const i = stops.findIndex((s) => s.code === from);
    const j = stops.findIndex((s) => s.code === to);
    return i >= 0 && j > i ? stops.slice(i, j + 1) : stops;
  }, [stops, from, to]);

  const [boarding, setBoarding] = useState(from);
  const [passengers, setPassengers] = useState<PassengerForm[]>([emptyPassenger(train.pantry)]);
  const [selectedSeats, setSelectedSeats] = useState<SeatChoice[]>(initialSeats);
  const [options, setOptions] = useState({ autoUpgrade: false, vikalp: false, lowerOnly: false, sameCoach: false });
  const [staffPassId, setStaffPassId] = useState("");
  const [contact, setContact] = useState("");
  const [mapOpen, setMapOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [confirmed, setConfirmed] = useState<Booking | null>(null);

  const boardingStop = slice.find((s) => s.code === boarding) ?? slice[0];
  const originStop = slice[0];
  const destStop = slice[slice.length - 1];
  const isStaff = quota === "NORS STAFF DUTY PASS";

  function updatePassenger(index: number, patch: Partial<PassengerForm>) {
    setPassengers((prev) => prev.map((p, i) => (i === index ? { ...p, ...patch } : p)));
  }

  function addPassenger() {
    if (passengers.length >= 6) return;
    setPassengers((prev) => [...prev, emptyPassenger(train.pantry)]);
  }

  function removePassenger(index: number) {
    setPassengers((prev) => prev.filter((_, i) => i !== index));
    setSelectedSeats((prev) => prev.filter((_, i) => i !== index));
  }

  function validate(): string {
    for (let i = 0; i < passengers.length; i += 1) {
      const p = passengers[i];
      if (!p.name.trim()) return `Passenger ${i + 1}: display name is required.`;
      if (!/^[A-Za-z0-9_]{3,20}$/.test(p.roblox.replace(/^@/, "").trim())) return `Passenger ${i + 1}: enter a valid Roblox username (3-20 letters, numbers or underscores).`;
      const age = Number(p.age);
      if (!p.age || !Number.isFinite(age) || age < 1 || age > 120) return `Passenger ${i + 1}: age must be between 1 and 120.`;
    }
    if (isStaff && !staffPassId.trim()) return "Enter your NORS Discord role / Staff Pass ID for the Duty Pass quota.";
    return "";
  }

  async function submit() {
    if (!bookingsOpen) {
      setError(closedMessage);
      return;
    }
    const problem = validate();
    if (problem) {
      setError(problem);
      window.scrollTo({ top: 0, behavior: "smooth" });
      return;
    }
    setError("");
    setSubmitting(true);
    try {
      const res = await fetch("/api/bookings", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          trainNo: train.number,
          classCode,
          date,
          from,
          to,
          boarding,
          quota,
          contact,
          passengers: passengers.map((p) => ({
            name: p.name,
            roblox: p.roblox.replace(/^@/, ""),
            age: Number(p.age),
            gender: p.gender,
            berthPreference: p.berthPreference,
            meal: p.meal,
          })),
          options: { ...options, staffPassId: isStaff ? staffPassId : null },
          selectedSeats,
        }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error ?? "Booking failed.");
      setConfirmed(json.booking as Booking);
      router.push(`/ticket/${json.pnr}?new=1`);
    } catch (e) {
      setError((e as Error).message);
      window.scrollTo({ top: 0, behavior: "smooth" });
    } finally {
      setSubmitting(false);
    }
  }

  if (confirmed) {
    return (
      <div className="card flex flex-col items-center gap-3 p-10 text-center">
        <CheckCircle2 className="h-10 w-10 text-rail-green" />
        <p className="font-display text-xl font-extrabold text-navy-900">Reservation confirmed</p>
        <p className="text-sm text-ink-soft">PNR {confirmed.pnr}. Redirecting to your ERS…</p>
      </div>
    );
  }

  return (
    <div className="grid gap-6 lg:grid-cols-[1.55fr_1fr] lg:items-start">
      <div className="space-y-5">
        {error && (
          <div className="flex items-start gap-2 rounded-xl border border-rail-red/25 bg-rail-red/5 px-4 py-3 text-sm font-medium text-rail-red">
            <TriangleAlert className="mt-0.5 h-4 w-4 shrink-0" /> {error}
          </div>
        )}

        <section className="card p-5">
          <div className="flex items-center justify-between gap-3">
            <div>
              <p className="eyebrow text-gold-700"><MapPin className="h-3.5 w-3.5" /> Step 1 · Boarding point</p>
              <h2 className="mt-1 font-display text-lg font-extrabold text-navy-900">Change boarding station</h2>
            </div>
            <span className="chip border-rail-green/25 bg-rail-green/10 text-rail-green">
              <ShieldCheck className="h-3 w-3" /> Allowed
            </span>
          </div>

          <div className="mt-4 rounded-xl border border-navy-900/10 bg-cream/50 p-3.5">
            <div className="grid gap-3 sm:grid-cols-3">
              <div>
                <p className="text-[10px] font-semibold uppercase tracking-wider text-ink-soft">Booked from</p>
                <p className="mt-0.5 text-sm font-bold text-navy-900">{STATION_MAP[originStop.code]?.name}</p>
                <p className="text-[11px] text-ink-soft">{originStop.code} · {originStop.dep} · PF {originStop.platform}</p>
              </div>
              <div className="rounded-lg border border-gold-500/40 bg-gold-100/70 px-2.5 py-1.5">
                <p className="text-[10px] font-semibold uppercase tracking-wider text-gold-700">Boarding at</p>
                <p className="mt-0.5 text-sm font-bold text-navy-900">{STATION_MAP[boardingStop.code]?.name}</p>
                <p className="text-[11px] text-gold-700">{boardingStop.code} · {boardingStop.dep} · PF {boardingStop.platform}</p>
              </div>
              <div>
                <p className="text-[10px] font-semibold uppercase tracking-wider text-ink-soft">To</p>
                <p className="mt-0.5 text-sm font-bold text-navy-900">{STATION_MAP[destStop.code]?.name}</p>
                <p className="text-[11px] text-ink-soft">{destStop.code} · {destStop.arr} · PF {destStop.platform}</p>
              </div>
            </div>
          </div>

          <div className="mt-3">
            <label className="field-label" htmlFor="boarding">Boarding station (any halt up to your destination)</label>
            <div className="relative">
              <select id="boarding" className="field appearance-none pr-9" value={boarding} onChange={(e) => setBoarding(e.target.value)}>
                {slice.slice(0, -1).map((s) => (
                  <option key={s.code} value={s.code}>
                    {STATION_MAP[s.code]?.name} ({s.code}) · dep {s.dep} · PF {s.platform}
                  </option>
                ))}
              </select>
              <ChevronDown className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-soft" />
            </div>
            {boarding !== from && (
              <p className="mt-2 flex items-start gap-1.5 rounded-lg bg-gold-100 px-3 py-2 text-[11px] font-medium text-gold-700">
                <Info className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                You will board at {STATION_MAP[boarding]?.name}. Your ticket remains valid from {originStop.code}; the ERS will highlight {boarding}.
              </p>
            )}
          </div>
        </section>

        <section className="card p-5">
          <div className="flex items-center justify-between gap-3">
            <div>
              <p className="eyebrow text-gold-700"><UserRound className="h-3.5 w-3.5" /> Step 2 · Passengers</p>
              <h2 className="mt-1 font-display text-lg font-extrabold text-navy-900">
                {passengers.length} passenger{passengers.length > 1 ? "s" : ""} · max 6 per PNR
              </h2>
            </div>
            <button type="button" onClick={() => setMapOpen(true)} className="btn-ghost py-2! text-xs">
              <BedDouble className="h-3.5 w-3.5" /> Choose berths
            </button>
          </div>

          {selectedSeats.length > 0 && (
            <div className="mt-3 flex flex-wrap items-center gap-1.5 rounded-lg border border-gold-500/40 bg-gold-100 px-3 py-2">
              <Lock className="h-3.5 w-3.5 text-gold-700" />
              <span className="text-[11px] font-semibold text-gold-700">Locked berths:</span>
              {selectedSeats.map((s) => (
                <span key={`${s.coach}-${s.seat}`} className="mono rounded bg-white px-1.5 py-0.5 text-[10px] font-bold text-navy-900">
                  {s.coach}-{s.seat}
                </span>
              ))}
              <button type="button" onClick={() => setSelectedSeats([])} className="ml-auto text-[10px] font-bold uppercase tracking-wider text-gold-700 hover:underline">
                Clear
              </button>
            </div>
          )}

          <div className="mt-4 space-y-3">
            {passengers.map((p, i) => (
              <div key={i} className="rounded-xl border border-navy-900/10 bg-cream/40 p-3.5">
                <div className="mb-2.5 flex items-center justify-between">
                  <p className="text-[11px] font-bold uppercase tracking-[0.16em] text-ink-soft">Passenger {i + 1}</p>
                  <div className="flex items-center gap-2">
                    {selectedSeats[i] && (
                      <span className="mono rounded bg-navy-900 px-1.5 py-0.5 text-[10px] font-bold text-gold-300">
                        {selectedSeats[i].coach}-{selectedSeats[i].seat}
                      </span>
                    )}
                    {passengers.length > 1 && (
                      <button type="button" onClick={() => removePassenger(i)} aria-label={`Remove passenger ${i + 1}`} className="rounded p-1 text-rail-red hover:bg-rail-red/10">
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    )}
                  </div>
                </div>
                <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-6">
                  <div className="lg:col-span-2">
                    <label className="field-label" htmlFor={`name-${i}`}>Display name</label>
                    <input id={`name-${i}`} className="field" placeholder="e.g. Gurpreet Singh" value={p.name} onChange={(e) => updatePassenger(i, { name: e.target.value })} />
                  </div>
                  <div>
                    <label className="field-label" htmlFor={`rbx-${i}`}>Roblox username</label>
                    <div className="relative">
                      <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-sm text-ink-soft">@</span>
                      <input id={`rbx-${i}`} className="field pl-7" placeholder="username" value={p.roblox} onChange={(e) => updatePassenger(i, { roblox: e.target.value })} />
                    </div>
                  </div>
                  <div>
                    <label className="field-label" htmlFor={`age-${i}`}>Age</label>
                    <input id={`age-${i}`} className="field" type="number" min={1} max={120} placeholder="21" value={p.age} onChange={(e) => updatePassenger(i, { age: e.target.value })} />
                  </div>
                  <div>
                    <label className="field-label" htmlFor={`gender-${i}`}>Gender</label>
                    <select id={`gender-${i}`} className="field" value={p.gender} onChange={(e) => updatePassenger(i, { gender: e.target.value as "M" | "F" | "O" })}>
                      <option value="M">Male</option>
                      <option value="F">Female</option>
                      <option value="O">Other</option>
                    </select>
                  </div>
                  <div className={train.pantry ? "lg:col-span-3" : "sm:col-span-2 lg:col-span-6"}>
                    <label className="field-label" htmlFor={`berth-${i}`}>Berth preference</label>
                    <select id={`berth-${i}`} className="field" value={p.berthPreference} onChange={(e) => updatePassenger(i, { berthPreference: e.target.value })}>
                      {BERTH_PREFERENCES.map((b) => (
                        <option key={b} value={b}>{b}</option>
                      ))}
                    </select>
                  </div>
                  {train.pantry && (
                    <div className="sm:col-span-2 lg:col-span-3">
                      <label className="field-label" htmlFor={`meal-${i}`}>
                        <span className="inline-flex items-center gap-1"><UtensilsCrossed className="h-3 w-3" /> Catering / pantry</span>
                      </label>
                      <select id={`meal-${i}`} className="field" value={p.meal} onChange={(e) => updatePassenger(i, { meal: e.target.value })}>
                        {MEALS.map((m) => (
                          <option key={m} value={m}>{m}</option>
                        ))}
                      </select>
                    </div>
                  )}
                </div>
              </div>
            ))}
          </div>

          <button
            type="button"
            onClick={addPassenger}
            disabled={passengers.length >= 6}
            className="mt-3 inline-flex w-full items-center justify-center gap-2 rounded-xl border border-dashed border-navy-900/25 py-2.5 text-xs font-semibold text-navy-800 transition hover:border-gold-500 hover:bg-gold-100/50 disabled:opacity-40"
          >
            <Plus className="h-3.5 w-3.5" /> Add passenger ({passengers.length}/6)
          </button>
        </section>

        <section className="card p-5">
          <p className="eyebrow text-gold-700"><Ticket className="h-3.5 w-3.5" /> Step 3 · Reservation preferences</p>
          <h2 className="mt-1 font-display text-lg font-extrabold text-navy-900">Upgrades & safeguards</h2>

          <div className="mt-4 grid gap-2 sm:grid-cols-2">
            {[
              { key: "autoUpgrade" as const, title: "Consider for auto-upgradation", text: "3A/3E passengers move to 2A when seats are free." },
              { key: "vikalp" as const, title: "VIKALP scheme", text: "Opt in to alternate train accommodation if waitlisted." },
              { key: "lowerOnly" as const, title: "Lower berth only", text: "Book only if at least one lower berth is allotted." },
              { key: "sameCoach" as const, title: "Same coach", text: "Book only if all berths are in one coach." },
            ].map((o) => (
              <label key={o.key} className="flex cursor-pointer items-start gap-2.5 rounded-xl border border-navy-900/10 bg-cream/40 p-3 transition hover:border-gold-500/50">
                <input
                  type="checkbox"
                  className="mt-0.5 h-4 w-4 accent-gold-600"
                  checked={options[o.key]}
                  onChange={(e) => setOptions((prev) => ({ ...prev, [o.key]: e.target.checked }))}
                />
                <span>
                  <span className="block text-xs font-bold text-navy-900">{o.title}</span>
                  <span className="mt-0.5 block text-[10px] leading-snug text-ink-soft">{o.text}</span>
                </span>
              </label>
            ))}
          </div>

          {isStaff && (
            <div className="mt-4 rounded-xl border border-gold-600/30 bg-gold-100/60 p-3.5">
              <label className="field-label" htmlFor="staff">NORS Discord role / Staff Pass ID</label>
              <input id="staff" className="field" placeholder="e.g. Loco Pilot · ASR · Pass 2207 (or Simar / Raghav / Manik)" value={staffPassId} onChange={(e) => setStaffPassId(e.target.value)} />
              <p className="mt-1.5 text-[10px] text-gold-700">
                Duty Pass quota is verified against NORS leadership and crew roles: Loco Pilot, Guard, TTE, or Leadership (Simar / Raghav / Manik).
              </p>
            </div>
          )}

          <div className="mt-4">
            <label className="field-label" htmlFor="contact">Contact (email or Discord handle)</label>
            <input id="contact" className="field" placeholder="you@nrp.virtual" value={contact} onChange={(e) => setContact(e.target.value)} />
          </div>
        </section>
      </div>

      <aside className="card sticky top-28 overflow-hidden">
        <div className="bg-navy-950 px-5 py-4 text-cream">
          <div className="flex items-center justify-between">
            <span className="rounded-md bg-gold-500 px-2 py-0.5 font-display text-[11px] font-bold text-navy-950">{train.number}</span>
            <span className="text-[10px] font-semibold uppercase tracking-[0.16em] text-cream/50">{CLASSES[classCode].label}</span>
          </div>
          <h3 className="mt-2 font-display text-base font-extrabold leading-tight">{train.name}</h3>
          <p className="mt-1 text-[11px] text-cream/55">
            {originStop.code} → {destStop.code} · {fmtDateShort(date)} · {fmtDuration(journeyMinutes(originStop, destStop))}
          </p>
          <div className="mt-3 flex items-center gap-2 text-[10px] text-cream/60">
            <TrainFront className="h-3.5 w-3.5 text-gold-400" /> {train.loco} · {train.rake}
          </div>
        </div>

        <div className="space-y-3 p-5">
          <div className="flex items-center justify-between text-xs">
            <span className="text-ink-soft">Availability</span>
            <span className={availability.available > 0 ? "font-bold text-rail-green" : "font-bold text-gold-700"}>{availability.label}</span>
          </div>
          <div className="flex items-center justify-between text-xs">
            <span className="text-ink-soft">Boarding</span>
            <span className="font-semibold text-navy-900">{boarding} · PF {boardingStop.platform}</span>
          </div>
          <div className="flex items-center justify-between text-xs">
            <span className="text-ink-soft">Passengers</span>
            <span className="font-semibold text-navy-900">{passengers.length}</span>
          </div>
          <div className="flex items-center justify-between text-xs">
            <span className="text-ink-soft">Quota</span>
            <span className="font-semibold text-navy-900">{quota}</span>
          </div>

          <div className="border-t border-dashed border-navy-900/15 pt-3">
            <p className="mb-2 text-[10px] font-bold uppercase tracking-[0.16em] text-ink-soft">Fare breakdown</p>
            <ul className="space-y-1.5 text-[11px]">
              {[
                ["Base fare", "₹0.00"],
                ["Superfast charge", "₹0.00"],
                ["Reservation fee", "₹0.00"],
                ["GST", "₹0.00"],
                ["Convenience fee", "₹0.00"],
              ].map(([k, v]) => (
                <li key={k} className="flex items-center justify-between text-ink-soft">
                  <span>{k}</span>
                  <span className="mono">{v}</span>
                </li>
              ))}
            </ul>
            <div className="mt-3 flex items-end justify-between border-t border-navy-900/10 pt-3">
              <span className="text-[11px] font-bold uppercase tracking-wider text-navy-900">Total payable</span>
              <span className="font-display text-2xl font-extrabold text-rail-green">₹0.00</span>
            </div>
          </div>

          <button type="button" onClick={submit} disabled={submitting} className="btn-gold w-full">
            {submitting ? <Loader2 className="h-4 w-4 animate-spin" /> : <Lock className="h-4 w-4" />}
            {submitting ? "Reserving…" : "Pay ₹0.00 & Book"}
          </button>
          <p className="text-center text-[10px] leading-relaxed text-ink-soft">
            Virtual reservation only. No payment, no card, no real-world ticket. Instant PNR and scannable ERS.
          </p>
        </div>
      </aside>

      <Modal open={mapOpen} onClose={() => setMapOpen(false)} title={`Choose berths · ${classCode}`} subtitle={`${train.name} · ${fmtDateShort(date)} · select up to ${passengers.length}`} wide>
        <SeatMap
          trainNo={train.number}
          classCode={classCode}
          date={date}
          mode="select"
          maxSelect={passengers.length}
          selected={selectedSeats}
          onChange={(seats) => setSelectedSeats(seats.slice(0, passengers.length))}
        />
        <div className="mt-4 flex items-center justify-between gap-3 rounded-xl bg-navy-900 px-4 py-3">
          <p className="text-xs text-cream/70">
            {selectedSeats.length} of {passengers.length} berths locked
          </p>
          <button type="button" className="btn-gold" onClick={() => setMapOpen(false)}>
            Done <ArrowRight className="h-4 w-4" />
          </button>
        </div>
      </Modal>
    </div>
  );
}
