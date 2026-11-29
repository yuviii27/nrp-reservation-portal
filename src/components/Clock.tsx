"use client";

import { useSyncExternalStore } from "react";

let snapshot = "";

function subscribe(cb: () => void) {
  const tick = () => {
    snapshot = new Date().toISOString();
    cb();
  };
  tick();
  const id = setInterval(tick, 1000);
  return () => clearInterval(id);
}

const getSnapshot = () => snapshot;
const getServerSnapshot = () => "";

function istClock(iso: string) {
  if (!iso) return "--:--:--";
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "--:--:--";
  const ist = new Date(date.getTime() + 5.5 * 60 * 60 * 1000);
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${pad(ist.getUTCHours())}:${pad(ist.getUTCMinutes())}:${pad(ist.getUTCSeconds())}`;
}

export default function Clock() {
  const iso = useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);
  return (
    <span className="mono hidden items-center gap-1.5 text-[11px] font-semibold text-cream/70 md:inline-flex">
      <span className="h-1.5 w-1.5 animate-pulse-soft rounded-full bg-rail-green" />
      {istClock(iso)} IST
    </span>
  );
}
