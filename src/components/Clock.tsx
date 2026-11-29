"use client";

import { useSyncExternalStore } from "react";

function subscribe(cb: () => void) {
  const id = setInterval(cb, 1000);
  return () => clearInterval(id);
}
const getSnapshot = () => new Date().toISOString();
const getServerSnapshot = () => "";

export default function Clock() {
  const iso = useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);
  const text = iso
    ? new Date(iso).toLocaleTimeString("en-IN", {
        timeZone: "Asia/Kolkata",
        hour: "2-digit",
        minute: "2-digit",
        second: "2-digit",
        hour12: false,
      })
    : "--:--:--";
  return (
    <span className="mono hidden items-center gap-1.5 text-[11px] font-semibold text-cream/70 md:inline-flex">
      <span className="h-1.5 w-1.5 animate-pulse-soft rounded-full bg-rail-green" />
      {text} IST
    </span>
  );
}
