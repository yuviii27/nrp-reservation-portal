"use client";

import { useCallback, useEffect, useState } from "react";
import { Armchair, BedDouble, CircleDot, DoorOpen, Loader2, RefreshCw, TriangleAlert, Users } from "lucide-react";
import type { ClassCode } from "@/lib/types";
import type { SeatChoice } from "@/lib/bookingService";
import { classTone } from "@/lib/ui";

interface SeatData {
  no: number;
  type: string;
  bay: number;
  side: boolean;
  status: "booked" | "rac" | "available";
  occupant: { name: string; roblox: string; pnr: string } | null;
}

interface CoachData {
  code: string;
  position: number;
  label: string;
  seats: SeatData[];
}

interface MapResponse {
  trainNo: string;
  trainName: string;
  date: string;
  classCode: ClassCode;
  layout: { kind: "berth" | "seat"; capacity: number; note: string; bays: { index: number; label: string }[] };
  availability: { capacity: number; booked: number; rac: number; wl: number; available: number; label: string };
  coaches: CoachData[];
}

interface Props {
  trainNo: string;
  classCode: ClassCode;
  date: string;
  mode?: "select" | "view";
  maxSelect?: number;
  selected?: SeatChoice[];
  onChange?: (seats: SeatChoice[]) => void;
}

const SUFFIX = (n: number) => (n === 1 ? "st" : n === 2 ? "nd" : n === 3 ? "rd" : "th");

