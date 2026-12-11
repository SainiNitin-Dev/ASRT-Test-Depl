"use client";

import Link from "next/link";
import React from "react";
import { motion } from "framer-motion";
import { ArrowRight, ArrowUpRight, Calendar, Newspaper, ShieldCheck } from "lucide-react";

import { HeroSection } from "@/components/home/HeroSection";
import { EmailUpdatesSection } from "@/components/home/EmailUpdatesSection";
import { DiscordLogo } from "@/components/ui/BrandLogos";
import { PitShopBrandMark } from "@/components/ui/PitShopBrandMark";
import { sectionReveal, staggerContainer, staggerItem } from "@/lib/motion";
import type { HomePagePayload } from "@/types/platform";

interface HomePageRendererProps {
  payload: HomePagePayload;
}

const SIM_TITLES = [
  {
    code: "ACC",
    name: "Assetto Corsa Competizione",
    discipline: "GT3 & GT4 Endurance",
    summary: "Dedicated GT endurance racing, sprint leagues, and structured driver standards.",
    image: "/images/sims/acc-screenshot.jpg",
    logo: "/images/sims/acc-logo.svg",
    logoClass: "h-7 max-w-[175px]",
    href: "/drivers?sim=acc",
  },
  {
    code: "LMU",
    name: "Le Mans Ultimate",
    discipline: "Hypercar & Endurance",
    summary: "Multi-class prototype and GT3 endurance competition across iconic circuits.",
    image: "/images/sims/lmu-screenshot.jpg",
    logo: "/images/sims/lmu-logo.svg",
    logoClass: "h-7 max-w-[165px]",
    href: "/drivers?sim=lmu",
  },
  {
    code: "iRacing",
    name: "iRacing",
    discipline: "Formula & Multi-Class",
    summary: "Scheduled official series, special endurance events, and competitive open-wheel grids.",
    image: "/images/sims/iracing-screenshot.jpg",
    logo: "/images/sims/iracing-logo.png",
    logoClass: "h-7 max-w-[140px]",
    href: "/drivers?sim=iracing",
  },
  {
    code: "AC",
    name: "Assetto Corsa",
    discipline: "Track Days & No Hesi",
    summary: "Versatile circuit sessions, GT grids, and organised No Hesi community drives.",
    image: "/images/sims/ac-screenshot.jpg",
    logo: "/images/sims/ac-logo.svg",
    logoClass: "h-7 max-w-[170px]",
    href: "/drivers?sim=ac",
  },
];

/**
 * Art-Directed ASRT Homepage:
 * 1. Full-bleed GT3 + Racing Driver Hero with live official Discord server metrics.
 * 2. Concise ASRT Introduction (clean editorial split, no invented claims).
 * 3. Explore ASRT — 4 unique destination cards with distinct photography & LMU-inspired hover illumination.
 * 4. Sim Racing Titles — dedicated 4-title visual gallery (ACC, LMU, iRacing, AC).
 * 5. Sim Shepherds Competitive Division feature with endurance garage photography.
 * 6. Featured Racing & Events / News (ONLY rendered when real published records exist).
 * 7. Single Primary Discord Community Invitation band.
 */
