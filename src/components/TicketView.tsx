"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { QRCodeSVG } from "qrcode.react";
import {
  ArrowRight,
  CheckCircle2,
  Download,
  Loader2,
  Printer,
  ScanLine,
  ShieldCheck,
  Ticket,
  TrainFront,
  TriangleAlert,
} from "lucide-react";
import { CLASSES, STATION_MAP } from "@/config/norsConfig";
import type { Booking, CoachSpec } from "@/lib/types";
import { coachPositionText, pnrDisplay, seatAbbr, seatsForClass, SEAT_LABELS } from "@/lib/rail";
import { fmtDateShort } from "@/lib/ui";

interface Props {
  booking: Booking;
  train: { number: string; name: string; loco: string; composition: CoachSpec[] } | null;
  baseUrl: string;
  autoDownload: boolean;
  isNew: boolean;
}

const statusColor = (status: string) => {
  if (status === "CNF") return "#16a34a";
  if (status.startsWith("RAC")) return "#b45309";
  if (status.includes("WL")) return "#dc2626";
  return "#64748b";
};

export default function TicketView({ booking, train, baseUrl, autoDownload, isNew }: Props) {
  const sheetRef = useRef<HTMLDivElement>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [done, setDone] = useState(false);
  const qrUrl = `${baseUrl}/ticket/${booking.pnr}?pnr=${booking.pnr}`;
  const cancelled = booking.status === "cancelled";

  const download = useCallback(async () => {
    if (!sheetRef.current) return;
    setBusy(true);
    setError("");
    try {
      const [{ default: html2canvas }, { jsPDF }] = await Promise.all([import("html2canvas-pro"), import("jspdf")]);
      const node = sheetRef.current;
      const prev = { width: node.style.width, maxWidth: node.style.maxWidth };
      node.style.width = "780px";
      node.style.maxWidth = "780px";
      let canvas;
      try {
        canvas = await html2canvas(node, {
          scale: 2,
          backgroundColor: "#ffffff",
          useCORS: true,
          logging: false,
          windowWidth: 1200,
        });
      } finally {
        node.style.width = prev.width;
        node.style.maxWidth = prev.maxWidth;
      }
      const pdf = new jsPDF({ orientation: "portrait", unit: "mm", format: "a4" });
      const margin = 8;
      const maxW = 210 - margin * 2;
      const maxH = 297 - margin * 2;
      const ratio = Math.min(maxW / canvas.width, maxH / canvas.height);
      const w = canvas.width * ratio;
      const h = canvas.height * ratio;
      pdf.addImage(canvas.toDataURL("image/jpeg", 0.95), "JPEG", (210 - w) / 2, margin, w, h);
      pdf.setFontSize(7);
      pdf.setTextColor(120);
      pdf.text("NRP virtual ERS · not a real railway ticket · all fares Rs.0.00", 105, 293, { align: "center" });
      pdf.save(`NRP-ERS-${booking.pnr}.pdf`);
      setDone(true);
    } catch (e) {
      setError(`PDF export failed: ${(e as Error).message}`);
    } finally {
      setBusy(false);
    }
  }, [booking.pnr]);

  useEffect(() => {
    if (!autoDownload) return;
    const t = setTimeout(() => {
      void download();
    }, 900);
    return () => clearTimeout(t);
  }, [autoDownload, download]);

  return (
    <div className="pb-20 sm:pb-0">
      {isNew && !cancelled && (
        <div className="mb-5 flex flex-col items-start justify-between gap-3 rounded-2xl border border-[#16a34a]/30 bg-[#16a34a]/5 px-5 py-4 sm:flex-row sm:items-center">
          <div className="flex items-start gap-3">
            <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-[#16a34a]" />
            <div>
              <p className="font-display text-sm font-extrabold text-[#0b1d3a]">Reservation confirmed · PNR {pnrDisplay(booking.pnr)}</p>
              <p className="mt-0.5 text-xs text-[#475569]">
                Your berth is locked and the seat map has been updated. Save the PNR — the QR below opens this ticket on any phone.
              </p>
            </div>
          </div>
          <span className="chip border-[#16a34a]/30 bg-white text-[#16a34a]">
            <ShieldCheck className="h-3 w-3" /> 100% virtual · ₹0.00
          </span>
        </div>
      )}

      {booking.approvalStatus === "pending" && (
        <div className="mb-5 flex items-start gap-3 rounded-2xl border border-[#d97706]/30 bg-[#d97706]/5 px-5 py-4">
          <ShieldCheck className="mt-0.5 h-5 w-5 shrink-0 text-[#b45309]" />
          <div>
            <p className="font-display text-sm font-extrabold text-[#0b1d3a]">Duty pass pending clerk approval</p>
            <p className="mt-0.5 text-xs text-[#475569]">
              This NORS Staff Duty Pass is reserved and waiting for a booking clerk to verify the pass ID and confirm the berth allocation.
            </p>
          </div>
        </div>
      )}

      {cancelled && (
        <div className="mb-5 flex items-start gap-3 rounded-2xl border border-[#dc2626]/30 bg-[#dc2626]/5 px-5 py-4">
          <TriangleAlert className="mt-0.5 h-5 w-5 shrink-0 text-[#dc2626]" />
          <div>
            <p className="font-display text-sm font-extrabold text-[#0b1d3a]">This ticket is cancelled</p>
            <p className="mt-0.5 text-xs text-[#475569]">
              Cancelled on {booking.cancelledAt ? new Date(booking.cancelledAt).toLocaleString("en-IN", { timeZone: "Asia/Kolkata" }) : "—"} IST.
              The berth has been released back to the live seat map.
            </p>
          </div>
        </div>
      )}

      {error && (
        <div className="mb-4 rounded-xl border border-[#dc2626]/30 bg-[#dc2626]/5 px-4 py-3 text-xs font-semibold text-[#dc2626]">{error}</div>
      )}

      <div className="mb-4 flex flex-col gap-2 print:hidden sm:flex-row sm:flex-wrap sm:items-center sm:justify-between">
        <div className="grid grid-cols-2 gap-2 sm:flex sm:flex-wrap sm:items-center">
          <button type="button" onClick={download} disabled={busy} className="btn-gold col-span-2 justify-center sm:col-span-1">
            {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <Download className="h-4 w-4" />}
            {busy ? "Rendering PDF…" : "Download PDF Ticket (ERS)"}
          </button>
          <button type="button" onClick={() => window.print()} className="btn-ghost justify-center">
            <Printer className="h-4 w-4" /> Print
          </button>
          <Link href={`/ticket/${booking.pnr}?download=1`} className="btn-ghost justify-center">
            <ScanLine className="h-4 w-4" /> Mobile PDF view
          </Link>
        </div>
        <span className="text-[10px] font-semibold uppercase tracking-[0.16em] text-[#475569]">
          {done ? "PDF saved ✓" : "A4 · print-ready · no payment"}
        </span>
      </div>

      <div className="overflow-x-auto rounded-2xl border border-[#0b1d3a]/10 bg-white shadow-card scroll-thin">
        <div ref={sheetRef} className="w-full bg-white p-5 text-[#0f172a] sm:p-8">
          <div className="flex flex-wrap items-start justify-between gap-4 rounded-xl bg-[#0b1d3a] px-5 py-4 text-white">
            <div className="flex items-start gap-3">
              <div className="flex h-11 w-11 items-center justify-center rounded-lg border border-[#f59e0b] bg-[#102a52]">
                <TrainFront className="h-6 w-6 text-[#fbbf24]" />
              </div>
              <div>
                <p className="font-display text-[15px] font-extrabold leading-none">
                  NORS <span className="text-[#fbbf24]">//</span> NRP
                </p>
                <p className="mt-1 text-[9px] font-semibold uppercase tracking-[0.2em] text-white/60">
                  Northern Railways of Punjab
                </p>
                <p className="mt-2 font-display text-[13px] font-bold">Electronic Reservation Slip</p>
                <p className="text-[9px] text-white/55">Virtual Roblox ticket · not a real railway ticket</p>
              </div>
            </div>
            <div className="text-left sm:text-right">
              <p className="text-[8px] font-semibold uppercase tracking-[0.2em] text-[#fbbf24]">PNR Number</p>
              <p className="mono mt-0.5 text-2xl font-extrabold tracking-wider">{pnrDisplay(booking.pnr)}</p>
              <p className="mono mt-1 text-[9px] text-white/55">TXN {booking.txnId}</p>
              <p className="mono text-[9px] text-white/55">
                Booked {new Date(booking.createdAt).toLocaleString("en-IN", { timeZone: "Asia/Kolkata", dateStyle: "medium", timeStyle: "short" })} IST
              </p>
            </div>
          </div>

          <div className="mt-4 grid grid-cols-1 gap-3 rounded-xl border border-[#e2e8f0] bg-[#f8fafc] px-4 py-4 sm:grid-cols-[1fr_auto_1fr_auto_1fr] sm:items-center sm:gap-2">
            <div>
              <p className="text-[8px] font-bold uppercase tracking-[0.16em] text-[#64748b]">Booked from</p>
              <p className="mt-1 font-display text-sm font-extrabold text-[#0b1d3a]">{STATION_MAP[booking.from]?.name ?? booking.from}</p>
              <p className="mono text-[10px] text-[#475569]">{booking.from} · dep {booking.boardingDep}</p>
            </div>
            <ArrowRight className="hidden h-4 w-4 text-[#d97706] sm:block" />
            <div className="rounded-lg border border-[#d97706] bg-[#fdf3d9] px-3 py-2">
              <p className="text-[8px] font-bold uppercase tracking-[0.16em] text-[#b45309]">➡️ Boarding at</p>
              <p className="mt-1 font-display text-sm font-extrabold text-[#0b1d3a]">{STATION_MAP[booking.boarding]?.name ?? booking.boarding}</p>
              <p className="mono text-[10px] text-[#b45309]">{booking.boarding} · {booking.boardingDep} · PF {booking.boardingPlatform}</p>
            </div>
            <ArrowRight className="hidden h-4 w-4 text-[#d97706] sm:block" />
            <div className="text-left sm:text-right">
              <p className="text-[8px] font-bold uppercase tracking-[0.16em] text-[#64748b]">To</p>
              <p className="mt-1 font-display text-sm font-extrabold text-[#0b1d3a]">{STATION_MAP[booking.to]?.name ?? booking.to}</p>
              <p className="mono text-[10px] text-[#475569]">{booking.to} · {booking.date}</p>
            </div>
          </div>

          <div className="mt-3 grid grid-cols-2 gap-3 rounded-xl border border-[#e2e8f0] px-4 py-3 text-[10px] sm:grid-cols-5 sm:gap-2">
            <div>
              <p className="text-[8px] font-bold uppercase tracking-wider text-[#64748b]">Train</p>
              <p className="mt-0.5 font-bold text-[#0b1d3a]">{booking.trainNo}</p>
              <p className="text-[9px] text-[#475569]">{booking.trainName}</p>
            </div>
            <div>
              <p className="text-[8px] font-bold uppercase tracking-wider text-[#64748b]">Class</p>
              <p className="mt-0.5 font-bold text-[#0b1d3a]">{booking.classCode}</p>
              <p className="text-[9px] text-[#475569]">{CLASSES[booking.classCode].label}</p>
            </div>
            <div>
              <p className="text-[8px] font-bold uppercase tracking-wider text-[#64748b]">Quota</p>
              <p className="mt-0.5 font-bold text-[#0b1d3a]">{booking.quota}</p>
              <p className="text-[9px] text-[#475569]">{train?.loco ?? "WAP-7"}</p>
            </div>
            <div>
              <p className="text-[8px] font-bold uppercase tracking-wider text-[#64748b]">Travel date</p>
              <p className="mt-0.5 font-bold text-[#0b1d3a]">{fmtDateShort(booking.date)}</p>
              <p className="text-[9px] text-[#475569]">{new Date(`${booking.date}T00:00:00Z`).toLocaleDateString("en-IN", { weekday: "long", timeZone: "UTC" })}</p>
            </div>
            <div>
              <p className="text-[8px] font-bold uppercase tracking-wider text-[#64748b]">Status</p>
              <p className="mt-0.5 font-bold" style={{ color: cancelled ? "#dc2626" : "#16a34a" }}>
                {cancelled ? "CANCELLED" : booking.passengers.every((p) => p.currentStatus === "CNF") ? "CONFIRMED" : booking.passengers.some((p) => p.currentStatus.startsWith("RAC")) ? "RAC" : "WAITLISTED"}
              </p>
              <p className="text-[9px] text-[#475569]">{booking.passengers.length} passenger(s)</p>
            </div>
          </div>

          <div className="mt-4 overflow-x-auto rounded-xl border border-[#e2e8f0] scroll-thin">
            <table className="w-full min-w-[620px] border-collapse text-left">
              <thead>
                <tr className="bg-[#0b1d3a] text-white">
                  {["#", "Roblox username", "Name", "Age/Gender", "Booking status", "Current status", "Coach / Berth", "Meal", "TTE"].map((h) => (
                    <th key={h} className="px-2.5 py-2 text-[8px] font-bold uppercase tracking-wider">{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {booking.passengers.map((p, i) => {
                  const seatType = p.seat !== null ? seatsForClass(booking.classCode).find((s) => s.no === p.seat)?.type : undefined;
                  const bookingStatus = p.status === "CNF" && p.coach && p.seat !== null
                    ? `CNF / ${p.coach} / ${p.seat} / ${seatType ? seatAbbr(seatType) : ""}`
                    : p.status;
                  const currentStatus = p.currentStatus === "CNF" && p.coach && p.seat !== null
                    ? `CNF / ${p.coach} / ${p.seat} / ${seatType ? seatAbbr(seatType) : ""}`
                    : p.currentStatus;
                  return (
                    <tr key={i} className="border-t border-[#e2e8f0] align-top odd:bg-white even:bg-[#f8fafc]">
                      <td className="px-2.5 py-2 text-[10px] font-bold text-[#475569]">{i + 1}</td>
                      <td className="px-2.5 py-2 text-[10px] font-bold text-[#0b1d3a]">@{p.roblox}</td>
                      <td className="px-2.5 py-2 text-[10px] text-[#0f172a]">{p.name}</td>
                      <td className="px-2.5 py-2 text-[10px] text-[#475569]">{p.age} / {p.gender}</td>
                      <td className="px-2.5 py-2 text-[10px] font-semibold text-[#0b1d3a]">{bookingStatus}</td>
                      <td className="px-2.5 py-2 text-[10px] font-bold" style={{ color: statusColor(p.currentStatus) }}>{currentStatus}</td>
                      <td className="px-2.5 py-2 text-[10px] text-[#475569]">
                        {p.coach && p.seat !== null ? (
                          <>
                            <p className="font-bold text-[#0b1d3a]">{p.coach} / {p.seat}</p>
                            <p className="text-[8px]">{coachPositionText(train, p.coach)}</p>
                            <p className="text-[8px]">{seatType ? SEAT_LABELS[seatType] : ""}</p>
                          </>
                        ) : (
                          <span className="text-[9px]">Awaiting allotment</span>
                        )}
                      </td>
                      <td className="px-2.5 py-2 text-[10px] text-[#475569]">{p.meal}</td>
                      <td className="px-2.5 py-2 text-[10px]">
                        {p.tte === "checked" ? <span className="font-bold text-[#16a34a]">Checked</span> : p.tte === "ntu" ? <span className="font-bold text-[#dc2626]">NTU</span> : <span className="text-[#94a3b8]">Pending</span>}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-[1.4fr_1fr]">
            <div className="rounded-xl border border-[#e2e8f0] px-4 py-3">
              <p className="text-[8px] font-bold uppercase tracking-[0.16em] text-[#64748b]">Fare details (virtual)</p>
              <ul className="mt-2 space-y-1 text-[10px]">
                {[
                  ["Base fare", "₹0.00"],
                  ["Superfast charge", "₹0.00"],
                  ["Reservation fee", "₹0.00"],
                  ["GST (5%)", "₹0.00"],
                  ["Convenience fee", "₹0.00"],
                ].map(([k, v]) => (
                  <li key={k} className="flex items-center justify-between text-[#475569]">
                    <span>{k}</span>
                    <span className="mono">{v}</span>
                  </li>
                ))}
                <li className="flex items-center justify-between border-t border-dashed border-[#cbd5e1] pt-1.5 text-[11px] font-extrabold text-[#0b1d3a]">
                  <span>Total payable / paid</span>
                  <span className="mono text-[#16a34a]">₹0.00</span>
                </li>
              </ul>
              <p className="mt-2 text-[8px] leading-relaxed text-[#94a3b8]">
                No payment was collected. This slip is a virtual Roblox roleplay document issued by Northern Studios.
              </p>
            </div>
            <div className="flex flex-col items-center justify-center rounded-xl border border-[#e2e8f0] bg-[#f8fafc] px-4 py-3 text-center">
              <QRCodeSVG value={qrUrl} size={104} bgColor="#ffffff" fgColor="#0b1d3a" level="M" includeMargin />
              <p className="mt-2 text-[8px] font-bold uppercase tracking-[0.14em] text-[#0b1d3a]">Scan for mobile ERS</p>
              <p className="mt-0.5 text-[8px] leading-tight text-[#64748b]">Opens this ticket + one-tap PDF download</p>
              <p className="mono mt-1 text-[7px] text-[#94a3b8]">?pnr={booking.pnr}</p>
            </div>
          </div>

          <div className="mt-4 flex flex-wrap items-center justify-between gap-2 rounded-lg bg-[#f1f5f9] px-3 py-2 text-[8px] text-[#64748b]">
            <span className="inline-flex items-center gap-1"><Ticket className="h-3 w-3" /> PNR {pnrDisplay(booking.pnr)} · {booking.passengers.length} passenger(s) · {booking.classCode} · {booking.quota}</span>
            <span>100% Free & Virtual Booking Portal for Northern Railways of Punjab (Roblox). All Fares ₹0.00. Not affiliated with IRCTC or Indian Railways.</span>
          </div>
        </div>
      </div>

      <div className="fixed inset-x-0 bottom-0 z-40 border-t border-navy-900/10 bg-white/95 px-4 py-3 backdrop-blur sm:hidden print:hidden">
        <button type="button" onClick={download} disabled={busy} className="btn-gold w-full">
          {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <Download className="h-4 w-4" />}
          {busy ? "Rendering PDF…" : "Download PDF Ticket (ERS)"}
        </button>
      </div>
    </div>
  );
}
