"use client";

import Link from "next/link";
import React from "react";
import { motion } from "framer-motion";
import { ArrowRight, BadgeCheck, Camera, ShieldCheck, User, UserPlus } from "lucide-react";

import { MotorsportButton } from "@/components/ui/MotorsportButton";
import { SectionHeader } from "@/components/ui/SectionHeader";
import { sectionReveal, staggerContainer, staggerItem } from "@/lib/motion";
import type { DriverCard, PageSection } from "@/types/platform";

interface FeaturedDriversSectionProps {
  section: PageSection;
  drivers: DriverCard[];
  sectorLabel?: string;
}

export function FeaturedDriversSection({
  section,
  drivers,
  sectorLabel = "03",
}: FeaturedDriversSectionProps) {
  const c = section.content_json as {
    eyebrow?: string;
    heading?: string;
    description?: string;
    empty_state_title?: string;
    empty_state_copy?: string;
    cta?: { label: string; href: string };
  };

  return (
    <section
      id="featured-drivers"
      aria-label="Featured ASRT Drivers"
      className="border-b border-white/[0.08] bg-asrt-surface py-24 lg:py-28"
    >
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <motion.div
          variants={sectionReveal}
          initial="hidden"
          whileInView="visible"
          viewport={{ once: true, amount: 0.05 }}
        >
          <SectionHeader
            sector={sectorLabel}
            eyebrow={c.eyebrow || "THE GRID"}
            heading={c.heading || "Featured ASRT Drivers"}
            description={c.description}
            action={
              <MotorsportButton href={c.cta?.href || "/drivers"} variant="secondary">
                <span>{c.cta?.label || "View All Drivers"}</span>
                <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
              </MotorsportButton>
            }
          />
        </motion.div>

        {drivers.length > 0 ? (
          <motion.div
            variants={staggerContainer}
            initial="hidden"
            whileInView="visible"
            viewport={{ once: true, amount: 0.05 }}
            className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3"
          >
            {drivers.map((driver) => (
              <motion.article
                key={driver.id}
                variants={staggerItem}
                className="asrt-panel asrt-panel-chamfer group flex flex-col justify-between overflow-hidden p-6 transition-all hover:border-asrt-accent/60"
              >
                <div>
                  <div className="flex items-start justify-between gap-4">
                    <div className="flex items-center gap-3.5">
                      {driver.approved_image_url ? (
                        <img
                          src={driver.approved_image_url}
                          alt={`${driver.racing_name} approved profile portrait`}
                          loading="lazy"
                          className="h-14 w-14 rounded-sm border border-white/15 object-cover"
                        />
                      ) : (
                        <div className="flex h-14 w-14 items-center justify-center rounded-sm border border-white/10 bg-black/50 text-asrt-muted">
                          <User className="h-6 w-6" />
                        </div>
                      )}
                      <div>
                        <span className="font-mono text-[10px] uppercase tracking-[0.2em] text-asrt-muted">
                          {driver.country_code || "ASRT DRIVER"}
                          {driver.is_sim_shepherd ? " · SIM SHEPHERDS" : ""}
                        </span>
                        <h3 className="mt-0.5 font-display text-2xl font-bold uppercase text-white">
                          {driver.racing_name}
                        </h3>
                      </div>
                    </div>

                    {driver.car_number && (
                      <span className="font-display text-3xl font-extrabold text-asrt-accent">
                        #{driver.car_number}
                      </span>
                    )}
                  </div>

                  {driver.bio && (
                    <p className="mt-4 line-clamp-2 text-sm text-asrt-muted">{driver.bio}</p>
                  )}

                  <div className="mt-5 flex flex-wrap gap-2">
                    {driver.steam_verified && (
                      <span className="inline-flex items-center gap-1 border border-emerald-500/30 bg-emerald-500/10 px-2.5 py-1 font-mono text-[10px] uppercase tracking-wider text-emerald-300">
                        <BadgeCheck className="h-3 w-3" />
                        Steam Verified
                      </span>
                    )}
                    {driver.simulators.map((sim) => (
                      <span
                        key={sim.simulator}
                        className="border border-white/10 bg-black/40 px-2.5 py-1 font-mono text-[10px] uppercase tracking-wider text-asrt-text"
                      >
                        {sim.simulator.toUpperCase()} ·{" "}
                        {sim.verification_status === "verified" ? "Verified" : "Self-Declared"}
                      </span>
                    ))}
                  </div>
                </div>

                <div className="mt-6 border-t border-white/[0.08] pt-4">
                  <Link
                    href={`/drivers?slug=${driver.slug}`}
                    className="inline-flex items-center gap-2 font-mono text-xs uppercase tracking-[0.16em] text-white transition-colors group-hover:text-asrt-accent"
                  >
                    <span>View Driver Profile</span>
                    <ArrowRight className="h-3.5 w-3.5" />
                  </Link>
                </div>
              </motion.article>
            ))}
          </motion.div>
        ) : (
          <motion.div
            variants={sectionReveal}
            initial="hidden"
            whileInView="visible"
            viewport={{ once: true, amount: 0.05 }}
            className="asrt-panel asrt-panel-chamfer overflow-hidden"
          >
            <div className="grid lg:grid-cols-12">
              <div className="border-b border-white/[0.08] p-8 lg:col-span-7 lg:border-b-0 lg:border-r lg:p-10">
                <span className="inline-flex items-center gap-2 border border-asrt-accent/30 bg-asrt-accent/10 px-3 py-1 font-mono text-[11px] uppercase tracking-[0.2em] text-asrt-accent">
                  <ShieldCheck className="h-3.5 w-3.5" />
                  <span>Authentic Profiles Only</span>
                </span>

                <h3 className="mt-5 font-display text-3xl font-bold uppercase text-white sm:text-4xl">
                  {c.empty_state_title || "Driver Roster Onboarding Open"}
                </h3>
                <p className="mt-4 max-w-xl text-sm leading-relaxed text-asrt-muted sm:text-base">
                  {c.empty_state_copy}
                </p>

                <div className="mt-8 flex flex-wrap gap-4">
                  <MotorsportButton href="/drivers#steam-login" variant="primary">
                    <UserPlus className="h-4 w-4" />
                    <span>Sign In With Steam</span>
                  </MotorsportButton>
                  <MotorsportButton href="/drivers" variant="secondary">
                    <Camera className="h-4 w-4" />
                    <span>View All Drivers</span>
                  </MotorsportButton>
                </div>
              </div>

              <div className="bg-black/35 p-8 lg:col-span-5 lg:p-10">
                <p className="font-mono text-xs uppercase tracking-[0.2em] text-white">
                  Driver Privacy &amp; Verification Guarantees
                </p>
                <div className="mt-6 space-y-5">
                  <div className="border-l-2 border-asrt-accent pl-4">
                    <h4 className="font-display text-lg font-bold uppercase text-white">
                      Server-Side Steam OpenID Verification
                    </h4>
                    <p className="mt-1 text-xs leading-relaxed text-asrt-muted">
                      Verifies Steam account ownership without fabricating game ownership or exposing private identifiers.
                    </p>
                  </div>
                  <div className="border-l-2 border-white/25 pl-4">
                    <h4 className="font-display text-lg font-bold uppercase text-white">
                      Opt-In Public &amp; Country Controls
                    </h4>
                    <p className="mt-1 text-xs leading-relaxed text-asrt-muted">
                      Drivers control public listing visibility and country display; admins control featured card order.
                    </p>
                  </div>
                  <div className="border-l-2 border-white/25 pl-4">
                    <h4 className="font-display text-lg font-bold uppercase text-white">
                      Consent-First Approved Portraits
                    </h4>
                    <p className="mt-1 text-xs leading-relaxed text-asrt-muted">
                      Original uploads stay preserved; generated portraits never publish without explicit driver approval.
                    </p>
                  </div>
                </div>
              </div>
            </div>
          </motion.div>
        )}
      </div>
    </section>
  );
}