export function HomePageRenderer({ payload }: HomePageRendererProps) {
  const pitShopPublicEnabled = payload.brand.pit_shop_public_enabled !== false;
  const featuredPitShop = pitShopPublicEnabled && payload.verified_stats.pit_shop_has_current_offers === true;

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
      {/* 1. Full-Bleed GT3 + Driver Hero */}
      {heroSection && (
        <HeroSection section={heroSection} brand={payload.brand} />
      )}

      {/* 2. Concise Organisation Introduction */}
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
              <p className="asrt-eyebrow">About ASRT</p>
              <h2 className="asrt-display-section mt-4 text-4xl sm:text-5xl">
                {introContent.heading || "Built For Clean, Disciplined Sim Racing."}
              </h2>
            </div>

            <div className="space-y-6 lg:col-span-7">
              <p className="asrt-lead">
                {introContent.lead ||
                  "ASRT brings sim racers together around verified driver profiles, structured racing standards, competitive team operations, and transparent hardware guidance."}
              </p>
              <div className="grid gap-8 border-t border-white/[0.08] pt-6 sm:grid-cols-2">
                <div>
                  <p className="font-mono text-[10px] font-semibold uppercase tracking-[0.22em] text-asrt-goldLight">
                    Mission
                  </p>
                  <p className="mt-2.5 text-sm leading-relaxed text-white/65">
                    {introContent.mission ||
                      "Promote disciplined racecraft, verified driver identities, and welcoming community teamwork across our core sim-racing titles."}
                  </p>
                </div>
                <div>
                  <p className="font-mono text-[10px] font-semibold uppercase tracking-[0.22em] text-asrt-goldLight">
                    Standards
                  </p>
                  <p className="mt-2.5 text-sm leading-relaxed text-white/65">
                    {introContent.vision ||
                      "Every driver profile, team roster, partnership, and hardware listing on ASRT is grounded in genuine verified records — never fabricated figures."}
                  </p>
                </div>
              </div>
            </div>
          </motion.div>
        </section>
      )}

      {/* 3. Explore ASRT — Unique Visual Gateways to Dedicated Pages */}
      <section
        id="explore-asrt"
        aria-label="Explore ASRT Destinations"
        className="border-b border-white/[0.07] bg-[#07080A] py-20 lg:py-24"
      >
        <div className="mx-auto max-w-7xl px-5 sm:px-8">
          <div className="mb-12 flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
            <div>
              <p className="asrt-eyebrow">Explore ASRT</p>
              <h2 className="asrt-display-section mt-3 text-4xl sm:text-5xl">
                Platform Destinations
              </h2>
            </div>
            <p className="max-w-md text-sm leading-relaxed text-white/60">
              Move straight into our driver directories, competitive team, racing calendar, and
              sim-racing hardware comparison hub.
            </p>
          </div>

          <motion.div
            variants={staggerContainer}
            initial="hidden"
            whileInView="visible"
            viewport={{ once: true, amount: 0.08 }}
            className="grid gap-5 md:grid-cols-6"
          >
            {/* 01 · Drivers */}
            <motion.div variants={staggerItem} className="md:col-span-3">
              <Link
                href="/drivers"
                className="asrt-media-card group flex min-h-[290px] flex-col justify-between bg-[#0E1117] p-7"
              >
                <img
                  src="/images/asrt-drivers-pack.jpg"
                  alt=""
                  aria-hidden="true"
                  className="asrt-media-img absolute inset-0 h-full w-full object-cover object-center"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-[#07080A] via-[#07080A]/52 to-[#07080A]/20" />
                <div className="relative z-10 flex items-center justify-between">
                  <span className="font-mono text-[10px] uppercase tracking-[0.22em] text-asrt-goldLight">
                    01 · Drivers
                  </span>
                  <ArrowUpRight className="h-4 w-4 text-white/65 transition-all group-hover:-translate-y-0.5 group-hover:translate-x-0.5 group-hover:text-asrt-goldLight" />
                </div>
                <div className="relative z-10">
                  <h3 className="font-display text-3xl font-bold uppercase text-white sm:text-4xl">
                    Drivers
                  </h3>
                  <p className="mt-2 max-w-md text-xs leading-relaxed text-white/80">
                    Connected verified driver profiles and independent simulator directories across
                    ACC, LMU, iRacing, and Assetto Corsa.
                  </p>
                </div>
              </Link>
            </motion.div>

            {/* 02 · ASRT Network (Real Sim-Racing Esports Arena Photography) */}
            <motion.div variants={staggerItem} className="md:col-span-3">
              <Link
                href="/contact#discord"
                className="asrt-media-card group flex min-h-[290px] flex-col justify-between bg-[#0E1117] p-7"
              >
                <img
                  src="/images/asrt-network-esports.jpg"
                  alt=""
                  aria-hidden="true"
                  className="asrt-media-img absolute inset-0 h-full w-full object-cover object-[50%_78%]"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-[#07080A] via-[#07080A]/58 to-[#07080A]/25" />
                <div className="relative z-10 flex items-center justify-between">
                  <span className="font-mono text-[10px] uppercase tracking-[0.22em] text-asrt-goldLight">
                    02 · Community
                  </span>
                  <ArrowUpRight className="h-4 w-4 text-white/65 transition-all group-hover:-translate-y-0.5 group-hover:translate-x-0.5 group-hover:text-asrt-goldLight" />
                </div>
                <div className="relative z-10">
                  <h3 className="font-display text-3xl font-bold uppercase text-white sm:text-4xl">
                    ASRT Network
                  </h3>
                  <p className="mt-2 max-w-md text-xs leading-relaxed text-white/80">
                    Live Discord paddock, driver friends, private messaging, and verified community
                    membership uniting Indian and international racers.
                  </p>
                </div>
              </Link>
            </motion.div>

            {/* 03 · Sim Shepherds */}
            <motion.div
              variants={staggerItem}
              className={pitShopPublicEnabled ? "md:col-span-2" : "md:col-span-2"}
            >
              <Link
                href="/sim-shepherds"
                className="asrt-media-card group flex min-h-[260px] flex-col justify-between bg-[#0E1117] p-7"
              >
                <img
                  src="/images/asrt-sim-shepherds.jpg"
                  alt=""
                  aria-hidden="true"
                  className="asrt-media-img absolute inset-0 h-full w-full object-cover object-center"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-[#07080A] via-[#07080A]/56 to-[#07080A]/20" />
                <div className="relative z-10 flex items-center justify-between">
                  <span className="font-mono text-[10px] uppercase tracking-[0.22em] text-asrt-goldLight">
                    03 · Division
                  </span>
                  <ArrowUpRight className="h-4 w-4 text-white/65 transition-all group-hover:-translate-y-0.5 group-hover:translate-x-0.5 group-hover:text-asrt-goldLight" />
                </div>
                <div className="relative z-10">
                  <h3 className="font-display text-3xl font-bold uppercase text-white">
                    Sim Shepherds
                  </h3>
                  <p className="mt-2 text-xs leading-relaxed text-white/80">
                    ASRT&apos;s Official Competitive Division for endurance and GT competition.
                  </p>
                </div>
              </Link>
            </motion.div>

            {/* 04 · Racing & Events */}
            <motion.div variants={staggerItem} className="md:col-span-2">
              <Link
                href="/racing"
                className="asrt-media-card group flex min-h-[260px] flex-col justify-between bg-[#0E1117] p-7"
              >
                <img
                  src="/images/asrt-racing-grid.jpg"
                  alt=""
                  aria-hidden="true"
                  className="asrt-media-img absolute inset-0 h-full w-full object-cover object-center"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-[#07080A] via-[#07080A]/56 to-[#07080A]/20" />
                <div className="relative z-10 flex items-center justify-between">
                  <span className="font-mono text-[10px] uppercase tracking-[0.22em] text-asrt-goldLight">
                    04 · Track
                  </span>
                  <ArrowUpRight className="h-4 w-4 text-white/65 transition-all group-hover:-translate-y-0.5 group-hover:translate-x-0.5 group-hover:text-asrt-goldLight" />
                </div>
                <div className="relative z-10">
                  <h3 className="font-display text-3xl font-bold uppercase text-white">
                    Racing &amp; Events
                  </h3>
                  <p className="mt-2 text-xs leading-relaxed text-white/80">
                    Official calendars, race briefings, grid registrations, and verified results.
                  </p>
                </div>
              </Link>
            </motion.div>

            {/* 05 · Pit Shop or Partners */}
            <motion.div variants={staggerItem} className="md:col-span-2">
              {featuredPitShop ? (
                <Link
                  href="/pit-shop"
                  className="asrt-media-card group flex min-h-[260px] flex-col justify-between bg-[#0E1117] p-7"
                >
                  <img
                    src="/images/pitshop-hardware-real.jpg"
                    alt=""
                    aria-hidden="true"
                    className="asrt-media-img absolute inset-0 h-full w-full object-cover object-center"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-[#07080A] via-[#07080A]/60 to-[#07080A]/24" />
                  <div className="relative z-10 flex items-center justify-between">
                    <span className="font-mono text-[10px] uppercase tracking-[0.22em] text-asrt-goldLight">
                      05 · Hardware
                    </span>
                    <ArrowUpRight className="h-4 w-4 text-white/65 transition-all group-hover:-translate-y-0.5 group-hover:translate-x-0.5 group-hover:text-asrt-goldLight" />
                  </div>
                  <div className="relative z-10">
                    <PitShopBrandMark size="nav" className="mb-2" />
                    <p className="mt-2 text-xs leading-relaxed text-white/80">
                      Real INR sim-racing hardware price comparison across approved Indian
                      retailers.
                    </p>
                  </div>
                </Link>
              ) : (
                <Link
                  href="/partners"
                  className="asrt-media-card group flex min-h-[260px] flex-col justify-between bg-[#0E1117] p-7"
                >
                  <div className="absolute inset-0 bg-gradient-to-br from-asrt-gold/[0.1] via-[#0C0E14] to-[#07080A]" />
                  <div className="relative z-10 flex items-center justify-between">
                    <span className="font-mono text-[10px] uppercase tracking-[0.22em] text-asrt-goldLight">
                      05 · Ecosystem
                    </span>
                    <ArrowUpRight className="h-4 w-4 text-white/65 transition-all group-hover:-translate-y-0.5 group-hover:translate-x-0.5 group-hover:text-asrt-goldLight" />
                  </div>
                  <div className="relative z-10">
                    <h3 className="font-display text-3xl font-bold uppercase text-white">
                      Partners
                    </h3>
                    <p className="mt-2 text-xs leading-relaxed text-white/75">
                      Approved official partners, community collaborators, and sponsors.
                    </p>
                  </div>
                </Link>
              )}
            </motion.div>
          </motion.div>
        </div>
      </section>

      {/* 4. Sim Racing Titles — Official Game Screenshots & Developer Logos */}
      <section
        id="sim-racing-titles"
        aria-label="Sim Racing Titles"
        className="border-b border-white/[0.07] bg-[#0A0C10] py-20 lg:py-24"
      >
        <div className="mx-auto max-w-7xl px-5 sm:px-8">
          <div className="mb-12 flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
            <div>
              <p className="asrt-eyebrow">Sim Racing Titles</p>
              <h2 className="asrt-display-section mt-3 text-4xl sm:text-5xl">
                Four Core Simulators
              </h2>
            </div>
            <p className="max-w-md text-xs leading-relaxed text-white/55 sm:text-right">
              Each simulator keeps independent driver records and directories. Official game
              screenshots and logos belong to Kunos Simulazioni, Studio 397 / Motorsport Games, and
              iRacing.com.
            </p>
          </div>

          <motion.div
            variants={staggerContainer}
            initial="hidden"
            whileInView="visible"
            viewport={{ once: true, amount: 0.08 }}
            className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4"
          >
            {SIM_TITLES.map((sim) => (
              <motion.div key={sim.code} variants={staggerItem}>
                <Link
                  href={sim.href}
                  className="asrt-media-card group flex h-full flex-col bg-[#0D1016]"
                >
                  <div className="relative aspect-[16/10] w-full overflow-hidden bg-black">
                    <img
                      src={sim.image}
                      alt={`${sim.name} official screenshot`}
                      loading="lazy"
                      className="asrt-media-img h-full w-full object-cover object-center"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-[#0D1016] via-[#0D1016]/25 to-transparent" />
                    <div className="absolute inset-x-4 bottom-3.5 flex items-end justify-between gap-3">
                      <img
                        src={sim.logo}
                        alt={`${sim.name} logo`}
                        loading="lazy"
                        className={`${sim.logoClass} w-auto object-contain object-left drop-shadow-[0_2px_10px_rgba(0,0,0,0.9)]`}
                      />
                    </div>
                  </div>
                  <div className="flex flex-1 flex-col justify-between p-5">
                    <div>
                      <p className="font-mono text-[10px] uppercase tracking-[0.18em] text-asrt-goldLight/85">
                        {sim.discipline}
                      </p>
                      <h3 className="mt-1.5 font-display text-2xl font-bold uppercase text-white transition-colors group-hover:text-asrt-goldLight">
                        {sim.name}
                      </h3>
                      <p className="mt-2 text-xs leading-relaxed text-white/65">{sim.summary}</p>
                    </div>
                    <span className="mt-5 inline-flex items-center gap-1.5 font-mono text-[10px] uppercase tracking-[0.16em] text-white/65 transition-colors group-hover:text-white">
                      <span>Explore Directory</span>
                      <ArrowRight className="h-3 w-3 text-asrt-goldLight transition-transform group-hover:translate-x-1" />
                    </span>
                  </div>
                </Link>
              </motion.div>
            ))}
          </motion.div>
        </div>
      </section>

      {/* 5. Concise Sim Shepherds Editorial Feature */}
      {simShepherdsSection && (
        <section
          id="sim-shepherds-feature"
          aria-label="Sim Shepherds Competitive Division"
          className="relative overflow-hidden border-b border-white/[0.07] bg-[#07080A]"
        >
          <div className="mx-auto grid max-w-7xl lg:grid-cols-12">
            <div className="asrt-media-card relative min-h-[300px] border-0 lg:col-span-6 lg:min-h-[460px]">
              <img
                src="/images/asrt-sim-shepherds.jpg"
                alt="Sim Shepherds GT3 Endurance Race Garage"
                loading="lazy"
                className="asrt-media-img h-full w-full object-cover"
              />
              <div className="pointer-events-none absolute inset-0 hidden bg-gradient-to-r from-transparent via-transparent to-[#07080A] lg:block" />
              <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#07080A] via-transparent to-transparent lg:hidden" />
            </div>

            <div className="flex flex-col justify-center px-5 py-14 sm:px-8 lg:col-span-6 lg:px-14 lg:py-20">
              <p className="asrt-eyebrow">ASRT&apos;s Official Competitive Division</p>
              <h2 className="asrt-display-section mt-4 text-4xl sm:text-6xl">Sim Shepherds</h2>
              <p className="mt-5 max-w-lg text-base leading-relaxed text-white/70">
                {simContent.description ||
                  "The structured competitive wing of ASRT — focused on endurance preparation, disciplined racecraft, and multi-simulator teamwork across ACC, LMU, iRacing, and Assetto Corsa."}
              </p>

              <div className="mt-8 flex flex-wrap items-center gap-5">
                <Link
                  href="/sim-shepherds"
                  className="group inline-flex items-center gap-2.5 bg-white px-6 py-3.5 text-xs font-semibold uppercase tracking-[0.15em] text-[#07080A] transition-colors hover:bg-asrt-goldLight"
                >
                  <span>Know More About Sim Shepherds</span>
                  <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
                </Link>
                {payload.sim_shepherds_count > 0 && (
                  <span className="font-mono text-[11px] uppercase tracking-[0.16em] text-white/55">
                    {payload.sim_shepherds_count} Approved Roster Drivers
                  </span>
                )}
              </div>
            </div>
          </div>
        </section>
      )}

      {/* 6. Featured Racing & Events + News — ONLY When Actual Published Entries Exist */}
      {hasLiveHighlights && (
        <section
          aria-label="Latest Racing and News"
          className="border-b border-white/[0.07] bg-[#0A0C10] py-20"
        >
          <div className="mx-auto max-w-7xl px-5 sm:px-8">
            <div className="mb-10 flex flex-wrap items-end justify-between gap-4">
              <div>
                <p className="asrt-eyebrow">From The Paddock</p>
                <h2 className="asrt-display-section mt-3 text-4xl">
                  Racing, Events &amp; Dispatches
                </h2>
              </div>
              <div className="flex gap-5 text-xs font-medium uppercase tracking-[0.14em] text-white/65">
                <Link href="/racing" className="hover:text-asrt-goldLight">
                  All Racing &amp; Events →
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
                  className="asrt-card-hover group border border-white/[0.08] bg-[#0D1016] p-6"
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
                  className="asrt-card-hover group border border-white/[0.08] bg-[#0D1016] p-6"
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

      {/* 7. Single Primary Community & Discord Invitation Band */}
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
            Community Paddock
          </p>
          <h2 className="asrt-display-section mt-3 text-4xl sm:text-5xl">
            {commContent.heading || "Join The Official ASRT Discord"}
          </h2>
          <p className="mt-4 max-w-xl text-sm leading-relaxed text-white/65 sm:text-base">
            {commContent.description ||
              "Race briefings, practice lobbies, team coordination, and member verification all take place inside the official ASRT Discord server."}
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
            <span>Verified Identities · Authentic Records Only</span>
          </p>
        </div>
      </section>
      <EmailUpdatesSection pitShopPublicEnabled={pitShopPublicEnabled} />
    </div>
  );
}
