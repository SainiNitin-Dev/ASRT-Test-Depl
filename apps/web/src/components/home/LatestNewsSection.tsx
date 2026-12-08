"use client";

import React, { useState } from "react";
import { motion } from "framer-motion";
import { ArrowRight, CheckCircle2, Mail, Newspaper } from "lucide-react";

import { MotorsportButton } from "@/components/ui/MotorsportButton";
import { SectionHeader } from "@/components/ui/SectionHeader";
import { subscribeNewsletter } from "@/lib/api";
import { sectionReveal } from "@/lib/motion";
import type { NewsCard, PageSection } from "@/types/platform";

interface LatestNewsSectionProps {
  section: PageSection;
  articles: NewsCard[];
}

export function LatestNewsSection({ section, articles }: LatestNewsSectionProps) {
  const c = section.content_json as {
    eyebrow?: string;
    heading?: string;
    description?: string;
    empty_state_title?: string;
    empty_state_copy?: string;
    cta?: { label: string; href: string };
  };

  const [email, setEmail] = useState("");
  const [consent, setConsent] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [statusMessage, setStatusMessage] = useState<{
    type: "success" | "error";
    text: string;
  } | null>(null);

  async function handleSubscribe(e: React.FormEvent) {
    e.preventDefault();
    if (!consent) {
      setStatusMessage({
        type: "error",
        text: "Please tick the explicit consent checkbox to subscribe.",
      });
      return;
    }
    setSubmitting(true);
    setStatusMessage(null);
    try {
      const res = await subscribeNewsletter(email, consent);
      setStatusMessage({
        type: "success",
        text: res.message || "Subscribed with explicit opt-in consent.",
      });
      setEmail("");
      setConsent(false);
    } catch (err) {
      setStatusMessage({
        type: "error",
        text: err instanceof Error ? err.message : "Subscription failed.",
      });
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <section
      id="latest-news"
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
            sector="07"
            eyebrow={c.eyebrow || "PADDOCK BRIEFING"}
            heading={c.heading || "Latest News & Announcements"}
            description={c.description}
            action={
              <MotorsportButton href={c.cta?.href || "/news"} variant="secondary">
                <span>{c.cta?.label || "Visit Newsroom"}</span>
                <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
              </MotorsportButton>
            }
          />
        </motion.div>

        <div className="grid gap-8 lg:grid-cols-12">
          {/* Articles / Honest Newsroom Launch State */}
          <div className="lg:col-span-8">
            {articles.length > 0 ? (
              <div className="grid gap-6 sm:grid-cols-2">
                {articles.map((article) => (
                  <article
                    key={article.id}
                    className="asrt-panel asrt-panel-chamfer flex flex-col justify-between p-6"
                  >
                    <div>
                      <span className="font-mono text-[11px] uppercase tracking-[0.2em] text-asrt-accent">
                        {article.category}
                      </span>
                      <h3 className="mt-3 font-display text-2xl font-bold uppercase text-white">
                        {article.title}
                      </h3>
                      <p className="mt-3 text-sm leading-relaxed text-asrt-muted">
                        {article.excerpt}
                      </p>
                    </div>
                    {article.published_at && (
                      <p className="mt-6 border-t border-white/[0.08] pt-4 font-mono text-[11px] text-asrt-muted">
                        {new Date(article.published_at).toLocaleDateString()}
                      </p>
                    )}
                  </article>
                ))}
              </div>
            ) : (
              <div className="asrt-panel asrt-panel-chamfer flex h-full flex-col justify-between p-8">
                <div>
                  <div className="inline-flex items-center gap-2 font-mono text-[11px] uppercase tracking-[0.2em] text-asrt-accent">
                    <Newspaper className="h-3.5 w-3.5" />
                    <span>Editorial System Online</span>
                  </div>
                  <h3 className="mt-4 font-display text-3xl font-bold uppercase text-white">
                    {c.empty_state_title || "Newsroom Ready for First Dispatch"}
                  </h3>
                  <p className="mt-3 max-w-xl text-sm leading-relaxed text-asrt-muted sm:text-base">
                    {c.empty_state_copy}
                  </p>
                </div>

                <div className="mt-8 flex flex-wrap gap-2.5 border-t border-white/[0.08] pt-6 font-mono text-[11px] uppercase tracking-wider text-asrt-muted">
                  <span className="border border-white/10 bg-black/40 px-3 py-1">Drafts</span>
                  <span className="border border-white/10 bg-black/40 px-3 py-1">Scheduled Publish</span>
                  <span className="border border-white/10 bg-black/40 px-3 py-1">Categories</span>
                  <span className="border border-white/10 bg-black/40 px-3 py-1">Images &amp; Video</span>
                </div>
              </div>
            )}
          </div>

          {/* Explicit-Consent Newsletter Subscription Card */}
          <div className="lg:col-span-4">
            <div className="asrt-panel h-full p-7">
              <div className="flex items-center gap-2 font-mono text-[11px] uppercase tracking-[0.2em] text-asrt-accent">
                <Mail className="h-3.5 w-3.5" />
                <span>Paddock Dispatch</span>
              </div>
              <h3 className="mt-3 font-display text-2xl font-bold uppercase text-white">
                Optional Email Updates
              </h3>
              <p className="mt-2 text-xs leading-relaxed text-asrt-muted">
                Receive championship announcements and major news only when you explicitly opt in. One-click unsubscribe included on every message.
              </p>

              <form onSubmit={handleSubscribe} className="mt-5 space-y-4">
                <div>
                  <label htmlFor="newsletter-email" className="sr-only">
                    Email address
                  </label>
                  <input
                    id="newsletter-email"
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="driver@example.com"
                    className="w-full border border-white/15 bg-black/50 px-3.5 py-2.5 text-sm text-white placeholder:text-asrt-muted/60 focus:border-asrt-accent focus:outline-none"
                  />
                </div>

                <label className="flex cursor-pointer items-start gap-2.5 text-xs text-asrt-muted">
                  <input
                    type="checkbox"
                    checked={consent}
                    onChange={(e) => setConsent(e.target.checked)}
                    className="mt-0.5 h-4 w-4 accent-[#E10600]"
                  />
                  <span>
                    I explicitly consent to receive ASRT email announcements and understand I can unsubscribe at any time.
                  </span>
                </label>

                <button
                  type="submit"
                  disabled={submitting}
                  className="asrt-panel-chamfer w-full bg-asrt-accent px-4 py-3 font-mono text-xs font-semibold uppercase tracking-[0.16em] text-white transition-colors hover:bg-asrt-accentHover disabled:opacity-50"
                >
                  {submitting ? "Recording Consent..." : "Subscribe to Dispatch"}
                </button>

                {statusMessage && (
                  <p
                    role="status"
                    className={`flex items-start gap-2 text-xs ${
                      statusMessage.type === "success"
                        ? "text-emerald-400"
                        : "text-red-400"
                    }`}
                  >
                    {statusMessage.type === "success" && (
                      <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" />
                    )}
                    <span>{statusMessage.text}</span>
                  </p>
                )}
              </form>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
