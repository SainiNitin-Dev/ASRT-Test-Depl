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
 * Renders Homepage sections strictly in CMS sort_order, honoring visibility flags.
 * Reordering, hiding, or editing sections in the Owner Control Centre updates the page automatically.
 */
export function HomePageRenderer({
  payload,
  apiConnected,
}: HomePageRendererProps) {
  const orderedSections = [...payload.page.sections]
    .filter((s) => s.is_visible)
    .sort((a, b) => a.sort_order - b.sort_order);

  return (
    <div>
      {orderedSections.map((section) => {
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
                brand={payload.brand}
              />
            );
          case "sim_shepherds_intro":
            return (
              <SimShepherdsSection
                key={section.id}
                section={section}
                rosterCount={payload.sim_shepherds_count}
              />
            );
          case "featured_drivers":
            return (
              <FeaturedDriversSection
                key={section.id}
                section={section}
                drivers={payload.featured_drivers}
              />
            );
          case "racing_highlights":
            return (
              <RacingHighlightsSection
                key={section.id}
                section={section}
                events={payload.upcoming_events}
              />
            );
          case "pit_stop_preview":
            return (
              <PitStopPreviewSection
                key={section.id}
                section={section}
                deals={payload.featured_pit_stop_deals}
              />
            );
          case "partners_and_sponsors":
            return (
              <PartnersSponsorsSection
                key={section.id}
                section={section}
                partners={payload.featured_partners}
                sponsors={payload.featured_sponsors}
              />
            );
          case "latest_news":
            return (
              <LatestNewsSection
                key={section.id}
                section={section}
                articles={payload.latest_news}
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
