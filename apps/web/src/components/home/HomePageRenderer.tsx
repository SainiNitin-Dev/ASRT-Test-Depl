"use client";

import Link from "next/link";
import React from "react";
import { motion } from "framer-motion";
import { ArrowRight, ArrowUpRight, Calendar, Newspaper, ShieldCheck } from "lucide-react";

import { HeroSection } from "@/components/home/HeroSection";
import { DiscordLogo } from "@/components/ui/BrandLogos";
import { PitShopBrandMark } from "@/components/ui/PitShopBrandMark";
import { sectionReveal } from "@/lib/motion";
import type { HomePagePayload } from "@/types/platform";

interface HomePageRendererProps {
  payload: HomePagePayload;
  apiConnected: boolean;
}

/**
 * Deliberate, Compact International Motorsport Homepage:
 * 1. Full-bleed Cinematic Hero (ONE TEAM, ONE TERRITORY) + Genuine Active Members Strip.
 * 2. Concise Introduction to ASRT (no separate About page; clean editorial typography).
 * 3. Explore ASRT Visual Destination Grid (routes visitors straight to dedicated pages — zero duplicated directories).
 * 4. Sim Shepherds Competitive Division Feature with Endurance Garage Photography.
 * 5. Featured Racing & News (ONLY rendered when actual published events or articles exist).
 * 6. Single Primary Discord Community Invitation Band.
 */
