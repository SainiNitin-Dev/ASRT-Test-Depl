"use client";

import React from "react";
import { motion } from "framer-motion";
import { ArrowRight, Award, Building2, Handshake } from "lucide-react";

import { MotorsportButton } from "@/components/ui/MotorsportButton";
import { SectionHeader } from "@/components/ui/SectionHeader";
import { sectionReveal } from "@/lib/motion";
import type { DirectoryCard, PageSection } from "@/types/platform";

interface PartnersSponsorsSectionProps {
  section: PageSection;
  partners: DirectoryCard[];
  sponsors: DirectoryCard[];
}

export function PartnersSponsorsSection({
  section,
  partners,
  sponsors,
}: PartnersSponsorsSectionProps) {
  const c = section.content_json as {
    eyebrow?: string;
    heading?: string;
    description?: string;
    partners_empty_copy?: string;
    sponsors_empty_copy?: string;
    partner_cta?: { label: string; href: string };
    sponsor_cta?: { label: string; href: string };
    enquiry_cta?: { label: string; href: string };
  };

  return (
    <section
      id="partners-sponsors"
      className="border-b border-white/[0.08] bg-asrt-bg py-24 lg:py-28"
    >
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <motion.div
          variants={sectionReveal}
          initial="hidden"
          whileInView="visible"
          viewport={{ once: true, amount: 0.05 }}
        >
          <SectionHeader
            sector="06"
            eyebrow={c.eyebrow || "ECOSYSTEM & SUPPORT"}
            heading={c.heading || "Partners, Sponsors & Collaborators"}
            description={c.description}
            action={
              <MotorsportButton
                href={c.enquiry_cta?.href || "/contact?type=partnership"}
                variant="secondary"
              >
                <span>{c.enquiry_cta?.label || "Partnership Enquiries"}</span>
                <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
              </MotorsportButton>
            }
          />
        </motion.div>

        {/* Strictly Separate Partners & Sponsors Showcases */}
        <div className="grid gap-6 lg:grid-cols-2">
          {/* Approved Business Partners */}
          <motion.div
            variants={sectionReveal}
            initial="hidden"
            whileInView="visible"
            viewport={{ once: true, amount: 0.05 }}
            className="asrt-panel asrt-panel-chamfer flex flex-col justify-between p-8"
          >
            <div>
              <div className="flex items-center justify-between border-b border-white/[0.08] pb-4">
                <div className="flex items-center gap-2.5">
                  <Building2 className="h-4 w-4 text-asrt-accent" />
                  <h3 className="font-display text-2xl font-bold uppercase tracking-wide text-white">
                    Approved Business Partners
                  </h3>
                </div>
                <span className="font-mono text-[10px] uppercase tracking-widest text-asrt-muted">
                  INDEPENDENT DIRECTORY
                </span>
              </div>

              {partners.length > 0 ? (
                <div className="mt-6 grid gap-4 sm:grid-cols-2">
                  {partners.map((partner) => (
                    <div
                      key={partner.id}
                      className="border border-white/[0.07] bg-black/40 p-4"
                    >
                      <p className="font-display text-xl font-bold uppercase text-white">
                        {partner.name}
                      </p>
                      <p className="mt-1 text-xs text-asrt-muted">{partner.tagline}</p>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="mt-6 border border-dashed border-white/15 bg-black/30 p-6">
                  <p className="font-mono text-xs uppercase tracking-wider text-white">
                    Partner Showcase Ready
                  </p>
                  <p className="mt-2 text-sm leading-relaxed text-asrt-muted">
                    {c.partners_empty_copy}
                  </p>
                </div>
              )}
            </div>

            <div className="mt-8 border-t border-white/[0.08] pt-5">
              <MotorsportButton href={c.partner_cta?.href || "/partners"} variant="ghost">
                <span>{c.partner_cta?.label || "Partners Directory"}</span>
                <ArrowRight className="h-4 w-4" />
              </MotorsportButton>
            </div>
          </motion.div>

          {/* Official Sponsors */}
          <motion.div
            variants={sectionReveal}
            initial="hidden"
            whileInView="visible"
            viewport={{ once: true, amount: 0.05 }}
            className="asrt-panel asrt-panel-chamfer flex flex-col justify-between p-8"
          >
            <div>
              <div className="flex items-center justify-between border-b border-white/[0.08] pb-4">
                <div className="flex items-center gap-2.5">
                  <Award className="h-4 w-4 text-asrt-accent" />
                  <h3 className="font-display text-2xl font-bold uppercase tracking-wide text-white">
                    Official Sponsors
                  </h3>
                </div>
                <span className="font-mono text-[10px] uppercase tracking-widest text-asrt-muted">
                  INDEPENDENT DIRECTORY
                </span>
              </div>

              {sponsors.length > 0 ? (
                <div className="mt-6 grid gap-4 sm:grid-cols-2">
                  {sponsors.map((sponsor) => (
                    <div
                      key={sponsor.id}
                      className="border border-white/[0.07] bg-black/40 p-4"
                    >
                      <p className="font-display text-xl font-bold uppercase text-white">
                        {sponsor.name}
                      </p>
                      <p className="mt-1 text-xs text-asrt-muted">{sponsor.tagline}</p>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="mt-6 border border-dashed border-white/15 bg-black/30 p-6">
                  <p className="font-mono text-xs uppercase tracking-wider text-white">
                    Sponsor Showcase Ready
                  </p>
                  <p className="mt-2 text-sm leading-relaxed text-asrt-muted">
                    {c.sponsors_empty_copy}
                  </p>
                </div>
              )}
            </div>

            <div className="mt-8 border-t border-white/[0.08] pt-5">
              <MotorsportButton href={c.sponsor_cta?.href || "/sponsors"} variant="ghost">
                <span>{c.sponsor_cta?.label || "Sponsors Directory"}</span>
                <ArrowRight className="h-4 w-4" />
              </MotorsportButton>
            </div>
          </motion.div>
        </div>

        {/* Dedicated Collaborators Strip */}
        <div className="mt-6 flex flex-col items-start justify-between gap-4 border border-white/[0.08] bg-asrt-surface px-6 py-5 sm:flex-row sm:items-center">
          <div className="flex items-center gap-3">
            <Handshake className="h-5 w-5 shrink-0 text-asrt-accent" />
            <p className="text-sm text-asrt-muted">
              <strong className="font-semibold text-white">Collaborators Directory:</strong>{" "}
              Creators, sim-racing communities, teams, and organisations are managed separately from Partners and Sponsors.
            </p>
          </div>
          <MotorsportButton href="/collaborators" variant="ghost" className="shrink-0">
            <span>View Collaborators</span>
            <ArrowRight className="h-4 w-4" />
          </MotorsportButton>
        </div>
      </div>
    </section>
  );
}
