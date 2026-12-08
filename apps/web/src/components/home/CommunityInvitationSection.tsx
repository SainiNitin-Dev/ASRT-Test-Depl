"use client";

import React from "react";
import { motion } from "framer-motion";
import { ArrowRight } from "lucide-react";

import { MotorsportButton } from "@/components/ui/MotorsportButton";
import { sectionReveal } from "@/lib/motion";
import type { BrandSettings, PageSection } from "@/types/platform";

interface CommunityInvitationSectionProps {
  section: PageSection;
  brand: BrandSettings;
}

export function CommunityInvitationSection({
  section,
  brand,
}: CommunityInvitationSectionProps) {
  const c = section.content_json as {
    eyebrow?: string;
    heading?: string;
    description?: string;
    primary_cta?: { label: string; href: string };
    secondary_cta?: { label: string; href: string };
  };

  const discordHref = brand.discord_invite_url || c.primary_cta?.href || "/contact#discord";
  const discordExternal = Boolean(brand.discord_invite_url);

  return (
    <section
      id="community-invitation"
      className="relative isolate overflow-hidden bg-asrt-bg py-24 lg:py-28"
    >
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-gradient-to-br from-asrt-accent/20 via-asrt-bg to-asrt-bg"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-telemetry-grid opacity-30"
      />

      <div className="relative z-10 mx-auto max-w-5xl px-4 text-center sm:px-6 lg:px-8">
        <motion.div
          variants={sectionReveal}
          initial="hidden"
          whileInView="visible"
          viewport={{ once: true, amount: 0.05 }}
          className="asrt-panel asrt-panel-chamfer border-asrt-accent/35 px-6 py-14 sm:px-12 lg:py-16"
        >
          <p className="font-mono text-xs uppercase tracking-[0.26em] text-asrt-accent">
            {c.eyebrow || "TAKE YOUR PLACE ON THE GRID"}
          </p>
          <h2 className="mt-4 font-display text-4xl font-extrabold uppercase leading-[0.95] tracking-tight text-white sm:text-6xl">
            {c.heading || "Ready to Race With ASRT?"}
          </h2>
          <p className="mx-auto mt-5 max-w-2xl text-base leading-relaxed text-asrt-muted sm:text-lg">
            {c.description}
          </p>

          <div className="mt-10 flex flex-wrap items-center justify-center gap-4">
            <MotorsportButton
              href={discordHref}
              external={discordExternal}
              variant="primary"
            >
              <span>{c.primary_cta?.label || "Join ASRT Discord"}</span>
              <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
            </MotorsportButton>

            <MotorsportButton
              href={c.secondary_cta?.href || "/contact"}
              variant="secondary"
            >
              <span>{c.secondary_cta?.label || "Get in Touch"}</span>
            </MotorsportButton>
          </div>
        </motion.div>
      </div>
    </section>
  );
}
