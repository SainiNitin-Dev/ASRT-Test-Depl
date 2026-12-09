"use client";

import Link from "next/link";
import React, { useEffect, useState } from "react";
import { motion } from "framer-motion";
import { ArrowRight, ArrowUpRight, UserCheck } from "lucide-react";

import { usePlatformSession } from "@/components/layout/OwnerPreviewContext";
import { SteamLogo } from "@/components/ui/BrandLogos";
import { resolveMediaUrl } from "@/lib/api";
import { MOTORSPORT_EASE } from "@/lib/motion";
import type { BrandSettings, PageSection, VerifiedPlatformStats } from "@/types/platform";

interface HeroSectionProps {
  section: PageSection;
  brand: BrandSettings;
  verifiedStats: VerifiedPlatformStats;
  apiConnected: boolean;
}

interface PublishedBannerConfig {
  image_url: string;
  mobile_image_url?: string;
  focal_x?: number;
  focal_y?: number;
  zoom?: number;
  overlay_opacity?: number;
  alt_text?: string;
}

const DEFAULT_HERO_PHOTO = "/images/asrt-hero-gt3.jpg";

/**
 * Full-bleed Editorial International Motorsport Hero:
 * - Real high-impact GT3 night endurance photography by default (zero empty black void or cheap wireframe grids).
 * - Fully controllable from Owner Admin Hero Visual Studio (Desktop + optional separate Mobile image, focal point, zoom, overlay strength).
 * - Clean asymmetric left editorial composition so the race car breathes vividly on the right.
 * - Keeps ONLY the essential actions (Explore ASRT, Know More About Sim Shepherds, Account/Driver Portal — no repeated Discord spam).
 */
