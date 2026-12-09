"use client";

import Link from "next/link";
import React, { useState } from "react";
import { motion } from "framer-motion";
import { ArrowRight, BadgeCheck, Flag, Gauge, Image as ImageIcon, Users } from "lucide-react";

import { MotorsportButton } from "@/components/ui/MotorsportButton";
import { SectionHeader } from "@/components/ui/SectionHeader";
import { sectionReveal } from "@/lib/motion";
import type { DriverCard, PageSection } from "@/types/platform";

interface SimShepherdsSectionProps {
  section: PageSection;
  rosterCount: number;
  teamDrivers: DriverCard[];
  sectorLabel?: string;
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
  teamDrivers,
  sectorLabel = "02",
}: SimShepherdsSectionProps) {
  const c = section.content_json as {
    eyebrow?: string;
    heading?: string;
    tagline?: string;
    description?: string;
    team_visual_url?: string;
    team_visual_caption?: string;
    simulators?: SimulatorItem[];
    cta?: { label: string; href: string };
  };

  const simulators = c.simulators || [];
  const [selectedKey, setSelectedKey] = useState<string>(simulators[0]?.key || "acc");
  const activeSim = simulators.find((s) => s.key === selectedKey) || simulators[0];

  // Supports a driver belonging to multiple simulator categories
  const matchingDrivers = teamDrivers.filter((driver) =>
    driver.simulators.some(
      (s) => s.simulator.toLowerCase() === (activeSim?.key || "").toLowerCase()
    )
  );

  return (
    <section
      id="sim-shepherds"
      aria-label="Sim Shepherds Competitive Team"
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
            sector={sectorLabel}
            eyebrow={c.eyebrow || "ASRT'S OFFICIAL COMPETITIVE DIVISION"}
            heading={c.heading || "SIM SHEPHERDS"}
            description={c.description}
            action={
              <MotorsportButton href={c.cta?.href || "/sim-shepherds"} variant="secondary">
                <span>Know More About Sim Shepherds</span>
                <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
              </MotorsportButton>
            }
          />
        </motion.div>

        <div className="grid gap-6 lg:grid-cols-12">
          {/* Left Column: CMS-Driven Simulator Selector Tabs + Team Visual Slot */}
          <div className="space-y-3 lg:col-span-5">
            <div role="tablist" aria-label="Sim Shepherds Simulators" className="space-y-3">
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
                        ? "border-asrt-gold/70 bg-asrt-surface-elevated shadow-[inset_3px_0_0_var(--asrt-gold)]"
                        : "border-white/[0.08] bg-asrt-surface/70 hover:border-white/25"
                    }`}
                  >
                    <div>
                      <div className="flex items-center gap-2.5 font-mono text-[11px] uppercase tracking-[0.2em]">
                        <span className={isSelected ? "text-asrt-goldLight" : "text-asrt-muted"}>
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
                          ? "translate-x-0.5 text-asrt-goldLight"
                          : "text-asrt-muted group-hover:translate-x-1 group-hover:text-white"
                      }`}
                    />
                  </button>
                );
              })}
            </div>

            {/* Replaceable Team Visual Slot */}
            <div className="border border-white/[0.08] bg-asrt-surface/80 p-4">
              {c.team_visual_url ? (
                <img
                  src={c.team_visual_url}
                  alt="Sim Shepherds Team Visual"
                  loading="lazy"
                  className="aspect-[16/7] w-full object-cover"
                />
              ) : (
                <div className="flex items-center justify-between gap-3 border border-dashed border-white/15 bg-black/35 px-4 py-3 text-xs text-asrt-muted">
                  <span className="inline-flex items-center gap-2">
                    <ImageIcon className="h-4 w-4 text-asrt-accent" />
                    <span>
                      {c.team_visual_caption ||
                        "Temporary Sim Shepherds Visual Slot — Replaceable in Media Library"}
                    </span>
                  </span>
                </div>
              )}
            </div>
          </div>

          {/* Right Column: Active Simulator Showcase + Live Team Drivers */}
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

                <p className="mt-5 text-base leading-relaxed text-asrt-muted">
                  {activeSim?.summary}
                </p>

                {/* Live Approved Team Drivers for Selected Simulator, or Honest Empty State */}
                {matchingDrivers.length > 0 ? (
                  <div className="mt-7 grid gap-3 sm:grid-cols-2">
                    {matchingDrivers.slice(0, 4).map((driver) => (
                      <Link
                        key={driver.id}
                        href={`/drivers/${driver.slug}`}
                        className="group flex items-center justify-between border border-white/[0.08] bg-black/45 p-4 transition-colors hover:border-asrt-accent/60"
                      >
                        <div>
                          <p className="font-display text-xl font-bold uppercase text-white group-hover:text-asrt-accent">
                            {driver.racing_name}
                          </p>
                          <p className="mt-0.5 font-mono text-[10px] uppercase tracking-wider text-asrt-muted">
                            {driver.sim_shepherd_role || "Sim Shepherds Driver"}
                          </p>
                        </div>
                        {driver.steam_verified && (
                          <BadgeCheck className="h-4 w-4 text-emerald-400" aria-label="Steam Verified" />
                        )}
                      </Link>
                    ))}
                  </div>
                ) : (
                  <div className="mt-7 grid gap-4 sm:grid-cols-2">
                    <div className="border border-white/[0.07] bg-black/40 p-4">
                      <div className="flex items-center gap-2 font-mono text-[11px] uppercase tracking-[0.18em] text-asrt-muted">
                        <Users className="h-3.5 w-3.5 text-asrt-accent" />
                        <span>Published Team Roster</span>
                      </div>
                      <p className="mt-2 font-display text-3xl font-bold text-white">
                        {rosterCount === 0 ? "Roster Pending" : `${rosterCount} Active`}
                      </p>
                      <p className="mt-1 text-xs text-asrt-muted">
                        Approved team members appear here once published from the Owner Control Centre.
                      </p>
                    </div>

                    <div className="border border-white/[0.07] bg-black/40 p-4">
                      <div className="flex items-center gap-2 font-mono text-[11px] uppercase tracking-[0.18em] text-asrt-muted">
                        <Gauge className="h-3.5 w-3.5 text-asrt-accent" />
                        <span>Team Enquiries</span>
                      </div>
                      <p className="mt-2 font-display text-3xl font-bold text-white">
                        Enquiries Open
                      </p>
                      <p className="mt-1 text-xs text-asrt-muted">
                        Interested in racing with Sim Shepherds? Submit an enquiry via Get in Touch.
                      </p>
                    </div>
                  </div>
                )}
              </div>

              <div className="mt-8 flex flex-wrap items-center justify-between gap-4 border-t border-white/[0.08] pt-6">
                <span className="inline-flex items-center gap-2 font-mono text-[11px] uppercase tracking-wider text-asrt-muted">
                  <Flag className="h-3.5 w-3.5 text-asrt-accent" />
                  Multi-simulator roster &amp; admin-managed divisions supported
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
