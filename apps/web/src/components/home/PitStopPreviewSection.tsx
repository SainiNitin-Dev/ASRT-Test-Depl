"use client";

import React from "react";
import { motion } from "framer-motion";
import {
  AlertTriangle,
  ArrowRight,
  ArrowUpRight,
  CheckCircle2,
  Clock,
  IndianRupee,
  Wrench,
} from "lucide-react";

import { MotorsportButton } from "@/components/ui/MotorsportButton";
import { PitShopBrandMark } from "@/components/ui/PitShopBrandMark";
import { sectionReveal, staggerContainer, staggerItem } from "@/lib/motion";
import type { PageSection, PitStopDealCard } from "@/types/platform";

interface PitStopPreviewSectionProps {
  section: PageSection;
  deals: PitStopDealCard[];
  sectorLabel?: string;
}

function formatINR(amount: number) {
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 0,
  }).format(amount);
}

export function PitStopPreviewSection({
  section,
  deals,
  sectorLabel = "06",
}: PitStopPreviewSectionProps) {
  const c = section.content_json as {
    eyebrow?: string;
    heading?: string;
    description?: string;
    categories?: string[];
    empty_state_title?: string;
    empty_state_copy?: string;
    cta?: { label: string; href: string };
  };

  return (
    <section
      id="pit-stop"
      aria-label="ASRT Pit Stop Indian Sim-Racing Hardware"
      className="border-b border-white/[0.08] bg-asrt-bg py-24 lg:py-28"
    >
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <motion.div
          variants={sectionReveal}
          initial="hidden"
          whileInView="visible"
          viewport={{ once: true, amount: 0.05 }}
        >
          <div className="mb-10 flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
            <div>
              <div className="mb-4 inline-flex items-center gap-3 font-mono text-xs uppercase tracking-[0.22em] text-asrt-muted">
                <span className="text-asrt-accent">SEC {sectorLabel}</span>
                <span className="h-px w-6 bg-white/15" />
                <span>{c.eyebrow || "INDIA SIM-RACING MARKETPLACE"}</span>
              </div>
              <div>
                <PitShopBrandMark size="section" />
              </div>
              {c.description && (
                <p className="mt-4 max-w-2xl text-sm leading-relaxed text-asrt-muted sm:text-base">
                  {c.description}
                </p>
              )}
            </div>
            <div className="max-w-full lg:shrink-0">
              <MotorsportButton href="/pit-shop" variant="secondary">
                <span>Visit ASRT.co Pit Shop</span>
                <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
              </MotorsportButton>
            </div>
          </div>
        </motion.div>

        {/* All 10 Supported Indian Hardware Categories (including 3D-Printed Products) */}
        <motion.div
          variants={staggerContainer}
          initial="hidden"
          whileInView="visible"
          viewport={{ once: true, amount: 0.05 }}
          className="mb-8 grid grid-cols-2 gap-2.5 sm:grid-cols-3 lg:grid-cols-5"
        >
          {(c.categories || []).map((cat) => (
            <motion.div
              key={cat}
              variants={staggerItem}
              className="border border-white/[0.08] bg-asrt-surface/80 px-3.5 py-3 text-center font-mono text-[11px] uppercase tracking-wider text-asrt-text"
            >
              {cat}
            </motion.div>
          ))}
        </motion.div>

        {deals.length > 0 ? (
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {deals.map((deal) => (
              <article
                key={deal.id}
                className="asrt-panel asrt-panel-chamfer flex flex-col justify-between overflow-hidden p-6"
              >
                <div>
                  {deal.image_url && (
                    <img
                      src={deal.image_url}
                      alt={deal.title}
                      loading="lazy"
                      className="mb-4 aspect-[16/10] w-full rounded-sm border border-white/10 object-cover"
                    />
                  )}
                  <div className="flex items-center justify-between gap-2 font-mono text-[10px] uppercase tracking-wider text-asrt-muted">
                    <span>{deal.retailer_name}</span>
                    <span className="text-asrt-accent">
                      {deal.availability_status.replace("_", " ")}
                    </span>
                  </div>
                  <h3 className="mt-2.5 font-display text-2xl font-bold uppercase text-white">
                    {deal.title}
                  </h3>
                  <p className="mt-3 font-mono text-2xl font-semibold text-white">
                    {formatINR(deal.price_inr)}
                  </p>
                  {deal.is_stale && (
                    <p className="mt-2 inline-flex items-center gap-1.5 border border-amber-500/35 bg-amber-500/10 px-2 py-1 font-mono text-[10px] uppercase tracking-wider text-amber-300">
                      <AlertTriangle className="h-3 w-3" />
                      <span>Stale · Verify Price</span>
                    </p>
                  )}
                </div>

                <div className="mt-6 border-t border-white/[0.08] pt-4">
                  <div className="flex items-center gap-1.5 font-mono text-[10px] text-asrt-muted">
                    <Clock className="h-3 w-3" />
                    <span>Checked {new Date(deal.last_checked_at).toLocaleDateString()}</span>
                  </div>
                  <a
                    href={deal.product_url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="mt-3 inline-flex items-center gap-1.5 font-mono text-xs uppercase tracking-wider text-asrt-accent hover:text-asrt-accentHover"
                  >
                    <span>View at Retailer</span>
                    <ArrowUpRight className="h-3.5 w-3.5" />
                  </a>
                </div>
              </article>
            ))}
          </div>
        ) : (
          <motion.div
            variants={sectionReveal}
            initial="hidden"
            whileInView="visible"
            viewport={{ once: true, amount: 0.05 }}
            className="asrt-panel asrt-panel-chamfer grid gap-8 p-8 lg:grid-cols-12 lg:items-center lg:p-10"
          >
            <div className="lg:col-span-7">
              <div className="inline-flex items-center gap-2 font-mono text-[11px] uppercase tracking-[0.2em] text-asrt-accent">
                <Wrench className="h-3.5 w-3.5" />
                <span>INR Verified Listings · Zero Fabricated Discounts</span>
              </div>
              <h3 className="mt-4 font-display text-3xl font-bold uppercase text-white sm:text-4xl">
                {c.empty_state_title || "Verified Indian Sim-Racing Listings Launching Soon"}
              </h3>
              <p className="mt-3 text-sm leading-relaxed text-asrt-muted sm:text-base">
                {c.empty_state_copy}
              </p>
            </div>

            <div className="space-y-3 border-t border-white/[0.08] pt-6 lg:col-span-5 lg:border-l lg:border-t-0 lg:pl-8 lg:pt-0">
              <div className="flex items-center gap-3 text-sm text-asrt-text">
                <IndianRupee className="h-4 w-4 shrink-0 text-asrt-accent" />
                <span>Transparent INR pricing with retailer attribution</span>
              </div>
              <div className="flex items-center gap-3 text-sm text-asrt-text">
                <CheckCircle2 className="h-4 w-4 shrink-0 text-asrt-accent" />
                <span>Authorised feeds, partner submissions, or approved manual data only</span>
              </div>
              <div className="flex items-center gap-3 text-sm text-asrt-text">
                <Clock className="h-4 w-4 shrink-0 text-asrt-accent" />
                <span>Last-checked date &amp; automatic stale-listing badges on every item</span>
              </div>
            </div>
          </motion.div>
        )}
      </div>
    </section>
  );
}
