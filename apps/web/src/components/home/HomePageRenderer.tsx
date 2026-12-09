"use client";

import { AnimatePresence, motion } from "framer-motion";
import React, { useMemo, useState } from "react";
import { Compass, Flag, Handshake, Trophy, Users } from "lucide-react";

import { AsrtIntroSection } from "@/components/home/AsrtIntroSection";
import { CommunityInvitationSection } from "@/components/home/CommunityInvitationSection";
import { FeaturedDriversSection } from "@/components/home/FeaturedDriversSection";
import { HeroSection } from "@/components/home/HeroSection";
import { LatestNewsSection } from "@/components/home/LatestNewsSection";
import { PartnersSponsorsSection } from "@/components/home/PartnersSponsorsSection";
import { PitStopPreviewSection } from "@/components/home/PitStopPreviewSection";
import { RacingHighlightsSection } from "@/components/home/RacingHighlightsSection";
import { SimShepherdsSection } from "@/components/home/SimShepherdsSection";
import { tabPanelTransition } from "@/lib/motion";
import type { HomePagePayload, PageSection } from "@/types/platform";

interface HomePageRendererProps {
  payload: HomePagePayload;
  apiConnected: boolean;
}

type HomeTabKey = "overview" | "sim_shepherds" | "drivers" | "racing_news" | "ecosystem";

/**
 * Structured Motorsport Homepage Renderer:
 * - Renders the Cinematic Hero ("ONE TEAM, ONE TERRITORY") & Active Members strip above the fold.
 * - Provides a clearly framed "Explore ASRT" section with smooth animated tab transitions so
 *   visitors can explore every part of the platform cleanly without endless scrolling.
 */
