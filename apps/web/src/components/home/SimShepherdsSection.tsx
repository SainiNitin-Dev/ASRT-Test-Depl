"use client";

import React, { useState } from "react";
import { motion } from "framer-motion";
import { ArrowRight, Flag, Gauge, Users } from "lucide-react";

import { MotorsportButton } from "@/components/ui/MotorsportButton";
import { SectionHeader } from "@/components/ui/SectionHeader";
import { sectionReveal } from "@/lib/motion";
import type { PageSection } from "@/types/platform";

interface SimShepherdsSectionProps {
  section: PageSection;
  rosterCount: number;
}

interface SimulatorItem {
  key: string;
  name: string;
  discipline: string;
  summary: string;
}

export function SimShepherdsSection({
  section,
  rosterCount,
}: SimShepherdsSectionProps) {
  const c = section.content_json as {
    eyebrow?: string;
    heading?: string;
    tagline?: string;
    description?: string;
    simulators?: SimulatorItem[];
    cta?: { label: string; href: string };
  };

  const simulators = c.simulators || [];
  const [selectedKey, setSelectedKey] = useState<string>(simulators[0]?.key || "acc");
  const activeSim = simulators.find((s) => s.key === selectedKey) || simulators[0];

  return (
    <section
      id="sim-shepherds"
      className="relative overflow-hidden border-b border-white/[0.08] bg-asrt-bg py-24 lg:py-28"
    >
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-telemetry-grid opacity-30"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute right-0 top-0 h-96 w-96 rounded-full bg-asrt-accent/10 blur-[120px]"
      />

      <div className="relative z-10 mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <motion.div
          variants={sectionReveal}
          initial="hidden"
          whileInView="visible"
          viewport={{ once: true, amount: 0.05 }}
        >
          <SectionHeader
            sector="02"
            eyebrow={c.eyebrow || "COMPETITIVE DIVISION"}
            heading={c.heading || "SIM SHEPHERDS"}
            description={c.description}
            action={
              <MotorsportButton
                href={c.cta?.href || "/sim-shepherds"}
                variant="secondary"
              >
                <span>{c.cta?.label || "View Sim Shepherds Directory"}</span>
                <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
              </MotorsportButton>
            }
          />
        </motion.div>

        <div className="grid gap-6 lg:grid-cols-12">
          {/* Interactive Simulator Selector Tabs */}
          <div className="space-y-3 lg:col-span-5" role="tablist" aria-label="Sim Shepherds Simulators">
            {simulators.map((sim, idx) => {
              const isSelected = sim.key === activeSim?.key;
              return (
                <button
                  key={sim.key}
                  type="button"
                  role="tab"
                  aria-selected={isSelected}
                  onClick={() => setSelectedKey(sim.key)}
                  className={`group flex w-full items-center justify-between border p-5 text-left transition-all ${
                    isSelected
                      ? "border-asrt-accent bg-asrt-surface-elevated shadow-[inset_3px_0_0_var(--asrt-accent)]"
                      : "border-white/[0.08] bg-asrt-surface/70 hover:border-white/25"
                  }`}
                >
                  <div>
                    <div className="flex items-center gap-2.5 font-mono text-[11px] uppercase tracking-[0.2em]">
                      <span className={isSelected ? "text-asrt-accent" : "text-asrt-muted"}>
                        SIM 0{idx + 1}
                      </span>
                      <span className="text-white/20">/</span>
                      <span className="text-asrt-muted">{sim.discipline}</span>
                    </div>
                    <h3 className="mt-1.5 font-display text-2xl font-bold uppercase tracking-wide text-white">
                      {sim.name}
                    </h3>
                  </div>

                  <ArrowRight
                    className={`h-4 w-4 shrink-0 transition-transform ${
                      isSelected
                        ? "translate-x-0.5 text-asrt-accent"
                        : "text-asrt-muted group-hover:translate-x-1 group-hover:text-white"
                    }`}
                  />
                </button>
              );
            })}
          </div>

          {/* Active Simulator Telemetry Showcase Panel */}
          <div className="lg:col-span-7">
            <div className="asrt-panel asrt-panel-chamfer flex h-full flex-col justify-between p-8">
              <div>
                <div className="flex flex-wrap items-center justify-between gap-4 border-b border-white/[0.08] pb-5">
                  <div>
                    <span className="font-mono text-[11px] uppercase tracking-[0.2em] text-asrt-accent">
                      Selected Division
                    </span>
                    <h3 className="mt-1 font-display text-3xl font-bold uppercase text-white sm:text-4xl">
                      {activeSim?.name}
                    </h3>
                  </div>
                  <span className="border border-white/10 bg-black/40 px-3 py-1.5 font-mono text-xs uppercase tracking-wider text-asrt-text">
                    {activeSim?.discipline}
                  </span>
                </div>

                <p className="mt-6 text-base leading-relaxed text-asrt-muted">
                  {activeSim?.summary}
                </p>

                {/* Honest Roster Status Box — Zero Fabricated Members */}
                <div className="mt-8 grid gap-4 sm:grid-cols-2">
                  <div className="border border-white/[0.07] bg-black/40 p-4">
                    <div className="flex items-center gap-2 font-mono text-[11px] uppercase tracking-[0.18em] text-asrt-muted">
                      <Users className="h-3.5 w-3.5 text-asrt-accent" />
                      <span>Published Team Roster</span>
                    </div>
                    <p className="mt-2 font-display text-3xl font-bold text-white">
                      {rosterCount === 0 ? "Roster Pending" : `${rosterCount} Active`}
                    </p>
                    <p className="mt-1 text-xs text-asrt-muted">
                      Real team drivers are added exclusively through the Owner Control Centre.
                    </p>
                  </div>

                  <div className="border border-white/[0.07] bg-black/40 p-4">
                    <div className="flex items-center gap-2 font-mono text-[11px] uppercase tracking-[0.18em] text-asrt-muted">
                      <Gauge className="h-3.5 w-3.5 text-asrt-accent" />
                      <span>Team Recruitment</span>
                    </div>
                    <p className="mt-2 font-display text-3xl font-bold text-white">
                      Enquiries Open
                    </p>
                    <p className="mt-1 text-xs text-asrt-muted">
                      Interested in representing ASRT on track? Reach out via Team Enquiries.
                    </p>
                  </div>
                </div>
              </div>

              <div className="mt-8 flex flex-wrap items-center justify-between gap-4 border-t border-white/[0.08] pt-6">
                <span className="inline-flex items-center gap-2 font-mono text-[11px] uppercase tracking-wider text-asrt-muted">
                  <Flag className="h-3.5 w-3.5 text-asrt-accent" />
                  Dedicated team &amp; driver profile pages ready
                </span>
                <MotorsportButton
                  href={`/sim-shepherds?sim=${activeSim?.key || "acc"}`}
                  variant="ghost"
                >
                  <span>Open {activeSim?.key?.toUpperCase()} Roster</span>
                  <ArrowRight className="h-4 w-4" />
                </MotorsportButton>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
