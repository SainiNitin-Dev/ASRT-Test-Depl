import React from "react";
import { ArrowLeft, CheckCircle2, Layers } from "lucide-react";

import { MotorsportButton } from "@/components/ui/MotorsportButton";

interface MilestonePageShellProps {
  sector: string;
  eyebrow: string;
  title: string;
  description: string;
  milestoneLabel: string;
  readyCapabilities: string[];
  children?: React.ReactNode;
}

export function MilestonePageShell({
  sector,
  eyebrow,
  title,
  description,
  milestoneLabel,
  readyCapabilities,
  children,
}: MilestonePageShellProps) {
  return (
    <section className="relative min-h-[75vh] bg-asrt-bg py-20">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-telemetry-grid opacity-25"
      />
      <div className="relative z-10 mx-auto max-w-5xl px-4 sm:px-6 lg:px-8">
        <MotorsportButton href="/" variant="ghost" className="mb-8">
          <ArrowLeft className="h-4 w-4" />
          <span>Back to ASRT Home</span>
        </MotorsportButton>

        <div className="mb-4 inline-flex items-center gap-3 font-mono text-xs uppercase tracking-[0.22em] text-asrt-muted">
          <span className="text-asrt-accent">SEC {sector}</span>
          <span className="h-px w-6 bg-white/15" />
          <span>{eyebrow}</span>
        </div>

        <h1 className="font-display text-5xl font-extrabold uppercase leading-[0.95] tracking-tight text-white sm:text-6xl">
          {title}
        </h1>
        <p className="mt-5 max-w-2xl text-base leading-relaxed text-asrt-muted sm:text-lg">
          {description}
        </p>

        <div className="asrt-panel asrt-panel-chamfer mt-10 p-8">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/[0.08] pb-4">
            <div className="flex items-center gap-2 font-mono text-xs uppercase tracking-[0.2em] text-asrt-accent">
              <Layers className="h-4 w-4" />
              <span>Dedicated Visual Design Queued for Page-by-Page Approval</span>
            </div>
            <span className="border border-white/10 bg-black/40 px-2.5 py-1 font-mono text-[10px] uppercase tracking-wider text-asrt-muted">
              {milestoneLabel}
            </span>
          </div>

          <p className="mt-5 text-sm leading-relaxed text-asrt-muted">
            Database schema and REST API endpoints for this section are already built and tested.
            Following ASRT&apos;s page-by-page approval workflow, this page&apos;s bespoke visual design
            will be presented for your review after Homepage approval.
          </p>

          <ul className="mt-6 grid gap-3 sm:grid-cols-2">
            {readyCapabilities.map((item) => (
              <li
                key={item}
                className="flex items-start gap-2.5 border border-white/[0.06] bg-black/35 p-3.5 text-sm text-asrt-text"
              >
                <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-asrt-accent" />
                <span>{item}</span>
              </li>
            ))}
          </ul>
        </div>

        {children && <div className="mt-10">{children}</div>}
      </div>
    </section>
  );
}
