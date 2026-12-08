"use client";

import Link from "next/link";
import React from "react";
import { motion } from "framer-motion";
import { ArrowRight, ArrowUpRight, Award, Building2, Handshake } from "lucide-react";

import { MotorsportButton } from "@/components/ui/MotorsportButton";
import { SectionHeader } from "@/components/ui/SectionHeader";
import { sectionReveal } from "@/lib/motion";
import type { DirectoryCard, PageSection } from "@/types/platform";

interface PartnersSponsorsSectionProps {
  section: PageSection;
  partners: DirectoryCard[];
  collaborators: DirectoryCard[];
  sponsors: DirectoryCard[];
  sectorLabel?: string;
}

function DirectoryColumn({
  title,
  badge,
  icon,
  items,
  emptyCopy,
  baseHref,
  ctaLabel,
}: {
  title: string;
  badge: string;
  icon: React.ReactNode;
  items: DirectoryCard[];
  emptyCopy: string;
  baseHref: string;
  ctaLabel: string;
}) {
  return (
    <motion.div
      variants={sectionReveal}
      initial="hidden"
      whileInView="visible"
      viewport={{ once: true, amount: 0.05 }}
      className="asrt-panel asrt-panel-chamfer flex flex-col justify-between p-7"
    >
      <div>
        <div className="flex items-center justify-between gap-2 border-b border-white/[0.08] pb-4">
          <div className="flex items-center gap-2.5">
            {icon}
            <h3 className="font-display text-2xl font-bold uppercase tracking-wide text-white">
              {title}
            </h3>
          </div>
          <span className="font-mono text-[10px] uppercase tracking-widest text-asrt-muted">
            {badge}
          </span>
        </div>

        {items.length > 0 ? (
          <div className="mt-5 space-y-3.5">
            {items.map((entry) => (
              <div
                key={entry.id}
                className="border border-white/[0.07] bg-black/40 p-4 transition-colors hover:border-white/20"
              >
                <div className="flex items-center justify-between gap-3">
                  <div className="flex items-center gap-3">
                    {entry.logo_url && (
                      <img
                        src={entry.logo_url}
                        alt={`${entry.name} logo`}
                        loading="lazy"
                        className="h-8 w-8 rounded-sm object-contain"
                      />
                    )}
                    <div>
                      <Link
                        href={`${baseHref}?slug=${entry.slug}`}
                        className="font-display text-xl font-bold uppercase text-white hover:text-asrt-accent"
                      >
                        {entry.name}
                      </Link>
                      {entry.category_label && (
                        <p className="font-mono text-[10px] uppercase tracking-wider text-asrt-accent">
                          {entry.category_label}
                        </p>
                      )}
                    </div>
                  </div>
                  {entry.website_url && (
                    <a
                      href={entry.website_url}
                      target="_blank"
                      rel="noopener noreferrer"
                      aria-label={`Visit ${entry.name} official website`}
                      className="text-asrt-muted transition-colors hover:text-white"
                    >
                      <ArrowUpRight className="h-4 w-4" />
                    </a>
                  )}
                </div>
                {entry.tagline && (
                  <p className="mt-2 text-xs leading-relaxed text-asrt-muted">{entry.tagline}</p>
                )}
              </div>
            ))}
          </div>
        ) : (
          <div className="mt-6 border border-dashed border-white/15 bg-black/30 p-5">
            <p className="font-mono text-[11px] uppercase tracking-wider text-white">
              Approved Directory Ready
            </p>
            <p className="mt-2 text-xs leading-relaxed text-asrt-muted">{emptyCopy}</p>
          </div>
        )}
      </div>

      <div className="mt-7 border-t border-white/[0.08] pt-4">
        <MotorsportButton href={baseHref} variant="ghost">
          <span>{ctaLabel}</span>
          <ArrowRight className="h-4 w-4" />
        </MotorsportButton>
      </div>
    </motion.div>
  );
}

export function PartnersSponsorsSection({
  section,
  partners,
  collaborators,
  sponsors,
  sectorLabel = "05",
}: PartnersSponsorsSectionProps) {
  const c = section.content_json as {
    eyebrow?: string;
    heading?: string;
    description?: string;
    partners_empty_copy?: string;
    collaborators_empty_copy?: string;
    sponsors_empty_copy?: string;
    partner_cta?: { label: string; href: string };
    collaborator_cta?: { label: string; href: string };
    sponsor_cta?: { label: string; href: string };
    explore_all_cta?: { label: string; href: string };
    enquiry_cta?: { label: string; href: string };
  };

  return (
    <section
      id="partners-sponsors"
      aria-label="Partners, Collaborators and Sponsors"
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
            eyebrow={c.eyebrow || "ECOSYSTEM & SUPPORT"}
            heading={c.heading || "Partners, Collaborators & Sponsors"}
            description={c.description}
            action={
              <div className="flex flex-wrap gap-3">
                <MotorsportButton
                  href={c.explore_all_cta?.href || "/partners"}
                  variant="secondary"
                >
                  <span>{c.explore_all_cta?.label || "Explore All Partnerships"}</span>
                  <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
                </MotorsportButton>
                <MotorsportButton
                  href={c.enquiry_cta?.href || "/contact?type=partnership"}
                  variant="primary"
                >
                  <span>{c.enquiry_cta?.label || "Partnership Enquiries"}</span>
                </MotorsportButton>
              </div>
            }
          />
        </motion.div>

        {/* Three Independently Managed Directories */}
        <div className="grid gap-6 lg:grid-cols-3">
          <DirectoryColumn
            title="Official Partners"
            badge="PARTNERS"
            icon={<Building2 className="h-4 w-4 text-asrt-accent" />}
            items={partners}
            emptyCopy={
              c.partners_empty_copy ||
              "Approved official business partners will appear here once published."
            }
            baseHref={c.partner_cta?.href || "/partners"}
            ctaLabel={c.partner_cta?.label || "Official Partners"}
          />

          <DirectoryColumn
            title="Collaborators"
            badge="COMMUNITY"
            icon={<Handshake className="h-4 w-4 text-asrt-accent" />}
            items={collaborators}
            emptyCopy={
              c.collaborators_empty_copy ||
              "Approved creators, communities, and collaborating teams will appear here once published."
            }
            baseHref={c.collaborator_cta?.href || "/collaborators"}
            ctaLabel={c.collaborator_cta?.label || "Collaborators"}
          />

          <DirectoryColumn
            title="Sponsors"
            badge="SPONSORS"
            icon={<Award className="h-4 w-4 text-asrt-accent" />}
            items={sponsors}
            emptyCopy={
              c.sponsors_empty_copy ||
              "Approved official sponsors and campaign partners will appear here once published."
            }
            baseHref={c.sponsor_cta?.href || "/sponsors"}
            ctaLabel={c.sponsor_cta?.label || "Sponsors"}
          />
        </div>
      </div>
    </section>
  );
}
