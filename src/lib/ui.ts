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

export function fmtDateShort(dateISO: string) {
  return new Date(`${dateISO}T00:00:00Z`).toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "short",
    timeZone: "UTC",
  });
}

export function fmtDay(dateISO: string) {
  return new Date(`${dateISO}T00:00:00Z`).toLocaleDateString("en-IN", { weekday: "short", timeZone: "UTC" });
}

export const DAY_LETTERS = ["S", "M", "T", "W", "T", "F", "S"];
