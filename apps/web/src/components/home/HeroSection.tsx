"use client";

import Link from "next/link";
import React, { useEffect, useState } from "react";
import { motion } from "framer-motion";
import { ArrowRight, CheckCircle2, ChevronDown, Flag, ShieldCheck, Users } from "lucide-react";

import { TelemetryHeroCanvas } from "@/components/canvas/TelemetryHeroCanvas";
import { usePlatformSession } from "@/components/layout/OwnerPreviewContext";
import { DiscordLogo, SteamLogo } from "@/components/ui/BrandLogos";
import { MOTORSPORT_EASE } from "@/lib/motion";
import type { BrandSettings, PageSection, VerifiedPlatformStats } from "@/types/platform";

interface HeroSectionProps {
  section: PageSection;
  brand: BrandSettings;
  verifiedStats: VerifiedPlatformStats;
  apiConnected: boolean;
  onExploreClick?: () => void;
}

export function HeroSection({
  section,
  brand,
  verifiedStats,
  apiConnected,
  onExploreClick,
}: HeroSectionProps) {
  const { effectiveAccessState, openAccountModal } = usePlatformSession();
  const [prefersReducedMotion, setPrefersReducedMotion] = useState(false);

  useEffect(() => {
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    setPrefersReducedMotion(mq.matches);
    const handler = (e: MediaQueryListEvent) => setPrefersReducedMotion(e.matches);
    mq.addEventListener("change", handler);
    return () => mq.removeEventListener("change", handler);
  }, []);

  const c = section.content_json as {
    eyebrow?: string;
    headline?: string;
    headline_accent?: string;
    subheadline?: string;
    primary_cta?: { label: string; href: string };
    secondary_cta?: { label: string; href: string };
    hero_media_type?: "telemetry" | "image" | "video";
    hero_image_url?: string;
    hero_mobile_image_url?: string;
    hero_video_url?: string;
    hero_video_poster_url?: string;
    placeholder_media_notice?: string;
  };

  const discordInviteUrl = brand.discord_invite_url?.trim() || "";
  const discordExternal = /^https:\/\/(discord\.gg|discord\.com\/invite|discordapp\.com\/invite)\//i.test(
    discordInviteUrl
  );

  const hasCustomVideo = c.hero_media_type === "video" && Boolean(c.hero_video_url);
  const hasCustomImage =
    (c.hero_media_type === "image" && Boolean(c.hero_image_url)) ||
    (hasCustomVideo && prefersReducedMotion && Boolean(c.hero_video_poster_url || c.hero_image_url));

  const fallbackImage = c.hero_image_url || c.hero_video_poster_url || "";
  const mobileImage = c.hero_mobile_image_url || fallbackImage;

  const activeMembersCount = verifiedStats.verified_active_members ?? 0;
  const isSignedInView = effectiveAccessState !== "guest";

  return (
    <section
      id="hero"
      aria-label="ASRT.co Driver Network Hero"
      className="relative isolate flex min-h-[calc(100vh-5rem)] items-center overflow-hidden border-b border-white/[0.08] bg-asrt-bg"
    >
      {/* CMS-Controlled Background Media: Video | Responsive Image | Three.js Telemetry */}
      {hasCustomVideo && !prefersReducedMotion ? (
        <video
          autoPlay
          muted
          loop
          playsInline
          preload="metadata"
          poster={c.hero_video_poster_url || c.hero_image_url || undefined}
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 h-full w-full object-cover opacity-55"
        >
          <source src={c.hero_video_url} type="video/mp4" />
        </video>
      ) : hasCustomImage && fallbackImage ? (
        <picture aria-hidden="true" className="pointer-events-none absolute inset-0 h-full w-full">
          {mobileImage && <source media="(max-width: 767px)" srcSet={mobileImage} />}
          <img
            src={fallbackImage}
            alt=""
            className="h-full w-full object-cover object-center opacity-50"
          />
        </picture>
      ) : (
        <TelemetryHeroCanvas />
      )}

      {/* Readability & Atmospheric Depth Scrims */}
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 bg-crimson-radial" />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-gradient-to-t from-asrt-bg via-asrt-bg/45 to-asrt-bg/75"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-gradient-to-r from-asrt-bg via-asrt-bg/85 to-transparent"
      />

      <div className="relative z-10 mx-auto w-full max-w-7xl px-4 py-12 sm:px-6 lg:px-8 lg:py-16">
        <div className="grid items-end gap-10 lg:grid-cols-12">
          {/* Primary Editorial Hero Column */}
          <div className="lg:col-span-8">
            <motion.div
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.45, ease: MOTORSPORT_EASE }}
              className="mb-5 inline-flex flex-wrap items-center gap-2.5 border border-white/10 bg-black/60 px-3.5 py-2 backdrop-blur-md"
            >
              <span className="inline-flex items-center gap-2 font-mono text-[10px] font-semibold uppercase tracking-[0.18em] text-asrt-accent sm:text-[11px]">
                <span className="h-2 w-2 shrink-0 rounded-full bg-asrt-accent" />
                ASRT.co · ASRT DRIVER NETWORK
              </span>
              <span className="h-3 w-px bg-white/15" />
              <span className="font-mono text-[10px] uppercase tracking-[0.16em] text-asrt-muted">
                {apiConnected ? "LIVE VERIFIED NETWORK" : "CMS READY"}
              </span>
            </motion.div>

            <motion.h1
              initial={{ opacity: 0, y: 18 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.6, delay: 0.06, ease: MOTORSPORT_EASE }}
              className="font-display text-5xl font-extrabold uppercase leading-[0.92] tracking-tight text-white sm:text-7xl lg:text-[5.25rem]"
            >
              <span className="block">{c.headline || "ENGINEERED FOR THE GRID."}</span>
              <span className="mt-1 block text-asrt-accent">
                {c.headline_accent || "BUILT FOR RACERS."}
              </span>
            </motion.h1>

            <motion.p
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.6, delay: 0.14, ease: MOTORSPORT_EASE }}
              className="mt-6 max-w-2xl text-base leading-relaxed text-asrt-muted sm:text-lg"
            >
              {c.subheadline}
            </motion.p>

            {/* Primary Four Homepage Actions: Explore ASRT, Know More About Sim Shepherds, Join ASRT Discord, Account */}
            <motion.div
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.55, delay: 0.2, ease: MOTORSPORT_EASE }}
              className="mt-8 flex flex-wrap items-center gap-3"
            >
              <a
                href="#asrt-tabs"
                onClick={() => onExploreClick?.()}
                className="asrt-panel-chamfer group inline-flex items-center gap-2 bg-asrt-accent px-5 py-3.5 font-mono text-xs font-semibold uppercase tracking-[0.15em] text-white transition-colors hover:bg-asrt-accentHover"
              >
                <span>{c.primary_cta?.label || "Explore ASRT"}</span>
                <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
              </a>

              <Link
                href="/sim-shepherds"
                className="inline-flex items-center gap-2 border border-white/20 bg-white/[0.04] px-5 py-3.5 font-mono text-xs font-semibold uppercase tracking-[0.14em] text-white transition-colors hover:border-asrt-accent hover:bg-white/[0.08]"
              >
                <Flag className="h-3.5 w-3.5 text-asrt-accent" />
                <span>Know More About Sim Shepherds</span>
              </Link>

              {discordExternal ? (
                <a
                  href={discordInviteUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-2 border border-[#5865F2]/60 bg-[#5865F2]/20 px-5 py-3.5 font-mono text-xs font-semibold uppercase tracking-[0.14em] text-white transition-colors hover:bg-[#5865F2]/40"
                >
                  <DiscordLogo className="h-4 w-4" />
                  <span>Join ASRT Discord</span>
                </a>
              ) : (
                <span className="inline-flex items-center border border-white/15 bg-black/50 px-4 py-3.5 font-mono text-xs uppercase tracking-[0.14em] text-asrt-muted">
                  ASRT Discord Invite Pending
                </span>
              )}

              {isSignedInView ? (
                <Link
                  href="/drivers/portal"
                  className="inline-flex items-center gap-2 border border-emerald-500/45 bg-emerald-500/15 px-5 py-3.5 font-mono text-xs font-semibold uppercase tracking-[0.14em] text-emerald-200 transition-colors hover:bg-emerald-500/25"
                >
                  <CheckCircle2 className="h-4 w-4 text-emerald-400" />
                  <span>Account</span>
                </Link>
              ) : (
                <button
                  type="button"
                  onClick={openAccountModal}
                  className="inline-flex items-center gap-2 border border-white/15 bg-[#171a21] px-5 py-3.5 font-mono text-xs font-semibold uppercase tracking-[0.14em] text-white transition-colors hover:border-asrt-accent hover:bg-black/80"
                >
                  <SteamLogo className="h-4 w-4 text-white" />
                  <span>Account</span>
                </button>
              )}
            </motion.div>
          </div>

          {/* Right Panel: Genuine Active Members Telemetry Card (Replaces old 3-sim Active Disciplines tiles) */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.65, delay: 0.24, ease: MOTORSPORT_EASE }}
            className="lg:col-span-4"
          >
            <div className="asrt-panel asrt-panel-chamfer p-6 backdrop-blur-md">
              <div className="flex items-center justify-between border-b border-white/[0.08] pb-4">
                <div className="flex items-center gap-2 font-mono text-[11px] uppercase tracking-[0.2em] text-white">
                  <Users className="h-3.5 w-3.5 text-asrt-accent" />
                  <span>Active Members</span>
                </div>
                <span className="border border-emerald-500/35 bg-emerald-500/10 px-2 py-0.5 font-mono text-[9px] uppercase tracking-wider text-emerald-300">
                  Verified Data Only
                </span>
              </div>

              <div className="mt-4">
                <p className="font-display text-5xl font-extrabold leading-none text-white">
                  {activeMembersCount}
                </p>
                <p className="mt-1.5 font-mono text-[11px] uppercase tracking-[0.16em] text-asrt-muted">
                  {activeMembersCount === 0
                    ? "Verified Active Members · Onboarding Open"
                    : "Verified Steam + ASRT Discord Members"}
                </p>
              </div>

              <div className="mt-5 grid grid-cols-2 gap-2.5">
                <div className="border border-white/[0.07] bg-black/40 p-3">
                  <p className="font-mono text-[9px] uppercase tracking-wider text-asrt-muted">
                    Published Drivers
                  </p>
                  <p className="mt-1 font-display text-2xl font-bold text-white">
                    {verifiedStats.published_drivers}
                  </p>
                </div>
                <div className="border border-white/[0.07] bg-black/40 p-3">
                  <p className="font-mono text-[9px] uppercase tracking-wider text-asrt-muted">
                    Sim Shepherds
                  </p>
                  <p className="mt-1 font-display text-2xl font-bold text-white">
                    {verifiedStats.published_sim_shepherds}
                  </p>
                </div>
              </div>

              <div className="mt-4 border-t border-white/[0.08] pt-4">
                <p className="font-mono text-[9px] uppercase tracking-[0.18em] text-asrt-muted">
                  4 Official Network Simulators
                </p>
                <div className="mt-2 flex flex-wrap gap-1.5">
                  {["ACC", "LMU", "iRacing", "Assetto Corsa"].map((label) => (
                    <span
                      key={label}
                      className="border border-white/10 bg-black/45 px-2 py-0.5 font-mono text-[10px] uppercase text-asrt-text"
                    >
                      {label}
                    </span>
                  ))}
                </div>
              </div>

              <div className="mt-4 flex items-start gap-2 border-t border-white/[0.08] pt-3.5 text-[11px] leading-relaxed text-asrt-muted">
                <ShieldCheck className="mt-0.5 h-3.5 w-3.5 shrink-0 text-asrt-accent" />
                <span>
                  Counts reflect genuine verified accounts only — zero fabricated profiles or
                  simulated member totals.
                </span>
              </div>
            </div>
          </motion.div>
        </div>

        {/* Bottom One-Screen Telemetry Bar */}
        <div className="mt-10 flex items-center justify-between border-t border-white/[0.07] pt-5">
          <div className="flex flex-wrap items-center gap-x-5 gap-y-2 font-mono text-[10px] uppercase tracking-[0.18em] text-asrt-muted">
            <span>ASRT.co DRIVER NETWORK</span>
            <span className="hidden text-white/20 sm:inline">/</span>
            <span>STEAM OPENID + DISCORD VERIFIED</span>
            <span className="hidden text-white/20 sm:inline">/</span>
            <span>INDIA &amp; INTERNATIONAL GRID</span>
          </div>

          <a
            href="#asrt-tabs"
            onClick={() => onExploreClick?.()}
            className="inline-flex items-center gap-1.5 font-mono text-[10px] uppercase tracking-[0.18em] text-asrt-muted transition-colors hover:text-white"
          >
            <span className="hidden sm:inline">Explore Sections</span>
            <ChevronDown className="h-4 w-4 text-asrt-accent" />
          </a>
        </div>
      </div>
    </section>
  );
}
