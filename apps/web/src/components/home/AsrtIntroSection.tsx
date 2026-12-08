"use client";

import React from "react";
import { motion } from "framer-motion";
import { ArrowRight, MessageSquare } from "lucide-react";

import { MotorsportButton } from "@/components/ui/MotorsportButton";
import { SectionHeader } from "@/components/ui/SectionHeader";
import { sectionReveal, staggerContainer, staggerItem } from "@/lib/motion";
import type { BrandSettings, PageSection } from "@/types/platform";

interface AsrtIntroSectionProps {
  section: PageSection;
  brand: BrandSettings;
}

export function AsrtIntroSection({ section, brand }: AsrtIntroSectionProps) {
  const c = section.content_json as {
    eyebrow?: string;
    heading?: string;
    lead?: string;
    body?: string;
    pillars?: { code: string; title: string; description: string }[];
    discord_cta_heading?: string;
    discord_cta_copy?: string;
    discord_cta_label?: string;
  };

  const discordHref = brand.discord_invite_url || "/contact#discord";
  const discordExternal = Boolean(brand.discord_invite_url);

  return (
    <section
      id="asrt-intro"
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
            sector="01"
            eyebrow={c.eyebrow || "THE ORGANISATION"}
            heading={c.heading || "Where Indian Sim Racing Meets International Standards."}
          />
        </motion.div>

        <div className="grid gap-10 lg:grid-cols-12">
          {/* Narrative & Pillars */}
          <div className="lg:col-span-7">
            <p className="text-xl font-medium leading-relaxed text-white sm:text-2xl">
              {c.lead}
            </p>
            <p className="mt-5 text-base leading-relaxed text-asrt-muted">
              {c.body}
            </p>

            <motion.div
              variants={staggerContainer}
              initial="hidden"
              whileInView="visible"
              viewport={{ once: true, amount: 0.05 }}
              className="mt-10 grid gap-4 sm:grid-cols-3"
            >
              {(c.pillars || []).map((pillar) => (
                <motion.div
                  key={pillar.code}
                  variants={staggerItem}
                  className="group border border-white/[0.08] bg-asrt-bg/70 p-5 transition-colors hover:border-asrt-accent/50"
                >
                  <span className="font-mono text-xs font-semibold tracking-[0.2em] text-asrt-accent">
                    {pillar.code}
                  </span>
                  <h3 className="mt-3 font-display text-xl font-bold uppercase tracking-wide text-white">
                    {pillar.title}
                  </h3>
                  <p className="mt-2 text-sm leading-relaxed text-asrt-muted">
                    {pillar.description}
                  </p>
                </motion.div>
              ))}
            </motion.div>
          </div>

          {/* Dedicated Join Discord Paddock CTA Panel */}
          <motion.div
            variants={sectionReveal}
            initial="hidden"
            whileInView="visible"
            viewport={{ once: true, amount: 0.05 }}
            className="lg:col-span-5"
          >
            <div className="asrt-panel asrt-panel-chamfer asrt-carbon-subtle relative flex h-full flex-col justify-between overflow-hidden p-8">
              <div
                aria-hidden="true"
                className="pointer-events-none absolute -right-14 -top-14 h-48 w-48 rounded-full bg-asrt-accent/15 blur-3xl"
              />
              <div>
                <div className="inline-flex items-center gap-2 border border-asrt-accent/30 bg-asrt-accent/10 px-3 py-1 font-mono text-[11px] uppercase tracking-[0.2em] text-asrt-accent">
                  <MessageSquare className="h-3.5 w-3.5" />
                  <span>Official Paddock Hub</span>
                </div>

                <h3 className="mt-6 font-display text-4xl font-bold uppercase leading-none tracking-tight text-white">
                  {c.discord_cta_heading || "Enter the Paddock"}
                </h3>
                <p className="mt-4 text-sm leading-relaxed text-asrt-muted sm:text-base">
                  {c.discord_cta_copy}
                </p>

                <ul className="mt-6 space-y-2.5 border-t border-white/[0.08] pt-6 font-mono text-xs text-asrt-text/90">
                  <li className="flex items-center gap-2.5">
                    <span className="h-1.5 w-1.5 bg-asrt-accent" />
                    Practice sessions, endurance team-ups &amp; setup discussions
                  </li>
                  <li className="flex items-center gap-2.5">
                    <span className="h-1.5 w-1.5 bg-asrt-accent" />
                    Race briefings, steward communications &amp; grid updates
                  </li>
                  <li className="flex items-center gap-2.5">
                    <span className="h-1.5 w-1.5 bg-asrt-accent" />
                    Optional Discord account linking to your ASRT Driver Profile
                  </li>
                </ul>
              </div>

              <div className="mt-8">
                <MotorsportButton
                  href={discordHref}
                  external={discordExternal}
                  variant="primary"
                  className="w-full"
                >
                  <span>{c.discord_cta_label || "Join Discord Community"}</span>
                  <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
                </MotorsportButton>
                {!brand.discord_invite_url && (
                  <p className="mt-3 text-center font-mono text-[10px] uppercase tracking-wider text-asrt-muted">
                    Configure official invite URL in Owner Control Centre
                  </p>
                )}
              </div>
            </div>
          </motion.div>
        </div>
      </div>
    </section>
  );
}
