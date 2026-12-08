"use client";

import React from "react";
import { AlertTriangle, RotateCcw } from "lucide-react";

export default function ErrorBoundary({
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <section className="flex min-h-[70vh] items-center justify-center bg-asrt-bg px-4 py-20">
      <div className="asrt-panel asrt-panel-chamfer max-w-lg p-8 text-center">
        <AlertTriangle className="mx-auto h-8 w-8 text-asrt-accent" />
        <h1 className="mt-4 font-display text-3xl font-bold uppercase text-white">
          Temporary Display Interruption
        </h1>
        <p className="mt-3 text-sm leading-relaxed text-asrt-muted">
          Something unexpected occurred while loading this page. Your data is safe — try reloading.
        </p>
        <button
          type="button"
          onClick={() => reset()}
          className="asrt-panel-chamfer mt-6 inline-flex items-center gap-2 bg-asrt-accent px-6 py-3 font-mono text-xs font-semibold uppercase tracking-[0.16em] text-white hover:bg-asrt-accentHover"
        >
          <RotateCcw className="h-4 w-4" />
          <span>Retry</span>
        </button>
      </div>
    </section>
  );
}
