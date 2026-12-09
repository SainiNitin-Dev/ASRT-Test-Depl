"use client";

import React from "react";
import { motion } from "framer-motion";
import { Compass, Eye, Image as ImageIcon, ShieldCheck } from "lucide-react";

import { SectionHeader } from "@/components/ui/SectionHeader";
import { sectionReveal, staggerContainer, staggerItem } from "@/lib/motion";
import type { PageSection, VerifiedPlatformStats } from "@/types/platform";

interface AsrtIntroSectionProps {
  section: PageSection;
  verifiedStats: VerifiedPlatformStats;
  sectorLabel?: string;
}

export function AsrtIntroSection({
  section,
  verifiedStats,
  sectorLabel = "01",
}: AsrtIntroSectionProps) {
  const c = section.content_json as {
    eyebrow?: string;
    heading?: string;
    lead?: string;
    body?: string;
    mission?: string;
    vision?: string;
    supporting_image_url?: string;
    supporting_image_caption?: string;
    core_values?: { code: string; title: string; description: string }[];
    pillars?: { code: string; title: string; description: string }[];
    show_verified_stats_when_available?: boolean;
  };

  const values = c.core_values || c.pillars || [];

  // Only show real verified non-zero statistics (never invent numbers)
  const realStats = [
    { label: "Published Drivers", value: verifiedStats.published_drivers },
    { label: "Sim Shepherds", value: verifiedStats.published_sim_shepherds },
    { label: "Active Events", value: verifiedStats.active_events },
    {
      label: "Approved Partners & Sponsors",
      value:
        verifiedStats.published_partners +
        verifiedStats.published_collaborators +
        verifiedStats.published_sponsors,
    },
  ].filter((item) => item.value > 0);

  return (
    <section
      id="asrt-intro"
      aria-label="Introduction to ASRT"
      className="relative border-b border-white/[0.08] bg-asrt-surface py-24 lg:py-28"
    >
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <motion.div
          variants={sectionReveal}
          initial="hidden"
          whileInView="visible"
          viewport={{ once: true, amount: 0.05 }}
        >
          <SectionHeader
            sector={sectorLabel}
            eyebrow={c.eyebrow || "THE ORGANISATION"}
            heading={c.heading || "Where Indian Sim Racing Meets International Standards."}
          />
        </motion.div>

        <div className="grid gap-10 lg:grid-cols-12">
          {/* Narrative + Mission & Vision */}
          <div className="lg:col-span-7">
            <p className="text-xl font-medium leading-relaxed text-white sm:text-2xl">
              {c.lead}
            </p>
            <p className="mt-5 text-base leading-relaxed text-asrt-muted">{c.body}</p>

            {/* Mission & Vision Cards */}
            <div className="mt-8 grid gap-4 sm:grid-cols-2">
              <div className="asrt-card-hover border border-white/[0.08] bg-asrt-bg/80 p-5">
                <div className="flex items-center gap-2 font-mono text-[11px] uppercase tracking-[0.2em] text-asrt-goldLight">
                  <Compass className="h-3.5 w-3.5 text-asrt-gold" />
                  <span>Mission</span>
                </div>
                <p className="mt-3 text-sm leading-relaxed text-asrt-text/90">
                  {c.mission ||
                    "Raise the standard of sim racing across India and international grids through disciplined racing etiquette and welcoming teamwork."}
                </p>
              </div>

              <div className="asrt-card-hover border border-white/[0.08] bg-asrt-bg/80 p-5">
                <div className="flex items-center gap-2 font-mono text-[11px] uppercase tracking-[0.2em] text-asrt-goldLight">
                  <Eye className="h-3.5 w-3.5 text-asrt-gold" />
                  <span>Vision</span>
                </div>
                <p className="mt-3 text-sm leading-relaxed text-asrt-text/90">
                  {c.vision ||
                    "Build a sustainable, globally respected motorsport organisation where emerging and experienced sim racers progress together."}
                </p>
              </div>
            </div>
          </div>

          {/* CMS-Replaceable Supporting Imagery Slot */}
          <motion.div
            variants={sectionReveal}
            initial="hidden"
            whileInView="visible"
            viewport={{ once: true, amount: 0.05 }}
            className="lg:col-span-5"
          >
            <div className="asrt-panel asrt-panel-chamfer relative flex h-full min-h-[290px] flex-col justify-between overflow-hidden">
              {c.supporting_image_url ? (
                <img
                  src={c.supporting_image_url}
                  alt="ASRT Sim Racing Community"
                  loading="lazy"
                  className="h-full w-full object-cover"
                />
              ) : (
                <div className="asrt-carbon-subtle relative flex h-full flex-col justify-between p-8">
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute -right-14 -top-14 h-52 w-52 rounded-full bg-asrt-accent/15 blur-3xl"
                  />
                  <div className="flex items-center justify-between">
                    <span className="inline-flex items-center gap-2 border border-white/10 bg-black/45 px-3 py-1 font-mono text-[10px] uppercase tracking-[0.18em] text-asrt-muted">
                      <ImageIcon className="h-3.5 w-3.5 text-asrt-accent" />
                      <span>Replaceable Media Slot</span>
                    </span>
                    <span className="font-mono text-[10px] uppercase tracking-widest text-asrt-accent">
                      16:10
                    </span>
                  </div>

                  {/* Clean architectural telemetry SVG visual placeholder */}
                  <div className="my-6 border border-white/[0.06] bg-black/40 p-5">
                    <svg
                      viewBox="0 0 320 96"
                      fill="none"
                      xmlns="http://www.w3.org/2000/svg"
                      className="h-24 w-full"
                      aria-hidden="true"
                    >
                      <path
                        d="M8 78 C 56 78, 72 22, 128 22 C 178 22, 186 68, 240 52 C 276 42, 294 18, 312 18"
                        stroke="#E10600"
                        strokeWidth="2.5"
                      />
                      <path
                        d="M8 84 C 62 84, 78 30, 134 30 C 184 30, 192 74, 246 58 C 280 48, 298 26, 312 26"
                        stroke="#F5F7FA"
                        strokeOpacity="0.22"
                        strokeWidth="1.25"
                      />
                      <circle cx="128" cy="22" r="4" fill="#E10600" />
                      <circle cx="240" cy="52" r="4" fill="#E10600" />
                      <circle cx="312" cy="18" r="4" fill="#F5F7FA" />
                    </svg>
                  </div>

                  <div className="flex items-start gap-2.5 text-xs text-asrt-muted">
                    <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-asrt-accent" />
                    <span>
                      {c.supporting_image_caption ||
                        "Temporary Visual Slot — Upload Official ASRT Photography via Media Library."}
                    </span>
                  </div>
                </div>
              )}
            </div>
          </motion.div>
        </div>

        {/* Core Values Grid */}
        <motion.div
          variants={staggerContainer}
          initial="hidden"
          whileInView="visible"
          viewport={{ once: true, amount: 0.05 }}
          className="mt-10 grid gap-4 md:grid-cols-3"
        >
          {values.map((val) => (
            <motion.div
              key={val.code}
              variants={staggerItem}
              className="asrt-card-hover group border border-white/[0.08] bg-asrt-bg/75 p-6"
            >
              <span className="font-mono text-[11px] font-semibold tracking-[0.22em] text-asrt-goldLight">
                VALUE {val.code}
              </span>
              <h3 className="mt-3 font-display text-2xl font-bold uppercase tracking-wide text-white">
                {val.title}
              </h3>
              <p className="mt-2 text-sm leading-relaxed text-asrt-muted">{val.description}</p>
            </motion.div>
          ))}
        </motion.div>

        {/* Optional Verified Statistics — Displayed ONLY When Real Non-Zero DB Counts Exist */}
        {c.show_verified_stats_when_available !== false && realStats.length > 0 && (
          <div className="mt-10 grid grid-cols-2 gap-4 border-t border-white/[0.08] pt-8 sm:grid-cols-4">
            {realStats.map((stat) => (
              <div key={stat.label} className="border border-white/[0.07] bg-black/35 p-4">
                <p className="font-display text-4xl font-extrabold text-white">{stat.value}</p>
                <p className="mt-1 font-mono text-[10px] uppercase tracking-[0.18em] text-asrt-muted">
                  {stat.label}
                </p>
              </div>
            ))}
          </div>
        )}
      </div>
    </section>
  );
}