export function HeroSection({ section, verifiedStats }: HeroSectionProps) {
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
    headline?: string;
    subheadline?: string;
    primary_cta?: { label: string; href: string };
    hero_media_type?: "telemetry" | "image" | "video";
    hero_image_url?: string;
    hero_mobile_image_url?: string;
    hero_video_url?: string;
    hero_video_poster_url?: string;
    banner_published?: PublishedBannerConfig | null;
  };

  const publishedBanner =
    c.banner_published && c.banner_published.image_url ? c.banner_published : null;

  const hasCustomVideo =
    !publishedBanner && c.hero_media_type === "video" && Boolean(c.hero_video_url);

  const desktopImage = publishedBanner
    ? resolveMediaUrl(publishedBanner.image_url)
    : c.hero_media_type === "image" && c.hero_image_url
      ? resolveMediaUrl(c.hero_image_url)
      : DEFAULT_HERO_PHOTO;

  const mobileImage = publishedBanner?.mobile_image_url
    ? resolveMediaUrl(publishedBanner.mobile_image_url)
    : c.hero_mobile_image_url
      ? resolveMediaUrl(c.hero_mobile_image_url)
      : desktopImage;

  const focalX = publishedBanner?.focal_x ?? 68;
  const focalY = publishedBanner?.focal_y ?? 54;
  const zoom = publishedBanner?.zoom ?? 1;
  const overlayOpacity =
    publishedBanner && typeof publishedBanner.overlay_opacity === "number"
      ? Math.max(0.2, Math.min(0.85, publishedBanner.overlay_opacity))
      : 0.42;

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
  const isSignedIn = effectiveAccessState !== "guest";

  return (
    <section
      id="hero"
      aria-label="ASRT Hero"
      className="relative isolate flex min-h-[92vh] flex-col justify-between overflow-hidden bg-[#07080A] pt-[72px]"
    >
      {/* Full-Bleed Motorsport Photography / Video Background */}
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden">
        {hasCustomVideo && !prefersReducedMotion ? (
          <video
            autoPlay
            muted
            loop
            playsInline
            preload="metadata"
            poster={resolveMediaUrl(c.hero_video_poster_url) || DEFAULT_HERO_PHOTO}
            className="h-full w-full object-cover"
          >
            <source src={resolveMediaUrl(c.hero_video_url)} type="video/mp4" />
          </video>
        ) : (
          <picture className="block h-full w-full">
            {mobileImage !== desktopImage && (
              <source media="(max-width: 767px)" srcSet={mobileImage} />
            )}
            <img
              src={desktopImage}
              alt={publishedBanner?.alt_text || "ASRT Official Homepage Banner"}
              style={{
                objectPosition: `${focalX}% ${focalY}%`,
                transform: `scale(${zoom})`,
              }}
              className="h-full w-full object-cover transition-transform duration-700"
            />
          </picture>
        )}

        {/* Controlled Editorial Readability Scrim — preserves vivid motorsport car on right */}
        <div
          className="absolute inset-0 bg-[#07080A]"
          style={{ opacity: overlayOpacity }}
        />
        <div className="absolute inset-0 bg-gradient-to-r from-[#07080A]/92 via-[#07080A]/55 to-transparent" />
        <div className="absolute inset-0 bg-gradient-to-t from-[#07080A] via-transparent to-[#07080A]/45" />
      </div>

      {/* Left-Aligned Editorial Lockup */}
      <div className="relative z-10 mx-auto flex w-full max-w-7xl flex-1 items-center px-5 py-16 sm:px-8 lg:py-24">
        <div className="max-w-2xl">
          <motion.p
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.45, ease: MOTORSPORT_EASE }}
            className="flex items-center gap-3 text-[11px] font-semibold uppercase tracking-[0.28em] text-asrt-goldLight"
          >
            <span className="h-[1px] w-8 bg-asrt-gold" />
            <span>International Sim Racing Network</span>
          </motion.p>

          <motion.h1
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.55, delay: 0.06, ease: MOTORSPORT_EASE }}
            className="mt-5 font-display text-5xl font-extrabold uppercase leading-[0.92] tracking-[0.015em] text-white sm:text-7xl lg:text-[5.6rem]"
          >
            {displayHeadline}
          </motion.h1>

          <motion.p
            initial={{ opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.55, delay: 0.14, ease: MOTORSPORT_EASE }}
            className="mt-5 max-w-lg text-base font-normal leading-relaxed text-white/80 sm:text-xl"
          >
            {displaySubheadline}
          </motion.p>

          {/* Clean, Uncluttered Essential Hero Actions */}
          <motion.div
            initial={{ opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.55, delay: 0.2, ease: MOTORSPORT_EASE }}
            className="mt-9 flex flex-wrap items-center gap-4"
          >
            <a
              href="#explore-asrt"
              className="group inline-flex items-center gap-3 bg-asrt-accent px-7 py-4 text-xs font-semibold uppercase tracking-[0.16em] text-white transition-all hover:bg-asrt-accentHover active:scale-[0.985]"
            >
              <span>{c.primary_cta?.label || "Explore ASRT"}</span>
              <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
            </a>

            <Link
              href="/sim-shepherds"
              className="group inline-flex items-center gap-2.5 border border-white/25 bg-black/35 px-6 py-4 text-xs font-semibold uppercase tracking-[0.14em] text-white backdrop-blur-md transition-all hover:border-asrt-gold hover:bg-black/60 active:scale-[0.985]"
            >
              <span>Know More About Sim Shepherds</span>
              <ArrowUpRight className="h-4 w-4 text-asrt-goldLight transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5" />
            </Link>

            {isSignedIn ? (
              <Link
                href="/drivers/portal"
                className="inline-flex items-center gap-2 px-2 py-3 text-xs font-medium uppercase tracking-[0.14em] text-emerald-300 transition-colors hover:text-white"
              >
                <UserCheck className="h-4 w-4" />
                <span>Open Driver Portal</span>
              </Link>
            ) : (
              <button
                type="button"
                onClick={openAccountModal}
                className="inline-flex items-center gap-2 px-2 py-3 text-xs font-medium uppercase tracking-[0.14em] text-white/75 transition-colors hover:text-asrt-goldLight"
              >
                <SteamLogo className="h-4 w-4 text-asrt-goldLight" />
                <span>Account Sign In</span>
              </button>
            )}
          </motion.div>
        </div>
      </div>

      {/* Airy, Borderless Bottom Network Strip (Genuine DB Data Only) */}
      <motion.div
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.6, delay: 0.28, ease: MOTORSPORT_EASE }}
        className="relative z-10 border-t border-white/[0.08] bg-[#07080A]/75 backdrop-blur-md"
      >
        <div className="mx-auto grid max-w-7xl grid-cols-2 gap-6 px-5 py-6 sm:px-8 lg:grid-cols-4">
          <div>
            <p className="font-mono text-[10px] uppercase tracking-[0.22em] text-asrt-goldLight">
              Active Members
            </p>
            <div className="mt-1.5 flex items-baseline gap-2.5">
              <span className="font-display text-3xl font-bold leading-none text-white">
                {activeMembersCount}
              </span>
              <span className="text-xs text-white/55">
                {activeMembersCount === 0 ? "Onboarding open" : "Verified Steam + Discord"}
              </span>
            </div>
          </div>

          <div>
            <p className="font-mono text-[10px] uppercase tracking-[0.22em] text-white/50">
              Published Drivers
            </p>
            <p className="mt-1.5 font-display text-3xl font-bold leading-none text-white">
              {verifiedStats.published_drivers}
            </p>
          </div>

          <div>
            <p className="font-mono text-[10px] uppercase tracking-[0.22em] text-white/50">
              Sim Shepherds
            </p>
            <p className="mt-1.5 font-display text-3xl font-bold leading-none text-white">
              {verifiedStats.published_sim_shepherds}
            </p>
          </div>

          <div>
            <p className="font-mono text-[10px] uppercase tracking-[0.22em] text-white/50">
              Official Simulators
            </p>
            <p className="mt-2 text-xs font-medium tracking-wider text-white/85">
              ACC · LMU · iRacing · Original AC
            </p>
          </div>
        </div>
      </motion.div>
    </section>
  );
}
