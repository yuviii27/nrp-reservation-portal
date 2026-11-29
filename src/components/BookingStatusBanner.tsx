"use client";

import { useEffect, useState } from "react";
import { TriangleAlert } from "lucide-react";

interface Settings {
  bookingsOpen: boolean;
  closedMessage: string;
}

export default function BookingStatusBanner() {
  const [settings, setSettings] = useState<Settings | null>(null);

  useEffect(() => {
    let alive = true;
    fetch("/api/settings")
      .then((res) => res.json())
      .then((json: Settings) => {
        if (alive) setSettings(json);
      })
      .catch(() => undefined);
    return () => {
      alive = false;
    };
  }, []);

  if (!settings || settings.bookingsOpen) return null;

  return (
    <div role="status" className="border-b border-rail-red/30 bg-rail-red px-4 py-2 text-center text-[11px] font-semibold text-white sm:text-xs">
      <span className="inline-flex items-center gap-1.5">
        <TriangleAlert className="h-3.5 w-3.5 shrink-0" />
        {settings.closedMessage}
      </span>
    </div>
  );
}
