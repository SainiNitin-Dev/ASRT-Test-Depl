"use client";

import Link from "next/link";
import React, { useEffect, useState } from "react";
import { useReducedMotion } from "framer-motion";
import { ArrowRight, ArrowUpRight, Pause, Play } from "lucide-react";

import { fetchDiscordCommunityStats, resolveMediaUrl, type DiscordCommunityStats } from "@/lib/api";
import type { BrandSettings, PageSection } from "@/types/platform";

interface HeroSectionProps {
  section: Pick<PageSection, "content_json">;
  activeMembers?: number;
  brand?: Pick<BrandSettings, "discord_invite_url">;
  preview?: {
    viewport: "desktop" | "tablet" | "mobile";
    banner: Omit<PublishedBannerConfig, "image_url"> & { image_url?: string };
    onSetFocalPoint?: (x: number, y: number) => void;
  };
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

export function HeroSection({ section, brand, preview, activeMembers }: HeroSectionProps) {
  const isPreview = Boolean(preview);
  const reduceMotion = useReducedMotion();
  const [videoPaused, setVideoPaused] = useState(false);
  const [discordStats, setDiscordStats] = useState<DiscordCommunityStats | null>(null);
  const [statsAttempt, setStatsAttempt] = useState(0);

  useEffect(() => {
    if (isPreview) return;
    let active = true;
    setDiscordStats(null);
    fetchDiscordCommunityStats().then((stats) => {
      if (active) setDiscordStats(stats);
    });
    return () => { active = false; };
  }, [isPreview, statsAttempt]);

  const c = section.content_json as {
    headline?: string;
    subheadline?: string;
    race_label?: string;
    explore_label?: string;
    division_label?: string;
    invite_label?: string;
    member_count?: boolean;
    destinations?: boolean;
    primary_cta?: { label: string; href: string };
    hero_media_type?: "telemetry" | "image" | "video";
    hero_image_url?: string;
    hero_mobile_image_url?: string;
    hero_video_url?: string;
    hero_video_poster_url?: string;
    banner_published?: PublishedBannerConfig | null;
  };

  const publishedBanner = c.banner_published?.image_url ? c.banner_published : null;
  const banner = preview?.banner ?? publishedBanner;
  const poster = resolveMediaUrl(c.hero_video_poster_url) || DEFAULT_HERO_PHOTO;
  const hasCustomVideo = !isPreview && !publishedBanner && c.hero_media_type === "video" && Boolean(c.hero_video_url);
  const desktopImage = banner?.image_url
    ? resolveMediaUrl(banner.image_url)
    : c.hero_media_type === "image" && c.hero_image_url
      ? resolveMediaUrl(c.hero_image_url)
      : c.hero_media_type === "video" ? poster : DEFAULT_HERO_PHOTO;
  const mobileImage = banner?.mobile_image_url
    ? resolveMediaUrl(banner.mobile_image_url)
    : resolveMediaUrl(c.hero_mobile_image_url) || desktopImage;
  const overlayOpacity = typeof banner?.overlay_opacity === "number"
    ? Math.max(0.2, Math.min(0.85, banner.overlay_opacity))
    : 0;
  const rawHeadline = (c.headline || "").trim();
  const heading = !rawHeadline || rawHeadline.toUpperCase() === "ENGINEERED FOR THE GRID."
    ? "One team, one territory"
    : rawHeadline === "ONE TEAM, ONE TERRITORY" ? "One team, one territory" : rawHeadline;
  const subheading = c.subheadline?.trim() && !c.subheadline.includes("ASRT brings Indian and international sim racers")
    ? c.subheadline.trim()
    : "Engineered for the grid. Built for the racers.";
  const exploreLabel = c.explore_label || c.primary_cta?.label?.trim();
  const discordInviteUrl = brand?.discord_invite_url?.trim() || "";
  const hasDiscordInvite = /^https:\/\/(discord\.gg|discord\.com\/invite|discordapp\.com\/invite)\//i.test(discordInviteUrl);
  const Headline = isPreview ? "h2" : "h1";
  const Action = isPreview ? "span" : "a";
  const stacked = preview?.viewport === "mobile";
  const previewButton = isPreview ? " !min-h-0 !px-2 !py-1.5 !text-xs" : "";
  const imageStyle = {
    objectPosition: `${banner?.focal_x ?? 68}% ${banner?.focal_y ?? 52}%`,
    transform: `scale(${banner?.zoom ?? 1})`,
  };
  const setFocalPoint = preview?.onSetFocalPoint;

  return (
    <section
      id={isPreview ? undefined : "hero"}
      aria-label="ASRT Sim Racing Community"
      className={isPreview ? "flex h-full min-h-0 flex-col overflow-hidden bg-asrt-bg" : "border-b border-white/10 bg-asrt-bg pt-[72px]"}
    >
      <div className={`mx-auto grid w-full max-w-7xl ${
        isPreview
          ? `min-h-0 flex-1 ${stacked ? "grid-rows-[minmax(0,auto)_minmax(96px,1fr)]" : "grid-cols-[5fr_7fr]"}`
          : "gap-6 px-4 pb-8 pt-8 sm:px-8 md:grid-cols-[5fr_7fr] md:items-stretch md:gap-8 md:py-12 lg:gap-12"
      }`}>
        <div className={isPreview ? "max-h-full min-h-0 self-center overflow-y-auto px-[4cqw] py-[3cqw]" : "self-center pb-2 md:py-8"}>
          <p className="asrt-eyebrow">ASRT Sim Racing Community</p>
          <Headline className={`asrt-display-hero ${
            isPreview ? "mt-2 break-words text-[clamp(1.25rem,6cqw,4.5rem)]" : "mt-4 text-[clamp(3rem,6.25vw,5.5rem)]"
          }`}>
            {heading}
          </Headline>
          <p className={`asrt-lead ${isPreview ? "mt-2 text-[clamp(0.75rem,2cqw,1rem)]" : "mt-4 max-w-sm"}`}>
            {subheading}
          </p>

          <div className={`flex flex-wrap items-center gap-2 ${isPreview ? "mt-3" : "mt-6 sm:gap-3"}`}>
            <Action href={isPreview ? undefined : "/racing"} className={"asrt-button asrt-button--primary" + previewButton}>
              {c.race_label || "Find a race"} <ArrowRight aria-hidden="true" className="size-4" />
            </Action>
            {c.destinations !== false && (
              <Action href={isPreview ? undefined : "#explore-asrt"} className={"asrt-button asrt-button--secondary" + previewButton}>
                {exploreLabel && exploreLabel.toLowerCase() !== "find a race" ? exploreLabel : "Explore ASRT"}
              </Action>
            )}
          </div>
          <Action href={isPreview ? undefined : "/sim-shepherds"}
            className={"asrt-link inline-flex items-center gap-2 " + (isPreview ? "mt-2 text-xs" : "mt-4 text-sm")}>
            {c.division_label || "Know more about Sim Shepherds"} <ArrowUpRight aria-hidden="true" className="size-4" />
          </Action>
        </div>

        <div
          onClick={setFocalPoint ? (event) => {
            const bounds = event.currentTarget.getBoundingClientRect();
            if (!bounds.width || !bounds.height) return;
            const position = (offset: number, size: number) => Math.round(Math.max(0, Math.min(100, offset / size * 100)));
            setFocalPoint(position(event.clientX - bounds.left, bounds.width), position(event.clientY - bounds.top, bounds.height));
          } : undefined}
          className={`relative isolate overflow-hidden bg-asrt-surface ${setFocalPoint ? "cursor-crosshair" : ""} ${
          isPreview ? "min-h-0" : "aspect-[4/3] min-h-56 rounded-xl md:aspect-auto md:min-h-[480px]"
        }`}>
          {hasCustomVideo && reduceMotion === false && !videoPaused ? (
            <video autoPlay muted loop playsInline preload="metadata" poster={poster} aria-hidden="true"
              className="absolute inset-0 size-full object-cover">
              <source src={resolveMediaUrl(c.hero_video_url)} type="video/mp4" />
            </video>
          ) : (
            <picture className="absolute inset-0 block">
              {!isPreview && mobileImage !== desktopImage && (
                <source media="(max-width: 767px)" srcSet={mobileImage} />
              )}
              <img src={stacked ? mobileImage : desktopImage}
                alt={banner?.alt_text || (desktopImage === DEFAULT_HERO_PHOTO ? "ASRT GT3 car and driver on a twilight circuit" : "ASRT race banner")}
                style={imageStyle} className="size-full object-cover" />
            </picture>
          )}
          {overlayOpacity > 0 && <div aria-hidden="true" className="pointer-events-none absolute inset-0 bg-black" style={{ opacity: overlayOpacity }} />}
          {setFocalPoint && (
            <span aria-hidden="true" className="pointer-events-none absolute z-10 size-5 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-white ring-1 ring-black"
              style={{ left: `${banner?.focal_x ?? 68}%`, top: `${banner?.focal_y ?? 52}%` }} />
          )}
          {hasCustomVideo && reduceMotion === false && (
            <button type="button" className="asrt-button asrt-button--secondary absolute bottom-3 right-3"
              onClick={() => setVideoPaused(!videoPaused)}>
              {videoPaused ? <Play aria-hidden="true" className="size-4" /> : <Pause aria-hidden="true" className="size-4" />}
              {videoPaused ? "Play video" : "Pause video"}
            </button>
          )}
        </div>
      </div>

      {!isPreview && (
        <div className="border-t border-white/10 bg-asrt-surface">
          <div className="mx-auto grid max-w-7xl grid-cols-2 items-start gap-x-4 gap-y-5 px-4 py-5 sm:px-8 md:grid-cols-4 md:items-center">
            <div>
              <DiscordStat label="Discord members" value={discordStats?.total_members} loading={discordStats === null} />
              {discordStats?.available === false && (
                <button type="button" className="asrt-link min-h-8 text-sm" onClick={() => { setDiscordStats(null); setStatsAttempt(attempt => attempt + 1); }}>
                  Retry Discord status
                </button>
              )}
            </div>
            <DiscordStat label="Online now" value={discordStats?.online_members} loading={discordStats === null} />
            <div>
              <p className="asrt-meta">{c.member_count === false ? "Sim racing titles" : "Active ASRT members"}</p>
              <p className="mt-1 text-sm tabular-nums">
                {c.member_count === false ? "ACC · LMU · iRacing · AC" : activeMembers ?? "Unavailable"}
              </p>
            </div>
            <div className="md:justify-self-end">
              {hasDiscordInvite ? (
                <a href={discordInviteUrl} target="_blank" rel="noopener noreferrer" className="asrt-button asrt-button--secondary">
                  {c.invite_label || "Join ASRT Discord"} <ArrowUpRight aria-hidden="true" className="size-4" />
                </a>
              ) : <p className="asrt-meta">Discord invite unavailable</p>}
            </div>
          </div>
        </div>
      )}
    </section>
  );
}

function DiscordStat({ label, value, loading }: { label: string; value?: number | null; loading: boolean }) {
  return (
    <div>
      <p className="asrt-meta">{label}</p>
      {loading ? (
        <div role="status" className="mt-2 h-3 w-12 rounded bg-asrt-elevated">
          <span className="sr-only">Loading {label.toLowerCase()}</span>
        </div>
      ) : <p className="mt-1 text-sm tabular-nums">{value ?? "Unavailable"}</p>}
    </div>
  );
}
