"use client";

import Link from "next/link";
import React from "react";
import { motion } from "framer-motion";
import { ArrowRight, Award, Calendar, Clock, Flag, Trophy } from "lucide-react";

import { MotorsportButton } from "@/components/ui/MotorsportButton";
import { SectionHeader } from "@/components/ui/SectionHeader";
import { sectionReveal } from "@/lib/motion";
import type { PageSection, RacingEventCard, RecentResultHighlight } from "@/types/platform";

interface RacingHighlightsSectionProps {
  section: PageSection;
  events: RacingEventCard[];
  recentResults: RecentResultHighlight[];
  sectorLabel?: string;
}

export function RacingHighlightsSection({
  section,
  events,
  recentResults,
  sectorLabel = "04",
}: RacingHighlightsSectionProps) {
  const c = section.content_json as {
    eyebrow?: string;
    heading?: string;
    description?: string;
    empty_state_title?: string;
    empty_state_copy?: string;
    cta?: { label: string; href: string };
  };

  const hasContent = events.length > 0 || recentResults.length > 0;

  return (
    <section
      id="racing-highlights"
      aria-label="Racing and Championship Highlights"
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
            sector={sectorLabel}
            eyebrow={c.eyebrow || "TRACK OPERATIONS"}
            heading={c.heading || "Racing & Championship Highlights"}
            description={c.description}
            action={
              <MotorsportButton href={c.cta?.href || "/racing"} variant="secondary">
                <span>{c.cta?.label || "Go to Racing Centre"}</span>
                <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
              </MotorsportButton>
            }
          />
        </motion.div>

        {hasContent ? (
          <div className="space-y-8">
            {events.length > 0 && (
              <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
                {events.map((event) => (
                  <article
                    key={event.id}
                    className="asrt-panel asrt-panel-chamfer flex flex-col justify-between p-6"
                  >
                    <div>
                      <div className="flex items-center justify-between gap-2 font-mono text-[11px] uppercase tracking-[0.18em]">
                        <span className="text-asrt-accent">{event.simulator.toUpperCase()}</span>
                        <span className="border border-white/15 bg-black/40 px-2 py-0.5 text-asrt-text">
                          {event.status.replace("_", " ")}
                        </span>
                      </div>
                      {event.championship_name && (
                        <p className="mt-3 font-mono text-[10px] uppercase tracking-widest text-asrt-muted">
                          {event.championship_name}
                        </p>
                      )}
                      <h3 className="mt-1 font-display text-2xl font-bold uppercase text-white">
                        {event.title}
                      </h3>
                      <p className="mt-2 text-sm text-asrt-muted">
                        {event.track_name} {event.car_class ? `· ${event.car_class}` : ""}
                      </p>
                    </div>
                    <div className="mt-6 flex items-center justify-between border-t border-white/[0.08] pt-4">
                      {event.starts_at ? (
                        <span className="flex items-center gap-2 font-mono text-xs text-asrt-muted">
                          <Clock className="h-3.5 w-3.5 text-asrt-accent" />
                          <span>{new Date(event.starts_at).toLocaleDateString()}</span>
                        </span>
                      ) : (
                        <span className="font-mono text-xs text-asrt-muted">Date TBA</span>
                      )}
                      <Link
                        href={`/racing?event=${event.slug}`}
                        className="font-mono text-xs uppercase tracking-wider text-white hover:text-asrt-accent"
                      >
                        Details &rarr;
                      </Link>
                    </div>
                  </article>
                ))}
              </div>
            )}

            {recentResults.length > 0 && (
              <div className="border border-white/[0.08] bg-asrt-surface p-6">
                <div className="mb-4 flex items-center gap-2 font-mono text-xs uppercase tracking-[0.2em] text-asrt-accent">
                  <Award className="h-4 w-4" />
                  <span>Published Verified Results Highlights</span>
                </div>
                <div className="grid gap-4 md:grid-cols-3">
                  {recentResults.map((res) => (
                    <div
                      key={`${res.event_id}-${res.position}`}
                      className="border border-white/[0.06] bg-black/40 p-4"
                    >
                      <span className="font-mono text-[10px] uppercase tracking-widest text-asrt-muted">
                        {res.simulator.toUpperCase()} · P{res.position}
                      </span>
                      <p className="mt-1 font-display text-xl font-bold uppercase text-white">
                        {res.winner_racing_name}
                      </p>
                      <p className="mt-1 text-xs text-asrt-muted">
                        {res.event_title} ({res.points_awarded} pts)
                      </p>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        ) : (
          <motion.div
            variants={sectionReveal}
            initial="hidden"
            whileInView="visible"
            viewport={{ once: true, amount: 0.05 }}
            className="grid gap-6 lg:grid-cols-12"
          >
            <div className="asrt-panel asrt-panel-chamfer flex flex-col justify-between p-8 lg:col-span-7">
              <div>
                <div className="inline-flex items-center gap-2 font-mono text-[11px] uppercase tracking-[0.2em] text-asrt-accent">
                  <Calendar className="h-3.5 w-3.5" />
                  <span>Race Control Status · Stand-By</span>
                </div>
                <h3 className="mt-4 font-display text-3xl font-bold uppercase text-white sm:text-4xl">
                  {c.empty_state_title || "Upcoming Racing Calendar Preparing for Launch"}
                </h3>
                <p className="mt-4 text-sm leading-relaxed text-asrt-muted sm:text-base">
                  {c.empty_state_copy}
                </p>
              </div>
              <div className="mt-8">
                <MotorsportButton href="/racing" variant="ghost">
                  <span>Inspect Racing System Modules</span>
                  <ArrowRight className="h-4 w-4" />
                </MotorsportButton>
              </div>
            </div>

            <div className="grid gap-4 sm:grid-cols-2 lg:col-span-5 lg:grid-cols-1">
              {[
                {
                  icon: Flag,
                  title: "Entry Lists & Briefings",
                  text: "Structured driver registration, grid capacity caps, and official track briefings.",
                },
                {
                  icon: Trophy,
                  title: "Verified Results & Standings",
                  text: "Steward-verified finishing classifications and multi-round championship points.",
                },
              ].map((item) => {
                const Icon = item.icon;
                return (
                  <div
                    key={item.title}
                    className="flex items-start gap-4 border border-white/[0.08] bg-asrt-surface p-6"
                  >
                    <div className="flex h-10 w-10 shrink-0 items-center justify-center border border-asrt-accent/30 bg-asrt-accent/10 text-asrt-accent">
                      <Icon className="h-5 w-5" />
                    </div>
                    <div>
                      <h4 className="font-display text-xl font-bold uppercase text-white">
                        {item.title}
                      </h4>
                      <p className="mt-1 text-sm text-asrt-muted">{item.text}</p>
                    </div>
                  </div>
                );
              })}
            </div>
          </motion.div>
        )}
      </div>
    </section>
  );
}
