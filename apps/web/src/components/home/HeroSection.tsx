"use client";

import Link from "next/link";
import React, { useEffect, useState } from "react";
import { motion } from "framer-motion";
import { ArrowRight, CheckCircle2, ChevronDown, Flag, ShieldCheck, Users } from "lucide-react";

import { TelemetryHeroCanvas } from "@/components/canvas/TelemetryHeroCanvas";
import { usePlatformSession } from "@/components/layout/OwnerPreviewContext";
import { DiscordLogo, SteamLogo } from "@/components/ui/BrandLogos";
import { resolveMediaUrl } from "@/lib/api";
import { MOTORSPORT_EASE } from "@/lib/motion";
import type { BrandSettings, PageSection, VerifiedPlatformStats } from "@/types/platform";

interface HeroSectionProps {
  section: PageSection;
  brand: BrandSettings;
  verifiedStats: VerifiedPlatformStats;
  apiConnected: boolean;
  onExploreClick?: () => void;
}

interface PublishedBannerConfig {
  image_url: string;
  focal_x?: number;
  focal_y?: number;
  zoom?: number;
  overlay_opacity?: number;
  alt_text?: string;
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
    banner_published?: PublishedBannerConfig | null;
  };

  const discordInviteUrl = brand.discord_invite_url?.trim() || "";
  const discordExternal =
    /^https:\/\/(discord\.gg|discord\.com\/invite|discordapp\.com\/invite)\//i.test(
      discordInviteUrl
    );

  // Published Owner-managed banner takes priority when present; draft banner is NEVER exposed publicly
  const publishedBanner =
    c.banner_published && c.banner_published.image_url ? c.banner_published : null;

  const hasCustomVideo = !publishedBanner && c.hero_media_type === "video" && Boolean(c.hero_video_url);
  const hasCustomImage =
    !publishedBanner &&
    ((c.hero_media_type === "image" && Boolean(c.hero_image_url)) ||
      (hasCustomVideo &&
        prefersReducedMotion &&
        Boolean(c.hero_video_poster_url || c.hero_image_url)));

  const fallbackImage = resolveMediaUrl(c.hero_image_url || c.hero_video_poster_url || "");
  const mobileImage = resolveMediaUrl(c.hero_mobile_image_url) || fallbackImage;

  // Enforce the approved ASRT headline & supporting copy hierarchy
  const rawHeadline = (c.headline || "").trim();
  const displayHeadline =
    !rawHeadline || rawHeadline.toUpperCase() === "ENGINEERED FOR THE GRID."
      ? "ONE TEAM, ONE TERRITORY"
      : rawHeadline;
  const displaySubheadline =
    (c.subheadline || "").trim() &&
    !(c.subheadline || "").includes("ASRT brings Indian and international sim racers")
      ? (c.subheadline || "").trim()
      : "Engineered for the grid. Built for the racers.";

  const activeMembersCount = verifiedStats.verified_active_members ?? 0;
  const isSignedInView = effectiveAccessState !== "guest";

  const bannerScrimOpacity =
    publishedBanner && typeof publishedBanner.overlay_opacity === "number"
      ? Math.max(0.25, Math.min(0.88, publishedBanner.overlay_opacity))
      : 0.62;

  return (
    <section
      id="hero"
      aria-label="ASRT.co Driver Network Hero"
      className="relative isolate flex min-h-[calc(100vh-4.65rem)] flex-col justify-between overflow-hidden border-b border-white/[0.08] bg-asrt-bg"
    >
      {/* Background Stage: Published Owner Banner | Video | Image | Telemetry Canvas */}
      {publishedBanner ? (
        <div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden">
          <img
            src={resolveMediaUrl(publishedBanner.image_url)}
            alt={publishedBanner.alt_text || "ASRT Official Homepage Banner"}
            style={{
              objectPosition: `${publishedBanner.focal_x ?? 50}% ${publishedBanner.focal_y ?? 50}%`,
              transform: `scale(${publishedBanner.zoom ?? 1})`,
            }}
            className="h-full w-full object-cover transition-transform duration-500"
          />
          <div
            className="absolute inset-0 bg-[#07080A]"
            style={{ opacity: bannerScrimOpacity }}
          />
        </div>
      ) : hasCustomVideo && !prefersReducedMotion ? (
        <video
          autoPlay
          muted
          loop
          playsInline
          preload="metadata"
          poster={resolveMediaUrl(c.hero_video_poster_url || c.hero_image_url) || undefined}
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 h-full w-full object-cover opacity-50"
        >
          <source src={resolveMediaUrl(c.hero_video_url)} type="video/mp4" />
        </video>
      ) : hasCustomImage && fallbackImage ? (
        <picture aria-hidden="true" className="pointer-events-none absolute inset-0 h-full w-full">
          {mobileImage && <source media="(max-width: 767px)" srcSet={mobileImage} />}
          <img
            src={fallbackImage}
            alt=""
            className="h-full w-full object-cover object-center opacity-45"
          />
        </picture>
      ) : (
        <TelemetryHeroCanvas />
      )}

      {/* Controlled Cinematic Depth Lighting */}
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 bg-gold-radial" />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-gradient-to-b from-asrt-bg/75 via-asrt-bg/35 to-asrt-bg"
      />

      {/* Centered Editorial Hero Stage */}
      <div className="relative z-10 mx-auto flex w-full max-w-6xl flex-1 flex-col items-center justify-center px-4 pb-10 pt-16 text-center sm:px-6 lg:px-8 lg:pt-20">
        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.42, ease: MOTORSPORT_EASE }}
          className="mb-6 inline-flex items-center gap-2.5 whitespace-nowrap border border-asrt-gold/30 bg-black/55 px-3.5 py-1.5 backdrop-blur-md"
        >
          <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-asrt-gold" />
          <span className="font-mono text-[10px] font-semibold uppercase tracking-[0.22em] text-asrt-goldLight">
            ASRT.co · Driver Network
          </span>
          <span className="hidden h-3 w-px bg-white/15 sm:inline-block" />
          <span className="hidden font-mono text-[10px] uppercase tracking-[0.18em] text-asrt-muted sm:inline">
            {apiConnected ? "Live Network" : "Standby"}
          </span>
        </motion.div>

        {/* Dominant Centered Headline: ONE TEAM, ONE TERRITORY */}
        <motion.h1
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.56, delay: 0.06, ease: MOTORSPORT_EASE }}
          className="max-w-5xl font-display text-5xl font-extrabold uppercase leading-[0.94] tracking-[0.025em] text-white sm:text-7xl lg:text-[5.8rem]"
        >
          {displayHeadline}
        </motion.h1>

        {/* Gold Precision Hairline Accent */}
        <motion.div
          initial={{ opacity: 0, scaleX: 0.4 }}
          animate={{ opacity: 1, scaleX: 1 }}
          transition={{ duration: 0.52, delay: 0.12, ease: MOTORSPORT_EASE }}
          className="asrt-gold-hairline mt-6 h-[1px] w-40 sm:w-56"
        />

        {/* Smaller Refined Supporting Copy */}
        <motion.p
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.54, delay: 0.16, ease: MOTORSPORT_EASE }}
          className="mt-5 max-w-xl text-base font-normal tracking-wide text-asrt-text/80 sm:text-lg"
        >
          {displaySubheadline}
        </motion.p>

        {/* Four Preserved Core Homepage Actions — Balanced Single Row on Desktop */}
        <motion.div
          initial={{ opacity: 0, y: 14 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.52, delay: 0.22, ease: MOTORSPORT_EASE }}
          className="mt-9 flex w-full max-w-5xl flex-wrap items-center justify-center gap-3"
        >
          <a
            href="#explore-asrt"
            onClick={() => onExploreClick?.()}
            className="asrt-panel-chamfer group inline-flex items-center justify-center gap-2.5 bg-asrt-accent px-6 py-3.5 font-mono text-[11px] font-semibold uppercase tracking-[0.16em] text-white transition-all hover:bg-asrt-accentHover active:scale-[0.985]"
          >
            <span>{c.primary_cta?.label || "Explore ASRT"}</span>
            <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-1" />
          </a>

          <Link
            href="/sim-shepherds"
            className="inline-flex items-center justify-center gap-2 border border-asrt-gold/45 bg-asrt-gold/[0.08] px-5 py-3.5 font-mono text-[11px] font-semibold uppercase tracking-[0.14em] text-asrt-goldLight transition-all hover:border-asrt-gold hover:bg-asrt-gold/15 hover:text-white active:scale-[0.985]"
          >
            <Flag className="h-3.5 w-3.5 text-asrt-gold" />
            <span>Know More About Sim Shepherds</span>
          </Link>

          {discordExternal ? (
            <a
              href={discordInviteUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center justify-center gap-2 border border-[#5865F2]/55 bg-[#5865F2]/16 px-5 py-3.5 font-mono text-[11px] font-semibold uppercase tracking-[0.14em] text-white transition-all hover:bg-[#5865F2]/30 active:scale-[0.985]"
            >
              <DiscordLogo className="h-4 w-4 text-[#B9C2FF]" />
              <span>Join ASRT Discord</span>
            </a>
          ) : (
            <span className="inline-flex items-center border border-white/12 bg-black/50 px-4 py-3.5 font-mono text-[11px] uppercase tracking-[0.14em] text-asrt-muted">
              Discord Invite Pending
            </span>
          )}

          {isSignedInView ? (
            <Link
              href="/drivers/portal"
              className="inline-flex items-center justify-center gap-2 border border-emerald-500/45 bg-emerald-500/12 px-5 py-3.5 font-mono text-[11px] font-semibold uppercase tracking-[0.14em] text-emerald-200 transition-all hover:bg-emerald-500/22 active:scale-[0.985]"
            >
              <CheckCircle2 className="h-4 w-4 text-emerald-400" />
              <span>Account</span>
            </Link>
          ) : (
            <button
              type="button"
              onClick={openAccountModal}
              className="inline-flex items-center justify-center gap-2 border border-white/14 bg-white/[0.04] px-5 py-3.5 font-mono text-[11px] font-semibold uppercase tracking-[0.14em] text-white transition-all hover:border-asrt-gold/50 hover:bg-white/[0.08] active:scale-[0.985]"
            >
              <SteamLogo className="h-4 w-4 text-asrt-goldLight" />
              <span>Account</span>
            </button>
          )}
        </motion.div>
      </div>

      {/* Refined Motorsport Active Members Paddock Strip (Genuine Verified Data Only) */}
      <motion.div
        initial={{ opacity: 0, y: 16 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.6, delay: 0.28, ease: MOTORSPORT_EASE }}
        className="relative z-10 border-t border-white/[0.08] bg-[#090B10]/90 backdrop-blur-md"
      >
        <div className="mx-auto max-w-7xl px-4 py-6 sm:px-6 lg:px-8">
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-12 lg:items-center">
            {/* Active Members Primary Readout */}
            <div className="flex items-center gap-4 lg:col-span-4 lg:border-r lg:border-white/[0.08] lg:pr-6">
              <div className="flex h-11 w-11 shrink-0 items-center justify-center border border-asrt-gold/35 bg-asrt-gold/10 text-asrt-goldLight">
                <Users className="h-5 w-5" />
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <span className="font-mono text-[10px] uppercase tracking-[0.2em] text-asrt-goldLight">
                    Active Members
                  </span>
                  <span className="border border-emerald-500/30 bg-emerald-500/10 px-1.5 py-0.5 font-mono text-[9px] uppercase tracking-wider text-emerald-300">
                    Verified Only
                  </span>
                </div>
                <div className="mt-1 flex items-baseline gap-2.5">
                  <span className="font-display text-3xl font-extrabold leading-none text-white">
                    {activeMembersCount}
                  </span>
                  <span className="text-xs text-asrt-muted">
                    {activeMembersCount === 0
                      ? "Onboarding open · Steam + Discord verified"
                      : "Verified Steam + ASRT Discord members"}
                  </span>
                </div>
              </div>
            </div>

            {/* Verified Network Breakdown */}
            <div className="grid grid-cols-2 gap-4 lg:col-span-4 lg:border-r lg:border-white/[0.08] lg:px-6">
              <div>
                <p className="font-mono text-[10px] uppercase tracking-[0.18em] text-asrt-muted">
                  Published Drivers
                </p>
                <p className="mt-1 font-display text-2xl font-bold leading-none text-white">
                  {verifiedStats.published_drivers}
                </p>
              </div>
              <div>
                <p className="font-mono text-[10px] uppercase tracking-[0.18em] text-asrt-muted">
                  Sim Shepherds
                </p>
                <p className="mt-1 font-display text-2xl font-bold leading-none text-white">
                  {verifiedStats.published_sim_shepherds}
                </p>
              </div>
            </div>

            {/* Official Network Simulators + Explore Jump */}
            <div className="flex flex-wrap items-center justify-between gap-3 sm:col-span-2 lg:col-span-4 lg:pl-4">
              <div>
                <p className="flex items-center gap-1.5 font-mono text-[10px] uppercase tracking-[0.18em] text-asrt-muted">
                  <ShieldCheck className="h-3 w-3 text-asrt-gold" />
                  <span>Supported Network Simulators</span>
                </p>
                <div className="mt-2 flex flex-wrap gap-1.5">
                  {["ACC", "LMU", "iRacing", "Original AC"].map((sim) => (
                    <span
                      key={sim}
                      className="border border-white/10 bg-black/50 px-2 py-0.5 font-mono text-[10px] uppercase tracking-wider text-asrt-text"
                    >
                      {sim}
                    </span>
                  ))}
                </div>
              </div>
              <a
                href="#explore-asrt"
                onClick={() => onExploreClick?.()}
                aria-label="Scroll to Explore ASRT section"
                className="inline-flex h-9 w-9 items-center justify-center border border-white/12 text-asrt-muted transition-colors hover:border-asrt-gold/60 hover:text-asrt-goldLight"
              >
                <ChevronDown className="h-4 w-4" />
              </a>
            </div>
          </div>
        </div>
      </motion.div>
    </section>
  );
}
