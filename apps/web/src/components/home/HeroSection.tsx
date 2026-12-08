"use client";

import React from "react";
import { motion } from "framer-motion";
import { ArrowRight, ChevronDown, Radio, ShieldCheck } from "lucide-react";

import { TelemetryHeroCanvas } from "@/components/canvas/TelemetryHeroCanvas";
import { MotorsportButton } from "@/components/ui/MotorsportButton";
import { MOTORSPORT_EASE } from "@/lib/motion";
import type { BrandSettings, PageSection } from "@/types/platform";

interface HeroSectionProps {
  section: PageSection;
  brand: BrandSettings;
  apiConnected: boolean;
}

export function HeroSection({ section, brand, apiConnected }: HeroSectionProps) {
  const c = section.content_json as {
    eyebrow?: string;
    headline?: string;
    headline_accent?: string;
    subheadline?: string;
    primary_cta?: { label: string; href: string };
    secondary_cta?: { label: string; href: string };
    simulators?: { code: string; name: string }[];
    placeholder_media_notice?: string;
  };

  const discordHref = brand.discord_invite_url || c.primary_cta?.href || "/contact#discord";
  const discordExternal = Boolean(brand.discord_invite_url);

  return (
    <section
      id="hero"
      className="relative isolate flex min-h-[88vh] items-center overflow-hidden border-b border-white/[0.08] bg-asrt-bg"
    >
      {/* Subtle Architectural Three.js Racing Telemetry Horizon */}
      <TelemetryHeroCanvas />

      {/* Atmospheric Depth Vignettes */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-crimson-radial"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-gradient-to-t from-asrt-bg via-asrt-bg/35 to-asrt-bg/65"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-gradient-to-r from-asrt-bg via-asrt-bg/75 to-transparent"
      />

      <div className="relative z-10 mx-auto w-full max-w-7xl px-4 pb-20 pt-16 sm:px-6 lg:px-8 lg:py-24">
        <div className="grid items-end gap-12 lg:grid-cols-12">
          {/* Primary Editorial Hero Column */}
          <div className="lg:col-span-8">
            <motion.div
              initial={{ opacity: 0, y: 14 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5, ease: MOTORSPORT_EASE }}
              className="mb-6 inline-flex flex-wrap items-center gap-2.5 border border-white/10 bg-black/55 px-3 py-2 backdrop-blur-md sm:gap-3 sm:px-3.5"
            >
              <span className="inline-flex items-center gap-2 font-mono text-[10px] font-semibold uppercase tracking-[0.14em] text-asrt-accent sm:text-[11px] sm:tracking-[0.22em]">
                <span className="h-2 w-2 shrink-0 rounded-full bg-asrt-accent" />
                {c.eyebrow || "INDIA & INTERNATIONAL SIM RACING"}
              </span>
              <span className="h-3 w-px bg-white/15" />
              <span className="font-mono text-[10px] uppercase tracking-[0.14em] text-asrt-muted sm:tracking-[0.18em]">
                {apiConnected ? "CMS LIVE" : "CMS READY"}
              </span>
            </motion.div>

            <motion.h1
              initial={{ opacity: 0, y: 22 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.65, delay: 0.08, ease: MOTORSPORT_EASE }}
              className="font-display text-5xl font-extrabold uppercase leading-[0.92] tracking-tight text-white sm:text-7xl lg:text-[5.5rem]"
            >
              <span className="block">{c.headline || "ENGINEERED FOR THE GRID."}</span>
              <span className="mt-1 block text-asrt-accent">
                {c.headline_accent || "BUILT FOR RACERS."}
              </span>
            </motion.h1>

            <motion.p
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.65, delay: 0.16, ease: MOTORSPORT_EASE }}
              className="mt-7 max-w-2xl text-base leading-relaxed text-asrt-muted sm:text-lg lg:text-xl"
            >
              {c.subheadline}
            </motion.p>

            {/* Primary & Secondary CTAs */}
            <motion.div
              initial={{ opacity: 0, y: 18 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.6, delay: 0.24, ease: MOTORSPORT_EASE }}
              className="mt-10 flex flex-wrap items-center gap-4"
            >
              <MotorsportButton
                href={discordHref}
                external={discordExternal}
                variant="primary"
              >
                <span>{c.primary_cta?.label || "Join ASRT Discord"}</span>
                <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
              </MotorsportButton>

              <MotorsportButton
                href={c.secondary_cta?.href || "/sim-shepherds"}
                variant="secondary"
              >
                <span>{c.secondary_cta?.label || "Explore Sim Shepherds"}</span>
              </MotorsportButton>
            </motion.div>
          </div>

          {/* Right Telemetry Spec Card */}
          <motion.div
            initial={{ opacity: 0, y: 24 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.7, delay: 0.28, ease: MOTORSPORT_EASE }}
            className="lg:col-span-4"
          >
            <div className="asrt-panel asrt-panel-chamfer p-6 backdrop-blur-md">
              <div className="flex items-center justify-between border-b border-white/[0.08] pb-4">
                <div className="flex items-center gap-2 font-mono text-[11px] uppercase tracking-[0.2em] text-white">
                  <Radio className="h-3.5 w-3.5 text-asrt-accent" />
                  <span>Active Disciplines</span>
                </div>
                <span className="font-mono text-[10px] uppercase tracking-widest text-asrt-muted">
                  3 SIMS
                </span>
              </div>

              <div className="mt-4 space-y-3">
                {(c.simulators || []).map((sim) => (
                  <div
                    key={sim.code}
                    className="flex items-center justify-between border border-white/[0.06] bg-black/35 px-3.5 py-2.5"
                  >
                    <span className="text-sm font-medium text-asrt-text">{sim.name}</span>
                    <span className="rounded-sm bg-asrt-accent/15 px-2 py-0.5 font-mono text-[11px] font-semibold tracking-wider text-asrt-accent">
                      {sim.code}
                    </span>
                  </div>
                ))}
              </div>

              <div className="mt-5 flex items-start gap-2.5 border-t border-white/[0.08] pt-4 text-xs text-asrt-muted">
                <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-asrt-accent" />
                <span>
                  {c.placeholder_media_notice ||
                    "Temporary Hero Visual — Replaceable with ASRT photography or video in Owner Control Centre."}
                </span>
              </div>
            </div>
          </motion.div>
        </div>

        {/* Bottom Scroll Telemetry Prompt */}
        <div className="mt-16 flex items-center justify-between border-t border-white/[0.07] pt-6">
          <div className="flex flex-wrap items-center gap-x-6 gap-y-2 font-mono text-[11px] uppercase tracking-[0.2em] text-asrt-muted">
            <span>INDIA · GLOBAL GRID</span>
            <span className="hidden sm:inline text-white/20">/</span>
            <span>STEAM-VERIFIED IDENTITY</span>
            <span className="hidden sm:inline text-white/20">/</span>
            <span>OWNER CMS POWERED</span>
          </div>

          <a
            href="#asrt-intro"
            className="inline-flex items-center gap-2 font-mono text-[11px] uppercase tracking-[0.2em] text-asrt-muted transition-colors hover:text-white"
          >
            <span className="hidden sm:inline">Scroll</span>
            <ChevronDown className="h-4 w-4 text-asrt-accent" />
          </a>
        </div>
      </div>
    </section>
  );
}
