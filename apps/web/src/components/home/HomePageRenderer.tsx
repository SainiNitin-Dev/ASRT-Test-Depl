"use client";

import React from "react";

import { AsrtIntroSection } from "@/components/home/AsrtIntroSection";
import { CommunityInvitationSection } from "@/components/home/CommunityInvitationSection";
import { FeaturedDriversSection } from "@/components/home/FeaturedDriversSection";
import { HeroSection } from "@/components/home/HeroSection";
import { LatestNewsSection } from "@/components/home/LatestNewsSection";
import { PartnersSponsorsSection } from "@/components/home/PartnersSponsorsSection";
import { PitStopPreviewSection } from "@/components/home/PitStopPreviewSection";
import { RacingHighlightsSection } from "@/components/home/RacingHighlightsSection";
import { SimShepherdsSection } from "@/components/home/SimShepherdsSection";
import type { HomePagePayload } from "@/types/platform";

interface HomePageRendererProps {
  payload: HomePagePayload;
  apiConnected: boolean;
}

/**
 * Renders Homepage sections strictly in CMS sort_order, honoring visibility flags,
 * and dynamically computes sequential SEC 01..NN telemetry labels.
 */
export function HomePageRenderer({ payload, apiConnected }: HomePageRendererProps) {
  const pitShopPublicEnabled = payload.brand.pit_shop_public_enabled !== false;
  const orderedSections = [...payload.page.sections]
    .filter((s) => s.is_visible && (pitShopPublicEnabled || s.section_type !== "pit_stop_preview"))
    .sort((a, b) => a.sort_order - b.sort_order);

  let nonHeroCounter = 0;

  return (
    <div>
      {orderedSections.map((section) => {
        const isHero = section.section_type === "cinematic_hero";
        if (!isHero) {
          nonHeroCounter += 1;
        }
        const sectorLabel = String(nonHeroCounter).padStart(2, "0");

        switch (section.section_type) {
          case "cinematic_hero":
            return (
              <HeroSection
                key={section.id}
                section={section}
                brand={payload.brand}
                apiConnected={apiConnected}
              />
            );
          case "asrt_introduction":
            return (
              <AsrtIntroSection
                key={section.id}
                section={section}
                verifiedStats={payload.verified_stats}
                sectorLabel={sectorLabel}
              />
            );
          case "sim_shepherds_intro":
            return (
              <SimShepherdsSection
                key={section.id}
                section={section}
                rosterCount={payload.sim_shepherds_count}
                teamDrivers={payload.featured_sim_shepherds}
                sectorLabel={sectorLabel}
              />
            );
          case "featured_drivers":
            return (
              <FeaturedDriversSection
                key={section.id}
                section={section}
                drivers={payload.featured_drivers}
                sectorLabel={sectorLabel}
              />
            );
          case "racing_highlights":
            return (
              <RacingHighlightsSection
                key={section.id}
                section={section}
                events={payload.upcoming_events}
                recentResults={payload.recent_verified_results}
                sectorLabel={sectorLabel}
              />
            );
          case "partners_and_sponsors":
            return (
              <PartnersSponsorsSection
                key={section.id}
                section={section}
                partners={payload.featured_partners}
                collaborators={payload.featured_collaborators}
                sponsors={payload.featured_sponsors}
                sectorLabel={sectorLabel}
              />
            );
          case "pit_stop_preview":
            return (
              <PitStopPreviewSection
                key={section.id}
                section={section}
                deals={payload.featured_pit_stop_deals}
                sectorLabel={sectorLabel}
              />
            );
          case "latest_news":
            return (
              <LatestNewsSection
                key={section.id}
                section={section}
                articles={payload.latest_news}
                sectorLabel={sectorLabel}
              />
            );
          case "community_invitation":
            return (
              <CommunityInvitationSection
                key={section.id}
                section={section}
                brand={payload.brand}
              />
            );
          default:
            return null;
        }
      })}
    </div>
  );
}
