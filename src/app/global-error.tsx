"use client";

import { AlertTriangle, RotateCcw } from "lucide-react";

export default function GlobalError({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return (
    <html lang="en">
      <body style={{ margin: 0, minHeight: "100vh", display: "grid", placeItems: "center", background: "#faf6ee", color: "#0f172a", fontFamily: "system-ui, sans-serif" }}>
        <main style={{ maxWidth: 440, padding: 32, textAlign: "center" }}>
          <AlertTriangle size={40} color="#d97706" />
          <h1 style={{ fontSize: 22, margin: "16px 0 8px" }}>The portal could not load</h1>
          <p style={{ fontSize: 14, lineHeight: 1.6, color: "#475569" }}>
            This is a temporary problem. Your bookings are safe. Please try again.
          </p>
          {error?.message && (
            <p style={{ marginTop: 12, fontSize: 11, lineHeight: 1.5, color: "#94a3b8", wordBreak: "break-word" }}>
              Details: {error.message.slice(0, 180)}
            </p>
          )}
          <button
            type="button"
            onClick={reset}
            style={{ marginTop: 20, border: 0, borderRadius: 12, background: "#f59e0b", color: "#060d1f", padding: "10px 18px", fontWeight: 700, cursor: "pointer" }}
          >
            Try again
          </button>
        </main>
      </body>
    </html>
  );
}