export function HomePageRenderer({ payload, apiConnected }: HomePageRendererProps) {
  const pitShopPublicEnabled = payload.brand.pit_shop_public_enabled !== false;

  const visibleSections = [...payload.page.sections]
    .filter((s) => s.is_visible && (pitShopPublicEnabled || s.section_type !== "pit_stop_preview"))
    .sort((a, b) => a.sort_order - b.sort_order);

  const heroSection = visibleSections.find((s) => s.section_type === "cinematic_hero");
  const introSection = visibleSections.find((s) => s.section_type === "asrt_introduction");
  const simShepherdsSection = visibleSections.find(
    (s) => s.section_type === "sim_shepherds_intro"
  );
  const communitySection = visibleSections.find((s) => s.section_type === "community_invitation");

  const introContent = (introSection?.content_json || {}) as {
    heading?: string;
    lead?: string;
    body?: string;
    mission?: string;
    vision?: string;
  };
  const simContent = (simShepherdsSection?.content_json || {}) as {
    description?: string;
  };
  const commContent = (communitySection?.content_json || {}) as {
    heading?: string;
    description?: string;
  };

  const discordInviteUrl = payload.brand.discord_invite_url?.trim() || "";
  const hasDiscordInvite =
    /^https:\/\/(discord\.gg|discord\.com\/invite|discordapp\.com\/invite)\//i.test(
      discordInviteUrl
    );

  const hasLiveHighlights =
    payload.upcoming_events.length > 0 || payload.latest_news.length > 0;

  return (
    <div className="bg-[#07080A]">
      {/* 1. Full-Bleed Motorsport Hero */}
      {heroSection && (
        <HeroSection
          section={heroSection}
          brand={payload.brand}
          verifiedStats={payload.verified_stats}
          apiConnected={apiConnected}
        />
      )}

      {/* 2. Concise ASRT Introduction — Clean Editorial Split */}
      {introSection && (
        <section
          id="asrt-intro"
          aria-label="About ASRT"
          className="border-b border-white/[0.07] bg-[#0A0C10] py-20 lg:py-24"
        >
          <motion.div
            variants={sectionReveal}
            initial="hidden"
            whileInView="visible"
            viewport={{ once: true, amount: 0.12 }}
            className="mx-auto grid max-w-7xl gap-12 px-5 sm:px-8 lg:grid-cols-12 lg:items-start"
          >
            <div className="lg:col-span-5">
              <p className="flex items-center gap-3 font-mono text-[10px] uppercase tracking-[0.26em] text-asrt-goldLight">
                <span className="h-[1px] w-6 bg-asrt-gold" />
                <span>The Organisation</span>
              </p>
              <h2 className="mt-4 font-display text-4xl font-bold uppercase leading-[0.96] tracking-tight text-white sm:text-5xl">
                {introContent.heading || "Built For Disciplined Sim Racing."}
              </h2>
            </div>

            <div className="space-y-6 lg:col-span-7">
              <p className="text-lg font-normal leading-relaxed text-white/90 sm:text-xl">
                {introContent.lead ||
                  "ASRT connects Indian and international sim racers across endurance, GT, and road competition through verified identities, structured grids, and transparent partnerships."}
              </p>
              <div className="grid gap-6 border-t border-white/[0.08] pt-6 sm:grid-cols-2">
                <div>
                  <p className="font-mono text-[10px] uppercase tracking-[0.22em] text-asrt-goldLight">
                    Mission
                  </p>
                  <p className="mt-2 text-sm leading-relaxed text-white/65">
                    {introContent.mission ||
                      "Raise competitive sim-racing standards across India and international grids through clean wheel-to-wheel etiquette and verified driver records."}
                  </p>
                </div>
                <div>
                  <p className="font-mono text-[10px] uppercase tracking-[0.22em] text-asrt-goldLight">
                    Vision
                  </p>
                  <p className="mt-2 text-sm leading-relaxed text-white/65">
                    {introContent.vision ||
                      "Build a sustainable international motorsport community where emerging and competitive drivers progress together without fabricated stats or clutter."}
                  </p>
                </div>
              </div>
            </div>
          </motion.div>
        </section>
      )}

      {/* 3. Explore ASRT — Direct Visual Gateways to Dedicated Pages */}
      <section
        id="explore-asrt"
        aria-label="Explore ASRT Destinations"
        className="border-b border-white/[0.07] bg-[#07080A] py-20 lg:py-24"
      >
        <div className="mx-auto max-w-7xl px-5 sm:px-8">
          <div className="mb-12 flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
            <div>
              <p className="flex items-center gap-3 font-mono text-[10px] uppercase tracking-[0.26em] text-asrt-goldLight">
                <span className="h-[1px] w-6 bg-asrt-gold" />
                <span>Explore ASRT</span>
              </p>
              <h2 className="mt-3 font-display text-4xl font-bold uppercase tracking-tight text-white sm:text-5xl">
                Where Do You Want To Go
              </h2>
            </div>
            <p className="max-w-md text-sm text-white/60">
              Jump directly into our dedicated driver directories, competitive team, racing
              calendar, and partner ecosystem.
            </p>
          </div>

          <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-4">
            {/* Destination 1: Drivers Network */}
            <Link
              href="/drivers"
              className="group relative flex min-h-[260px] flex-col justify-between overflow-hidden bg-[#101319] p-7 transition-transform duration-300 hover:-translate-y-1"
            >
              <div className="absolute inset-0 bg-gradient-to-br from-asrt-gold/[0.08] via-transparent to-black/80" />
              <div className="relative z-10 flex items-center justify-between">
                <span className="font-mono text-[10px] uppercase tracking-[0.22em] text-asrt-goldLight">
                  01 · Network
                </span>
                <ArrowUpRight className="h-4 w-4 text-white/45 transition-all group-hover:-translate-y-0.5 group-hover:translate-x-0.5 group-hover:text-asrt-goldLight" />
              </div>
              <div className="relative z-10">
                <h3 className="font-display text-3xl font-bold uppercase text-white">
                  Drivers Network
                </h3>
                <p className="mt-2 text-xs leading-relaxed text-white/65">
                  Verified multi-simulator directories across ACC, LMU, iRacing, and Original AC.
                </p>
              </div>
            </Link>

            {/* Destination 2: Sim Shepherds */}
            <Link
              href="/sim-shepherds"
              className="group relative flex min-h-[260px] flex-col justify-between overflow-hidden bg-[#101319] p-7 transition-transform duration-300 hover:-translate-y-1"
            >
              <img
                src="/images/asrt-sim-shepherds.jpg"
                alt=""
                aria-hidden="true"
                className="absolute inset-0 h-full w-full object-cover opacity-40 transition-transform duration-500 group-hover:scale-105"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-[#07080A] via-[#07080A]/65 to-[#07080A]/30" />
              <div className="relative z-10 flex items-center justify-between">
                <span className="font-mono text-[10px] uppercase tracking-[0.22em] text-asrt-goldLight">
                  02 · Competitive
                </span>
                <ArrowUpRight className="h-4 w-4 text-white/55 transition-all group-hover:-translate-y-0.5 group-hover:translate-x-0.5 group-hover:text-asrt-goldLight" />
              </div>
              <div className="relative z-10">
                <h3 className="font-display text-3xl font-bold uppercase text-white">
                  Sim Shepherds
                </h3>
                <p className="mt-2 text-xs leading-relaxed text-white/75">
                  ASRT&apos;s Official Competitive Division for endurance and GT championships.
                </p>
              </div>
            </Link>

            {/* Destination 3: Racing & Championships */}
            <Link
              href="/racing"
              className="group relative flex min-h-[260px] flex-col justify-between overflow-hidden bg-[#101319] p-7 transition-transform duration-300 hover:-translate-y-1"
            >
              <img
                src="/images/asrt-racing-grid.jpg"
                alt=""
                aria-hidden="true"
                className="absolute inset-0 h-full w-full object-cover opacity-40 transition-transform duration-500 group-hover:scale-105"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-[#07080A] via-[#07080A]/65 to-[#07080A]/30" />
              <div className="relative z-10 flex items-center justify-between">
                <span className="font-mono text-[10px] uppercase tracking-[0.22em] text-asrt-goldLight">
                  03 · Competition
                </span>
                <ArrowUpRight className="h-4 w-4 text-white/55 transition-all group-hover:-translate-y-0.5 group-hover:translate-x-0.5 group-hover:text-asrt-goldLight" />
              </div>
              <div className="relative z-10">
                <h3 className="font-display text-3xl font-bold uppercase text-white">
                  Racing Centre
                </h3>
                <p className="mt-2 text-xs leading-relaxed text-white/75">
                  Official schedules, race briefings, entry lists, and verified finishing results.
                </p>
              </div>
            </Link>

            {/* Destination 4: ASRT.co Pit Shop (when published) OR Partners Ecosystem */}
            {pitShopPublicEnabled ? (
              <Link
                href="/pit-shop"
                className="group relative flex min-h-[260px] flex-col justify-between overflow-hidden bg-[#111319] p-7 transition-transform duration-300 hover:-translate-y-1"
              >
                <div className="absolute inset-0 bg-gradient-to-br from-asrt-accent/[0.1] via-transparent to-black/85" />
                <div className="relative z-10 flex items-center justify-between">
                  <span className="font-mono text-[10px] uppercase tracking-[0.22em] text-asrt-goldLight">
                    04 · India Gear
                  </span>
                  <ArrowUpRight className="h-4 w-4 text-white/55 transition-all group-hover:-translate-y-0.5 group-hover:translate-x-0.5 group-hover:text-asrt-goldLight" />
                </div>
                <div className="relative z-10">
                  <PitShopBrandMark size="nav" className="mb-2" />
                  <p className="mt-2 text-xs leading-relaxed text-white/65">
                    Verified INR sim-racing hardware price comparison from authorised Indian
                    retailers.
                  </p>
                </div>
              </Link>
            ) : (
              <Link
                href="/partners"
                className="group relative flex min-h-[260px] flex-col justify-between overflow-hidden bg-[#101319] p-7 transition-transform duration-300 hover:-translate-y-1"
              >
                <div className="absolute inset-0 bg-gradient-to-br from-asrt-gold/[0.08] via-transparent to-black/80" />
                <div className="relative z-10 flex items-center justify-between">
                  <span className="font-mono text-[10px] uppercase tracking-[0.22em] text-asrt-goldLight">
                    04 · Ecosystem
                  </span>
                  <ArrowUpRight className="h-4 w-4 text-white/55 transition-all group-hover:-translate-y-0.5 group-hover:translate-x-0.5 group-hover:text-asrt-goldLight" />
                </div>
                <div className="relative z-10">
                  <h3 className="font-display text-3xl font-bold uppercase text-white">
                    Partners &amp; Sponsors
                  </h3>
                  <p className="mt-2 text-xs leading-relaxed text-white/65">
                    Explore approved official partners, community collaborators, and sponsors.
                  </p>
                </div>
              </Link>
            )}
          </div>
        </div>
      </section>

      {/* 4. Concise Sim Shepherds Editorial Feature */}
      {simShepherdsSection && (
        <section
          id="sim-shepherds-feature"
          aria-label="Sim Shepherds Competitive Division"
          className="relative overflow-hidden border-b border-white/[0.07] bg-[#0A0C10]"
        >
          <div className="mx-auto grid max-w-7xl lg:grid-cols-12">
            <div className="relative min-h-[300px] lg:col-span-6 lg:min-h-[460px]">
              <img
                src="/images/asrt-sim-shepherds.jpg"
                alt="Sim Shepherds GT3 Endurance Race Garage"
                loading="lazy"
                className="h-full w-full object-cover"
              />
              <div className="absolute inset-0 bg-gradient-to-r from-transparent via-transparent to-[#0A0C10] hidden lg:block" />
              <div className="absolute inset-0 bg-gradient-to-t from-[#0A0C10] via-transparent to-transparent lg:hidden" />
            </div>

            <div className="flex flex-col justify-center px-5 py-14 sm:px-8 lg:col-span-6 lg:px-14 lg:py-20">
              <p className="flex items-center gap-3 font-mono text-[10px] uppercase tracking-[0.26em] text-asrt-goldLight">
                <span className="h-[1px] w-6 bg-asrt-gold" />
                <span>ASRT&apos;s Official Competitive Division</span>
              </p>
              <h2 className="mt-4 font-display text-4xl font-extrabold uppercase leading-[0.94] text-white sm:text-6xl">
                Sim Shepherds
              </h2>
              <p className="mt-5 text-base leading-relaxed text-white/70">
                {simContent.description ||
                  "The dedicated competitive racing wing of ASRT — uniting disciplined endurance crews, shared setup engineering, and international representation across ACC, Le Mans Ultimate, iRacing, and Original Assetto Corsa."}
              </p>

              <div className="mt-8 flex flex-wrap items-center gap-5">
                <Link
                  href="/sim-shepherds"
                  className="group inline-flex items-center gap-2.5 bg-white px-6 py-3.5 text-xs font-semibold uppercase tracking-[0.15em] text-[#07080A] transition-colors hover:bg-asrt-goldLight"
                >
                  <span>Know More About Sim Shepherds</span>
                  <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
                </Link>
                <span className="font-mono text-[11px] uppercase tracking-[0.16em] text-white/50">
                  {payload.sim_shepherds_count > 0
                    ? `${payload.sim_shepherds_count} Active Roster Drivers`
                    : "4 Official Simulators"}
                </span>
              </div>
            </div>
          </div>
        </section>
      )}

      {/* 5. Featured Racing & News — Rendered ONLY When Actual Published Records Exist */}
      {hasLiveHighlights && (
        <section
          aria-label="Latest Racing and News"
          className="border-b border-white/[0.07] bg-[#07080A] py-20"
        >
          <div className="mx-auto max-w-7xl px-5 sm:px-8">
            <div className="mb-10 flex flex-wrap items-end justify-between gap-4">
              <div>
                <p className="font-mono text-[10px] uppercase tracking-[0.26em] text-asrt-goldLight">
                  Live From The Paddock
                </p>
                <h2 className="mt-2 font-display text-4xl font-bold uppercase text-white">
                  Upcoming Racing &amp; Dispatches
                </h2>
              </div>
              <div className="flex gap-5 text-xs font-medium uppercase tracking-[0.14em] text-white/65">
                <Link href="/racing" className="hover:text-asrt-goldLight">
                  All Racing →
                </Link>
                <Link href="/news" className="hover:text-asrt-goldLight">
                  All News →
                </Link>
              </div>
            </div>

            <div className="grid gap-6 md:grid-cols-2">
              {payload.upcoming_events.slice(0, 2).map((evt) => (
                <Link
                  key={evt.id}
                  href={`/racing/${evt.slug}`}
                  className="group border border-white/[0.08] bg-[#0D1016] p-6 transition-colors hover:border-asrt-gold/45"
                >
                  <div className="flex items-center justify-between font-mono text-[10px] uppercase text-asrt-goldLight">
                    <span className="inline-flex items-center gap-1.5">
                      <Calendar className="h-3.5 w-3.5" />
                      <span>{evt.simulator.toUpperCase()} · Event</span>
                    </span>
                    <span className="text-white/55">{evt.status.replace("_", " ")}</span>
                  </div>
                  <h3 className="mt-3 font-display text-2xl font-bold uppercase text-white group-hover:text-asrt-goldLight">
                    {evt.title}
                  </h3>
                  <p className="mt-1 text-xs text-white/60">
                    {evt.track_name || "Circuit TBA"}
                    {evt.car_class ? ` · ${evt.car_class}` : ""}
                  </p>
                </Link>
              ))}

              {payload.latest_news.slice(0, 2).map((art) => (
                <Link
                  key={art.id}
                  href={`/news/${art.slug}`}
                  className="group border border-white/[0.08] bg-[#0D1016] p-6 transition-colors hover:border-asrt-gold/45"
                >
                  <div className="flex items-center justify-between font-mono text-[10px] uppercase text-asrt-goldLight">
                    <span className="inline-flex items-center gap-1.5">
                      <Newspaper className="h-3.5 w-3.5" />
                      <span>{art.category}</span>
                    </span>
                    {art.published_at && (
                      <span className="text-white/55">
                        {new Date(art.published_at).toLocaleDateString()}
                      </span>
                    )}
                  </div>
                  <h3 className="mt-3 font-display text-2xl font-bold uppercase text-white group-hover:text-asrt-goldLight">
                    {art.title}
                  </h3>
                  {art.excerpt && (
                    <p className="mt-1 line-clamp-2 text-xs text-white/60">{art.excerpt}</p>
                  )}
                </Link>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* 6. Single Primary Community & Discord Invitation Band */}
      <section
        id="community-invitation"
        aria-label="Join ASRT Community"
        className="relative overflow-hidden bg-[#090B0F] py-20 lg:py-24"
      >
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-gold-radial opacity-70"
        />
        <div className="relative z-10 mx-auto flex max-w-5xl flex-col items-center px-5 text-center sm:px-8">
          <p className="font-mono text-[10px] uppercase tracking-[0.28em] text-asrt-goldLight">
            The Paddock
          </p>
          <h2 className="mt-3 font-display text-4xl font-extrabold uppercase tracking-tight text-white sm:text-5xl">
            {commContent.heading || "Join The Official ASRT Discord"}
          </h2>
          <p className="mt-4 max-w-xl text-sm leading-relaxed text-white/65 sm:text-base">
            {commContent.description ||
              "Race briefings, endurance team coordination, setup discussions, and verified ASRT member status all begin inside our official Discord community."}
          </p>

          <div className="mt-8 flex flex-wrap items-center justify-center gap-4">
            {hasDiscordInvite ? (
              <a
                href={discordInviteUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2.5 bg-[#5865F2] px-7 py-3.5 text-xs font-semibold uppercase tracking-[0.15em] text-white transition-colors hover:bg-[#4752C4]"
              >
                <DiscordLogo className="h-4 w-4" />
                <span>Join ASRT Discord</span>
                <ArrowUpRight className="h-4 w-4" />
              </a>
            ) : (
              <span className="border border-white/15 px-5 py-3 font-mono text-xs text-white/55">
                Official Discord Invite Pending Configuration
              </span>
            )}

            <Link
              href="/contact"
              className="inline-flex items-center gap-2 border border-white/20 px-6 py-3.5 text-xs font-semibold uppercase tracking-[0.15em] text-white/85 transition-colors hover:border-asrt-gold hover:text-white"
            >
              <span>Get in Touch</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>

          <p className="mt-7 inline-flex items-center gap-2 font-mono text-[10px] uppercase tracking-[0.18em] text-white/40">
            <ShieldCheck className="h-3.5 w-3.5 text-asrt-gold/80" />
            <span>Verified Identities · Zero Fabricated Statistics · Independent Web Architecture</span>
          </p>
        </div>
      </section>
    </div>
  );
}