export default function SeatMap({ trainNo, classCode, date, mode = "select", maxSelect = 6, selected = [], onChange }: Props) {
  const [data, setData] = useState<MapResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [activeCoach, setActiveCoach] = useState("");
  const [detail, setDetail] = useState<{ coach: string; seat: SeatData } | null>(null);
  const [notice, setNotice] = useState("");

  const load = useCallback(() => {
    setLoading(true);
    setError("");
    const q = new URLSearchParams({ trainNo, class: classCode, date });
    fetch(`/api/seatmap?${q}`)
      .then(async (r) => {
        const json = await r.json();
        if (!r.ok) throw new Error(json.error ?? "Unable to load seat map");
        return json as MapResponse;
      })
      .then((json) => {
        setData(json);
        setActiveCoach((prev) => (json.coaches.some((c) => c.code === prev) ? prev : json.coaches[0]?.code ?? ""));
      })
      .catch((e: Error) => setError(e.message))
      .finally(() => setLoading(false));
  }, [trainNo, classCode, date]);

  useEffect(() => {
    void load();
  }, [load]);

  if (loading) {
    return (
      <div className="flex h-64 flex-col items-center justify-center gap-3 text-ink-soft">
        <Loader2 className="h-6 w-6 animate-spin text-gold-600" />
        <p className="text-xs font-semibold uppercase tracking-widest">Loading coach blueprint…</p>
      </div>
    );
  }

  if (error || !data) {
    return (
      <div className="flex h-56 flex-col items-center justify-center gap-3 rounded-xl border border-rail-red/20 bg-rail-red/5 p-6 text-center">
        <TriangleAlert className="h-6 w-6 text-rail-red" />
        <p className="text-sm font-medium text-rail-red">{error || "Seat map unavailable."}</p>
        <button type="button" onClick={load} className="btn-ghost py-1.5! text-xs">
          <RefreshCw className="h-3.5 w-3.5" /> Retry
        </button>
      </div>
    );
  }

  const coach = data.coaches.find((c) => c.code === activeCoach) ?? data.coaches[0];
  const isBerth = data.layout.kind === "berth";
  const bays = data.layout.bays.map((b) => ({
    ...b,
    seats: coach.seats.filter((s) => s.bay === b.index),
  }));
  const tone = classTone(classCode);

  function seatKey(c: string, no: number) {
    return `${c}|${no}`;
  }
  const selectedKeys = new Set(selected.map((s) => seatKey(s.coach, s.seat)));

  function toggleSeat(c: string, seat: SeatData) {
    if (mode === "view" || seat.status !== "available") {
      setDetail({ coach: c, seat });
      return;
    }
    const key = seatKey(c, seat.no);
    const exists = selected.some((s) => seatKey(s.coach, s.seat) === key);
    if (exists) {
      onChange?.(selected.filter((s) => seatKey(s.coach, s.seat) !== key));
      setNotice("");
      return;
    }
    if (selected.length >= maxSelect) {
      setNotice(`You can select up to ${maxSelect} berths.`);
      return;
    }
    setNotice("");
    onChange?.([...selected, { coach: c, seat: seat.no }]);
  }

  return (
    <div>
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-navy-900/10 bg-white px-3.5 py-3">
        <div className="flex items-center gap-2.5">
          <span className={`flex h-9 w-9 items-center justify-center rounded-lg ${tone.bg} ${tone.text}`}>
            {isBerth ? <BedDouble className="h-4 w-4" /> : <Armchair className="h-4 w-4" />}
          </span>
          <div>
            <p className="text-sm font-bold text-navy-900">
              {data.classCode} · {data.layout.capacity} {isBerth ? "berths" : "seats"} per coach
            </p>
            <p className="text-[11px] text-ink-soft">{data.layout.note}</p>
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-2 text-[11px]">
          <span className="chip border-rail-green/30 bg-rail-green/10 text-rail-green">
            <CircleDot className="h-3 w-3" /> {data.availability.available} available
          </span>
          <span className="chip border-rail-amber/30 bg-rail-amber/10 text-gold-700">RAC {data.availability.rac}</span>
          <span className="chip border-rail-red/30 bg-rail-red/10 text-rail-red">WL {data.availability.wl}</span>
        </div>
      </div>

      <div className="mt-3 flex flex-wrap gap-1.5">
        {data.coaches.map((c) => (
          <button
            key={c.code}
            type="button"
            onClick={() => { setActiveCoach(c.code); setDetail(null); }}
            className={`rounded-lg border px-3 py-1.5 text-xs font-bold transition ${
              c.code === coach.code
                ? "border-navy-900 bg-navy-900 text-gold-300"
                : "border-navy-900/15 bg-white text-navy-800 hover:border-gold-500"
            }`}
          >
            {c.code}
            <span className="ml-1.5 text-[9px] font-medium opacity-70">{c.position}{SUFFIX(c.position)} from loco</span>
          </button>
        ))}
      </div>

      <div className="mt-3 rounded-xl border border-navy-900/10 bg-white p-3">
        <div className="mb-2 flex items-center justify-between gap-2 text-[10px] font-semibold uppercase tracking-[0.14em] text-ink-soft">
          <span className="inline-flex items-center gap-1"><DoorOpen className="h-3.5 w-3.5 text-gold-600" /> Vestibule · Washroom</span>
          <span className="inline-flex items-center gap-1">Coach {coach.code} · {coach.position}{SUFFIX(coach.position)} from locomotive</span>
        </div>

        <div className={`grid gap-2 ${isBerth ? "sm:grid-cols-2 xl:grid-cols-3" : "sm:grid-cols-2 xl:grid-cols-3"}`}>
          {bays.map((bay) => {
            const main = bay.seats.filter((s) => !s.side);
            const side = bay.seats.filter((s) => s.side);
            const cols = main.length > 4 ? "grid-cols-3" : "grid-cols-2";
            return (
              <div key={bay.index} className="rounded-lg border border-navy-900/10 bg-cream/40 p-2">
                <p className="mb-1.5 text-[9px] font-bold uppercase tracking-[0.16em] text-ink-soft">{bay.label}</p>
                <div className="flex gap-2">
                  <div className={`grid flex-1 ${cols} gap-1.5`}>
                    {main.map((s) => (
                      <SeatButton
                        key={s.no}
                        seat={s}
                        coach={coach.code}
                        selected={selectedKeys.has(seatKey(coach.code, s.no))}
                        onClick={() => toggleSeat(coach.code, s)}
                        disabled={mode === "view"}
                      />
                    ))}
                  </div>
                  {side.length > 0 && (
                    <div className="flex flex-col gap-1.5 border-l border-dashed border-navy-900/15 pl-2">
                      {side.map((s) => (
                        <SeatButton
                          key={s.no}
                          seat={s}
                          coach={coach.code}
                          selected={selectedKeys.has(seatKey(coach.code, s.no))}
                          onClick={() => toggleSeat(coach.code, s)}
                          disabled={mode === "view"}
                        />
                      ))}
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>

        <div className="mt-2 flex items-center justify-between text-[9px] font-semibold uppercase tracking-[0.14em] text-ink-soft">
          <span>← Door / Engine end</span>
          <span>Tail end / Door →</span>
        </div>
      </div>

      <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-2 text-[11px] font-medium text-ink-soft">
        <Legend color="bg-rail-green/15 border-rail-green/50" label="Available" />
        <Legend color="bg-rail-red/15 border-rail-red/50" label="Booked" />
        <Legend color="bg-rail-amber/15 border-rail-amber/50" label="RAC held" />
        <Legend color="bg-navy-900 border-navy-900" label="Selected" />
        <span className="inline-flex items-center gap-1"><Users className="h-3.5 w-3.5" /> Click any berth for details</span>
      </div>

      {notice && <p className="mt-2 rounded-lg bg-gold-100 px-3 py-2 text-xs font-semibold text-gold-700">{notice}</p>}

      {detail && (
        <div className="mt-3 rounded-xl border border-navy-900/15 bg-white p-3.5 text-xs">
          <div className="flex items-center justify-between">
            <p className="font-display text-sm font-bold text-navy-900">
              {detail.coach} · Berth {detail.seat.no} <span className="text-ink-soft">({detail.seat.type})</span>
            </p>
            <button type="button" onClick={() => setDetail(null)} className="text-[11px] font-semibold text-ink-soft hover:text-navy-900">Dismiss</button>
          </div>
          {detail.seat.occupant ? (
            <p className="mt-1.5 text-ink-soft">
              Occupied by <span className="font-semibold text-navy-900">@{detail.seat.occupant.roblox}</span> ({detail.seat.occupant.name}) · PNR{" "}
              <span className="mono">{detail.seat.occupant.pnr.slice(0, 3)}-{detail.seat.occupant.pnr.slice(3)}</span>
            </p>
          ) : (
            <p className="mt-1.5 text-rail-green">
              {detail.seat.status === "rac" ? "Held against the RAC queue — released only after chart preparation." : "Available for selection."}
            </p>
          )}
        </div>
      )}

      {mode === "select" && selected.length > 0 && (
        <div className="mt-3 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-gold-500/40 bg-gold-100 px-3.5 py-2.5">
          <p className="text-xs font-semibold text-gold-700">
            Selected {selected.length} berth{selected.length > 1 ? "s" : ""}:{" "}
            <span className="mono">{selected.map((s) => `${s.coach}-${s.seat}`).join(", ")}</span>
          </p>
          <button type="button" onClick={() => onChange?.([])} className="text-[11px] font-bold uppercase tracking-wider text-gold-700 underline-offset-2 hover:underline">
            Clear all
          </button>
        </div>
      )}
    </div>
  );
}

function SeatButton({ seat, coach, selected, onClick, disabled }: { seat: SeatData; coach: string; selected: boolean; onClick: () => void; disabled: boolean }) {
  const base = "seat h-10 w-full min-w-0 flex-col gap-0 text-[10px]! leading-none";
  let cls = "border-rail-green/50 bg-rail-green/10 text-rail-green hover:bg-rail-green hover:text-white";
  if (seat.status === "booked") cls = "border-rail-red/50 bg-rail-red/15 text-rail-red hover:bg-rail-red/20";
  if (seat.status === "rac") cls = "border-rail-amber/60 bg-rail-amber/15 text-gold-700 hover:bg-rail-amber/25";
  if (selected) cls = "border-navy-900 bg-navy-900 text-gold-300 ring-2 ring-gold-400";
  const title = `${coach} · ${seat.no} · ${seat.type}${seat.occupant ? ` · @${seat.occupant.roblox}` : seat.status === "rac" ? " · RAC held" : " · Available"}`;
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled && !seat.occupant}
      title={title}
      aria-label={title}
      aria-pressed={selected}
      className={`${base} ${cls}`}
    >
      <span className="font-extrabold">{seat.no}</span>
      <span className="text-[7px] font-semibold uppercase opacity-70">{seat.type}</span>
    </button>
  );
}

function Legend({ color, label }: { color: string; label: string }) {
  return (
    <span className="inline-flex items-center gap-1.5">
      <span className={`h-3.5 w-3.5 rounded border ${color}`} />
      {label}
    </span>
  );
}