export function HomePageRenderer({ payload, apiConnected }: HomePageRendererProps) {
  const [activeTab, setActiveTab] = useState<HomeTabKey>("overview");
  const pitShopPublicEnabled = payload.brand.pit_shop_public_enabled !== false;

  const visibleSections = useMemo(
    () =>
      [...payload.page.sections]
        .filter(
          (s) => s.is_visible && (pitShopPublicEnabled || s.section_type !== "pit_stop_preview")
        )
        .sort((a, b) => a.sort_order - b.sort_order),
    [payload.page.sections, pitShopPublicEnabled]
  );

  const heroSection = visibleSections.find((s) => s.section_type === "cinematic_hero");
  const byType = (type: string): PageSection | undefined =>
    visibleSections.find((s) => s.section_type === type);

  const tabs: {
    key: HomeTabKey;
    label: string;
    subtitle: string;
    icon: React.ComponentType<{ className?: string }>;
    visible: boolean;
  }[] = [
    {
      key: "overview",
      label: "Overview & Community",
      subtitle: "Mission, values & Discord paddock",
      icon: Compass,
      visible: Boolean(byType("asrt_introduction") || byType("community_invitation")),
    },
    {
      key: "sim_shepherds",
      label: "Sim Shepherds",
      subtitle: "Official competitive division",
      icon: Flag,
      visible: Boolean(byType("sim_shepherds_intro")),
    },
    {
      key: "drivers",
      label: "Drivers Network",
      subtitle: "Verified multi-sim roster",
      icon: Users,
      visible: Boolean(byType("featured_drivers")),
    },
    {
      key: "racing_news",
      label: "Racing & News",
      subtitle: "Events, results & dispatches",
      icon: Trophy,
      visible: Boolean(byType("racing_highlights") || byType("latest_news")),
    },
    {
      key: "ecosystem",
      label: pitShopPublicEnabled ? "Partners & Pit Shop" : "Partners & Ecosystem",
      subtitle: pitShopPublicEnabled
        ? "Partners, sponsors & India gear"
        : "Partners, collaborators & sponsors",
      icon: Handshake,
      visible: Boolean(
        byType("partners_and_sponsors") || (pitShopPublicEnabled && byType("pit_stop_preview"))
      ),
    },
  ];

  const availableTabs = tabs.filter((t) => t.visible);
  const currentTab: HomeTabKey = availableTabs.some((t) => t.key === activeTab)
    ? activeTab
    : availableTabs[0]?.key || "overview";

  return (
    <div>
      {heroSection && (
        <HeroSection
          section={heroSection}
          brand={payload.brand}
          verifiedStats={payload.verified_stats}
          apiConnected={apiConnected}
          onExploreClick={() => setActiveTab("overview")}
        />
      )}

      {/* Logical "Explore ASRT" Navigation Hub */}
      {availableTabs.length > 0 && (
        <section
          id="explore-asrt"
          aria-label="Explore ASRT Platform"
          className="bg-asrt-bg"
        >
          {/* Anchor alias for legacy links */}
          <div id="asrt-tabs" className="sr-only" aria-hidden="true" />

          <div className="border-b border-white/[0.08] bg-[#0A0C11]">
            <div className="mx-auto max-w-7xl px-4 pb-6 pt-10 sm:px-6 lg:px-8">
              <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
                <div>
                  <p className="inline-flex items-center gap-2 font-mono text-[10px] uppercase tracking-[0.24em] text-asrt-goldLight">
                    <span className="h-1.5 w-1.5 rounded-full bg-asrt-gold" />
                    <span>Explore ASRT</span>
                  </p>
                  <h2 className="mt-2 font-display text-3xl font-bold uppercase tracking-tight text-white sm:text-4xl">
                    Inside The Driver Network
                  </h2>
                </div>
                <p className="max-w-md text-xs leading-relaxed text-asrt-muted sm:text-right sm:text-sm">
                  Select a division below to explore our organisation, competitive Sim Shepherds
                  roster, verified drivers, racing calendar, and ecosystem.
                </p>
              </div>
            </div>
          </div>

          <div className="sticky top-16 z-30 border-b border-white/[0.08] bg-[#07080A]/94 backdrop-blur-xl">
            <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
              <div
                role="tablist"
                aria-label="Explore ASRT sections"
                className="flex items-center gap-2 overflow-x-auto py-3"
              >
                {availableTabs.map((t) => {
                  const Icon = t.icon;
                  const selected = currentTab === t.key;
                  return (
                    <button
                      key={t.key}
                      type="button"
                      role="tab"
                      aria-selected={selected}
                      aria-controls={`home-panel-${t.key}`}
                      id={`home-tab-${t.key}`}
                      onClick={() => setActiveTab(t.key)}
                      className={`group inline-flex shrink-0 items-center gap-2.5 border px-4 py-2.5 text-left font-mono text-[11px] font-semibold uppercase tracking-[0.14em] transition-all ${
                        selected
                          ? "border-asrt-gold/70 bg-asrt-gold/12 text-white"
                          : "border-white/10 bg-white/[0.02] text-asrt-muted hover:border-white/25 hover:text-white"
                      }`}
                    >
                      <Icon
                        className={`h-3.5 w-3.5 transition-colors ${
                          selected ? "text-asrt-goldLight" : "text-asrt-muted group-hover:text-white"
                        }`}
                      />
                      <span>{t.label}</span>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          <AnimatePresence mode="wait">
            <motion.div
              key={currentTab}
              role="tabpanel"
              id={`home-panel-${currentTab}`}
              aria-labelledby={`home-tab-${currentTab}`}
              initial={tabPanelTransition.initial}
              animate={tabPanelTransition.animate}
              exit={tabPanelTransition.exit}
            >
              {currentTab === "overview" && (
                <>
                  {byType("asrt_introduction") && (
                    <AsrtIntroSection
                      section={byType("asrt_introduction")!}
                      verifiedStats={payload.verified_stats}
                      sectorLabel="01"
                    />
                  )}
                  {byType("community_invitation") && (
                    <CommunityInvitationSection
                      section={byType("community_invitation")!}
                      brand={payload.brand}
                    />
                  )}
                </>
              )}

              {currentTab === "sim_shepherds" && byType("sim_shepherds_intro") && (
                <SimShepherdsSection
                  section={byType("sim_shepherds_intro")!}
                  rosterCount={payload.sim_shepherds_count}
                  teamDrivers={payload.featured_sim_shepherds}
                  sectorLabel="02"
                />
              )}

              {currentTab === "drivers" && byType("featured_drivers") && (
                <FeaturedDriversSection
                  section={byType("featured_drivers")!}
                  drivers={payload.featured_drivers}
                  sectorLabel="03"
                />
              )}

              {currentTab === "racing_news" && (
                <>
                  {byType("racing_highlights") && (
                    <RacingHighlightsSection
                      section={byType("racing_highlights")!}
                      events={payload.upcoming_events}
                      recentResults={payload.recent_verified_results}
                      sectorLabel="04"
                    />
                  )}
                  {byType("latest_news") && (
                    <LatestNewsSection
                      section={byType("latest_news")!}
                      articles={payload.latest_news}
                      sectorLabel="05"
                    />
                  )}
                </>
              )}

              {currentTab === "ecosystem" && (
                <>
                  {byType("partners_and_sponsors") && (
                    <PartnersSponsorsSection
                      section={byType("partners_and_sponsors")!}
                      partners={payload.featured_partners}
                      collaborators={payload.featured_collaborators}
                      sponsors={payload.featured_sponsors}
                      sectorLabel="06"
                    />
                  )}
                  {pitShopPublicEnabled && byType("pit_stop_preview") && (
                    <PitStopPreviewSection
                      section={byType("pit_stop_preview")!}
                      deals={payload.featured_pit_stop_deals}
                      sectorLabel="07"
                    />
                  )}
                </>
              )}
            </motion.div>
          </AnimatePresence>
        </section>
      )}
    </div>
  );
}
