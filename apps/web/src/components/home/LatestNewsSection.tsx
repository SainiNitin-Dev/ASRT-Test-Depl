"use client";

import Link from "next/link";
import React, { useRef, useState } from "react";
import { ArrowRight, Mail, Newspaper } from "lucide-react";

import { FieldError, Notice } from "@/components/ui/Feedback";
import { MotorsportButton } from "@/components/ui/MotorsportButton";
import { SectionHeader } from "@/components/ui/SectionHeader";
import { subscribeNewsletter } from "@/lib/api";
import type { NewsCard, PageSection } from "@/types/platform";

interface LatestNewsSectionProps {
  section: PageSection;
  articles: NewsCard[];
  sectorLabel?: string;
}

export function LatestNewsSection({
  section,
  articles,
  sectorLabel = "07",
}: LatestNewsSectionProps) {
  const c = section.content_json as {
    eyebrow?: string;
    heading?: string;
    description?: string;
    categories?: string[];
    empty_state_title?: string;
    empty_state_copy?: string;
    cta?: { label: string; href: string };
  };

  const [email, setEmail] = useState("");
  const [consent, setConsent] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const inFlight = useRef(false);
  const [fieldErrors, setFieldErrors] = useState({ email: "", consent: "" });
  const [statusMessage, setStatusMessage] = useState<{
    type: "success" | "error";
    text: string;
  } | null>(null);

  const featuredArticle = articles[0] || null;
  const secondaryArticles = articles.slice(1);

  async function handleSubscribe(e: React.FormEvent) {
    e.preventDefault();
    if (inFlight.current) return;
    const form = e.currentTarget as HTMLFormElement;
    const address = form.querySelector<HTMLInputElement>("#newsletter-email");
    const errors = {
      email: address?.validationMessage || "",
      consent: consent ? "" : "Confirm you want to receive these updates.",
    };
    setFieldErrors(errors);
    if (errors.email || errors.consent) {
      (errors.email ? address : form.querySelector<HTMLInputElement>("input[type=checkbox]"))?.focus();
      return;
    }
    inFlight.current = true;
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
      inFlight.current = false;
      setSubmitting(false);
    }
  }

  return (
    <section
      id="latest-news"
      aria-label="Latest News and Announcements"
      className="border-b border-white/[0.08] bg-asrt-surface py-16 lg:py-20"
    >
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div
        >
          <SectionHeader
            sector={sectorLabel}
            eyebrow={c.eyebrow || "PADDOCK BRIEFING"}
            heading={c.heading || "Latest News & Announcements"}
            description={c.description}
            action={
              <MotorsportButton href={c.cta?.href || "/news"} variant="secondary">
                <span>{c.cta?.label || "View All News"}</span>
                <ArrowRight className="h-4 w-4" />
              </MotorsportButton>
            }
          />
        </div>

        <div className="grid gap-8 lg:grid-cols-12">
          {/* Articles / Featured Dispatch / Honest Empty State */}
          <div className="lg:col-span-8">
            {featuredArticle ? (
              <div className="space-y-6">
                {/* Featured Article Card */}
                <article className="asrt-panel overflow-hidden p-7">
                  {featuredArticle.cover_image_url && (
                    <img
                      src={featuredArticle.cover_image_url}
                      alt={featuredArticle.title}
                      loading="lazy"
                      className="mb-5 aspect-[16/7] w-full rounded-sm object-cover"
                    />
                  )}
                  <div className="flex flex-wrap items-center justify-between gap-2 text-sm">
                    <span className="text-asrt-muted">{featuredArticle.category}</span>
                    {featuredArticle.published_at && (
                      <span className="text-asrt-muted">
                        {new Date(featuredArticle.published_at).toLocaleDateString()}
                      </span>
                    )}
                  </div>
                  <h3 className="mt-3 asrt-display-section text-3xl text-white sm:text-4xl">
                    <Link
                      href={`/news?slug=${featuredArticle.slug}`}
                      className="transition-colors hover:underline"
                    >
                      {featuredArticle.title}
                    </Link>
                  </h3>
                  <p className="mt-3 text-sm leading-relaxed text-asrt-muted sm:text-base">
                    {featuredArticle.excerpt}
                  </p>
                  <div className="mt-5">
                    <Link
                      href={`/news?slug=${featuredArticle.slug}`}
                      className="inline-flex items-center gap-2 text-xs text-white hover:underline"
                    >
                      <span>Read Dispatch</span>
                      <ArrowRight className="h-3.5 w-3.5" />
                    </Link>
                  </div>
                </article>

                {secondaryArticles.length > 0 && (
                  <div className="grid gap-5 sm:grid-cols-2">
                    {secondaryArticles.map((article) => (
                      <article
                        key={article.id}
                        className="asrt-panel flex flex-col justify-between p-6"
                      >
                        <div>
                          <span className="text-sm text-asrt-muted">
                            {article.category}
                          </span>
                          <h4 className="mt-2 asrt-display-section text-2xl text-white">
                            <Link
                              href={`/news?slug=${article.slug}`}
                              className="hover:underline"
                            >
                              {article.title}
                            </Link>
                          </h4>
                          <p className="mt-2 line-clamp-2 text-sm text-asrt-muted">
                            {article.excerpt}
                          </p>
                        </div>
                        {article.published_at && (
                          <p className="mt-5 border-t border-white/[0.08] pt-3 text-sm text-asrt-muted">
                            {new Date(article.published_at).toLocaleDateString()}
                          </p>
                        )}
                      </article>
                    ))}
                  </div>
                )}
              </div>
            ) : (
              <div className="asrt-panel flex h-full flex-col justify-between p-8">
                <div>
                  <div className="inline-flex items-center gap-2 text-sm text-asrt-muted">
                    <Newspaper className="h-3.5 w-3.5" />
                    <span>Editorial System Online · Published Articles Only</span>
                  </div>
                  <h3 className="mt-4 asrt-display-section text-3xl text-white">
                    {c.empty_state_title || "Newsroom Ready for First Published Dispatch"}
                  </h3>
                  <p className="mt-3 max-w-xl text-sm leading-relaxed text-asrt-muted sm:text-base">
                    {c.empty_state_copy}
                  </p>
                </div>

                <div className="mt-8 border-t border-white/[0.08] pt-6">
                  <p className="mb-3 text-sm text-asrt-muted">
                    Supported News Categories
                  </p>
                  <div className="flex flex-wrap gap-2 text-sm text-asrt-text">
                    {(
                      c.categories || [
                        "ASRT Announcements",
                        "Community Updates",
                        "Sim Shepherds",
                        "Partner Announcements",
                        "Racing and Championships",
                        "Media and Highlights",
                        "Important Updates",
                      ]
                    ).map((cat) => (
                      <span
                        key={cat}
                        className="border border-white/10 bg-black/40 px-2.5 py-1"
                      >
                        {cat}
                      </span>
                    ))}
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* Explicit-Consent Newsletter Subscription Card */}
          <div className="lg:col-span-4">
            <div className="asrt-panel h-full p-7">
              <div className="flex items-center gap-2 text-sm text-asrt-muted">
                <Mail className="h-3.5 w-3.5" />
                <span>Paddock Dispatch</span>
              </div>
              <h3 className="mt-3 asrt-display-section text-2xl text-white">
                Optional Email Updates
              </h3>
              <p className="mt-2 text-xs leading-relaxed text-asrt-muted">
                Receive championship announcements and major news only when you explicitly opt in. One-click unsubscribe included on every message.
              </p>

              <form onSubmit={handleSubscribe} noValidate aria-busy={submitting} className="mt-5 space-y-4">
                <div>
                  <label htmlFor="newsletter-email" className="mb-2 block text-sm font-medium">
                    Email address
                  </label>
                  <input
                    id="newsletter-email"
                    type="email"
                    required
                    value={email}
                    aria-invalid={Boolean(fieldErrors.email)}
                    aria-describedby={fieldErrors.email ? "newsletter-email-error" : undefined}
                    onChange={(e) => {
                      setEmail(e.target.value);
                      if (fieldErrors.email) setFieldErrors({ ...fieldErrors, email: e.target.validationMessage });
                    }}
                    placeholder="driver@example.com"
                    className="asrt-input"
                  />
                  <FieldError id="newsletter-email-error">{fieldErrors.email}</FieldError>
                </div>

                <label className="flex cursor-pointer items-start gap-2.5 text-xs text-asrt-muted">
                  <input
                    type="checkbox"
                    checked={consent}
                    aria-invalid={Boolean(fieldErrors.consent)}
                    aria-describedby={fieldErrors.consent ? "newsletter-consent-error" : undefined}
                    onChange={(e) => {
                      setConsent(e.target.checked);
                      if (fieldErrors.consent) setFieldErrors({ ...fieldErrors, consent: "" });
                    }}
                    className="mt-0.5 size-4 shrink-0"
                  />
                  <span>
                    I explicitly consent to receive ASRT email announcements and understand I can unsubscribe at any time.
                  </span>
                </label>

                <FieldError id="newsletter-consent-error">{fieldErrors.consent}</FieldError>
                <button
                  type="submit"
                  disabled={submitting}
                  className="asrt-button asrt-button--primary w-full" aria-busy={submitting}
                >
                  {submitting ? "Recording Consent..." : "Subscribe to Dispatch"}
                </button>

                {statusMessage && <Notice tone={statusMessage.type}>{statusMessage.text}</Notice>}
              </form>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
