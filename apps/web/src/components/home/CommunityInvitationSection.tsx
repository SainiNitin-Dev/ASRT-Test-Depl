"use client";

import React from "react";
import { motion } from "framer-motion";
import { ArrowRight, ArrowUpRight, Image as ImageIcon, MessageSquare, ShieldCheck } from "lucide-react";

import { DiscordLogo } from "@/components/ui/BrandLogos";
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
    community_visual_url?: string;
    community_visual_caption?: string;
    primary_cta?: { label: string; href: string };
    secondary_cta?: { label: string; href: string };
    unavailable_discord_notice?: string;
  };

  const hasDiscordInvite = Boolean(
    brand.discord_invite_url &&
      (brand.discord_invite_url.startsWith("https://") ||
        brand.discord_invite_url.startsWith("http://"))
  );

  const configuredSocials = (brand.social_links_json || []).filter(
    (s) => s.url && (s.url.startsWith("https://") || s.url.startsWith("http://"))
  );

  return (
    <section
      id="community-invitation"
      aria-label="ASRT Community and Discord Invitation"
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

      <div className="relative z-10 mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <motion.div
          variants={sectionReveal}
          initial="hidden"
          whileInView="visible"
          viewport={{ once: true, amount: 0.05 }}
          className="asrt-panel asrt-panel-chamfer grid overflow-hidden border-asrt-gold/30 lg:grid-cols-12"
        >
          {/* Community Invitation Copy & Actions */}
          <div className="p-8 sm:p-12 lg:col-span-7">
            <div className="inline-flex items-center gap-2 font-mono text-xs uppercase tracking-[0.24em] text-asrt-goldLight">
              <MessageSquare className="h-3.5 w-3.5 text-asrt-gold" />
              <span>{c.eyebrow || "ENTER THE PADDOCK"}</span>
            </div>

            <h2 className="mt-4 font-display text-4xl font-extrabold uppercase leading-[0.95] tracking-tight text-white sm:text-5xl lg:text-6xl">
              {c.heading || "Join the ASRT Sim-Racing Community"}
            </h2>
            <p className="mt-5 max-w-2xl text-base leading-relaxed text-asrt-muted sm:text-lg">
              {c.description}
            </p>

            {/* Honest Discord CTA: external invite ONLY when configured; never invented */}
            <div className="mt-8 flex flex-wrap items-center gap-4">
              {hasDiscordInvite ? (
                <MotorsportButton
                  href={brand.discord_invite_url}
                  external
                  variant="primary"
                >
                  <DiscordLogo className="h-4 w-4" />
                  <span>{c.primary_cta?.label || "Join ASRT Discord"}</span>
                  <ArrowUpRight className="h-4 w-4" />
                </MotorsportButton>
              ) : (
                <div className="border border-white/15 bg-black/50 px-4 py-3 font-mono text-xs text-asrt-muted">
                  <span className="font-semibold uppercase tracking-wider text-white">
                    Discord Invite Pending:
                  </span>{" "}
                  {c.unavailable_discord_notice ||
                    "Configure official Discord invite URL in the Owner Control Centre."}
                </div>
              )}

              <MotorsportButton
                href={c.secondary_cta?.href || "/contact"}
                variant={hasDiscordInvite ? "secondary" : "primary"}
              >
                <span>{c.secondary_cta?.label || "Get in Touch"}</span>
                <ArrowRight className="h-4 w-4" />
              </MotorsportButton>
            </div>

            {/* Approved Social Links (only displayed when real URLs are configured) */}
            {configuredSocials.length > 0 && (
              <div className="mt-7 flex flex-wrap items-center gap-3 border-t border-white/[0.08] pt-5">
                <span className="font-mono text-[10px] uppercase tracking-[0.2em] text-asrt-muted">
                  Approved Channels:
                </span>
                {configuredSocials.map((s) => (
                  <a
                    key={s.platform}
                    href={s.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 border border-white/15 bg-black/40 px-3 py-1 font-mono text-[11px] uppercase tracking-wider text-white hover:border-asrt-accent"
                  >
                    <span>{s.label}</span>
                    <ArrowUpRight className="h-3 w-3 text-asrt-accent" />
                  </a>
                ))}
              </div>
            )}
          </div>

          {/* Community Branded Visual Slot */}
          <div className="border-t border-white/[0.08] bg-black/40 lg:col-span-5 lg:border-l lg:border-t-0">
            {c.community_visual_url ? (
              <img
                src={c.community_visual_url}
                alt="ASRT Sim Racing Community Paddock"
                loading="lazy"
                className="h-full w-full object-cover"
              />
            ) : (
              <div className="asrt-carbon-subtle flex h-full min-h-[260px] flex-col justify-between p-8">
                <span className="inline-flex w-fit items-center gap-2 border border-white/10 bg-black/50 px-3 py-1 font-mono text-[10px] uppercase tracking-[0.18em] text-asrt-muted">
                  <ImageIcon className="h-3.5 w-3.5 text-asrt-accent" />
                  <span>Replaceable Community Visual</span>
                </span>

                <div className="my-6 space-y-3 font-mono text-xs text-asrt-text/90">
                  <div className="flex items-center gap-2.5 border border-white/[0.07] bg-black/45 px-3.5 py-2.5">
                    <span className="h-1.5 w-1.5 bg-asrt-accent" />
                    <span>Website operates independently of future ARC Discord bot</span>
                  </div>
                  <div className="flex items-center gap-2.5 border border-white/[0.07] bg-black/45 px-3.5 py-2.5">
                    <span className="h-1.5 w-1.5 bg-asrt-accent" />
                    <span>Optional Discord account linking for verified drivers</span>
                  </div>
                  <div className="flex items-center gap-2.5 border border-white/[0.07] bg-black/45 px-3.5 py-2.5">
                    <span className="h-1.5 w-1.5 bg-asrt-accent" />
                    <span>Clean paddock standards for Indian &amp; global racers</span>
                  </div>
                </div>

                <div className="flex items-start gap-2 text-xs text-asrt-muted">
                  <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-asrt-accent" />
                  <span>
                    {c.community_visual_caption ||
                      "Temporary Community Visual Slot — Replaceable in Owner Media Library."}
                  </span>
                </div>
              </div>
            )}
          </div>
        </motion.div>
      </div>
    </section>
  );
}
