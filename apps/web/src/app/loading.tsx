import React from "react";

export default function Loading() {
  return (
    <div
      role="status"
      aria-live="polite"
      className="flex min-h-[70vh] flex-col items-center justify-center bg-asrt-bg px-4 text-center"
    >
      <div className="h-10 w-10 animate-spin rounded-full border-2 border-white/15 border-t-asrt-accent" />
      <p className="mt-4 font-mono text-xs uppercase tracking-[0.22em] text-asrt-muted">
        Loading ASRT Telemetry...
      </p>
    </div>
  );
}
