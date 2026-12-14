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
    <section className="bg-asrt-bg py-12 sm:py-16">
      <div className="mx-auto max-w-5xl px-4 sm:px-8">
        <MotorsportButton href="/" variant="ghost" className="mb-8">
          <ArrowLeft aria-hidden="true" size={16} strokeWidth={1.5} />
          <span>Back to ASRT home</span>
        </MotorsportButton>

        <div className="asrt-meta mb-3 flex items-center gap-2">
          <span>Sector {sector}</span>
          <span aria-hidden="true">/</span>
          <span>{eyebrow}</span>
        </div>

        <h1 className="asrt-display-section text-4xl sm:text-6xl">
          {title}
        </h1>
        <p className="mt-4 max-w-2xl text-base leading-relaxed text-asrt-muted sm:text-lg">
          {description}
        </p>

        <div className="asrt-panel mt-8 p-4 sm:p-6">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/10 pb-4">
            <div className="flex items-center gap-2 text-sm font-semibold text-asrt-text">
              <Layers aria-hidden="true" size={16} strokeWidth={1.5} />
              <span>Visual design queued for page approval</span>
            </div>
            <span className="asrt-meta">
              {milestoneLabel}
            </span>
          </div>

          <p className="mt-4 text-sm leading-relaxed text-asrt-muted">
            Database schema and REST API endpoints for this section are already built and tested.
            Following ASRT&apos;s page-by-page approval workflow, this page&apos;s bespoke visual design
            will be presented for your review after Homepage approval.
          </p>

          <ul className="mt-6 grid gap-3 sm:grid-cols-2">
            {readyCapabilities.map((item) => (
              <li
                key={item}
                className="flex items-start gap-2 rounded-lg bg-asrt-elevated p-3 text-sm text-asrt-text"
              >
                <CheckCircle2 aria-hidden="true" size={16} strokeWidth={1.5} className="mt-0.5 shrink-0" />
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
