import type { ClassCode } from "./types";

export function classTone(code: ClassCode | string) {
  switch (code) {
    case "1A":
      return { bg: "bg-[#efe4ff]", text: "text-[#5b21b6]", border: "border-[#d8c4fb]", dot: "bg-[#7c3aed]" };
    case "2A":
      return { bg: "bg-[#e0f2fe]", text: "text-[#075985]", border: "border-[#bae6fd]", dot: "bg-[#0284c7]" };
    case "3A":
      return { bg: "bg-[#dcfce7]", text: "text-[#166534]", border: "border-[#bbf7d0]", dot: "bg-[#16a34a]" };
    case "3E":
      return { bg: "bg-[#ecfccb]", text: "text-[#3f6212]", border: "border-[#d9f99d]", dot: "bg-[#65a30d]" };
    case "SL":
      return { bg: "bg-[#ffedd5]", text: "text-[#9a3412]", border: "border-[#fed7aa]", dot: "bg-[#ea580c]" };
    case "2S":
      return { bg: "bg-[#fef9c3]", text: "text-[#854d0e]", border: "border-[#fef08a]", dot: "bg-[#ca8a04]" };
    case "CC":
      return { bg: "bg-[#fce7f3]", text: "text-[#9d174d]", border: "border-[#fbcfe8]", dot: "bg-[#db2777]" };
    case "EC":
      return { bg: "bg-[#f3e8ff]", text: "text-[#6b21a8]", border: "border-[#e9d5ff]", dot: "bg-[#9333ea]" };
    case "EA":
      return { bg: "bg-[#fef3c7]", text: "text-[#92400e]", border: "border-[#fde68a]", dot: "bg-[#d97706]" };
    default:
      return { bg: "bg-slate-100", text: "text-slate-700", border: "border-slate-200", dot: "bg-slate-500" };
  }
}

export function statusTone(status: string) {
  if (status === "CNF" || status === "CONFIRMED") return { bg: "bg-rail-green/10", text: "text-rail-green", border: "border-rail-green/30", dot: "bg-rail-green" };
  if (status.startsWith("RAC") || status === "RAC") return { bg: "bg-rail-amber/10", text: "text-gold-700", border: "border-rail-amber/30", dot: "bg-rail-amber" };
  if (status === "CAN" || status === "CANCELLED") return { bg: "bg-slate-100", text: "text-slate-500", border: "border-slate-200", dot: "bg-slate-400" };
  if (status === "WAITLISTED" || status.includes("WL")) return { bg: "bg-rail-red/10", text: "text-rail-red", border: "border-rail-red/30", dot: "bg-rail-red" };
  return { bg: "bg-slate-100", text: "text-slate-600", border: "border-slate-200", dot: "bg-slate-400" };
}

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const WEEKDAYS_SHORT = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
const WEEKDAYS_LONG = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
const IST_OFFSET_MS = 5.5 * 60 * 60 * 1000;
const pad2 = (n: number) => String(n).padStart(2, "0");

function utcDate(dateISO: string) {
  const d = new Date(`${dateISO}T00:00:00Z`);
  return Number.isNaN(d.getTime()) ? null : d;
}

export function fmtDateShort(dateISO: string) {
  const d = utcDate(dateISO);
  return d ? `${pad2(d.getUTCDate())} ${MONTHS[d.getUTCMonth()]}` : dateISO;
}

export function fmtDay(dateISO: string) {
  const d = utcDate(dateISO);
  return d ? WEEKDAYS_SHORT[d.getUTCDay()] : dateISO;
}

export function fmtWeekdayUTC(dateISO: string) {
  const d = utcDate(dateISO);
  return d ? WEEKDAYS_LONG[d.getUTCDay()] : dateISO;
}

export function fmtIST(value: string | Date, opts: { date?: boolean; time?: boolean; seconds?: boolean } = { date: true, time: true }) {
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return "—";
  const ist = new Date(d.getTime() + IST_OFFSET_MS);
  const datePart = `${pad2(ist.getUTCDate())} ${MONTHS[ist.getUTCMonth()]} ${ist.getUTCFullYear()}`;
  const timePart = `${pad2(ist.getUTCHours())}:${pad2(ist.getUTCMinutes())}${opts.seconds ? `:${pad2(ist.getUTCSeconds())}` : ""}`;
  if (opts.date && opts.time) return `${datePart}, ${timePart}`;
  if (opts.date) return datePart;
  return timePart;
}

export const DAY_LETTERS = ["S", "M", "T", "W", "T", "F", "S"];
