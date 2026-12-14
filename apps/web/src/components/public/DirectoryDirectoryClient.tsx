"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { ArrowLeft, ArrowRight, ExternalLink } from "lucide-react";

import { Skeleton, StatePanel } from "@/components/ui/Feedback";
import { PUBLIC_API_BASE } from "@/lib/api";
import { resolveApiMediaUrl } from "@/lib/driver-api";
import type { DirectoryCard } from "@/types/platform";

const directoryLinks = [
  { kind: "partners", label: "Partners" },
  { kind: "collaborators", label: "Collaborators" },
  { kind: "sponsors", label: "Sponsors" },
] as const;
type DirectoryKind = (typeof directoryLinks)[number]["kind"];

interface DirectoryListConfig {
  kind: DirectoryKind;
  sector: string;
  eyebrow: string;
  title: string;
  description: string;
  emptyTitle: string;
  emptyCopy: string;
  enquiryType: "partnership" | "collaboration";
}

export function DirectoryListClient({ config }: { config: DirectoryListConfig }) {
  const [items, setItems] = useState<DirectoryCard[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState(false);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    const controller = new AbortController();
    setLoading(true);
    setLoadError(false);
    fetch(`${PUBLIC_API_BASE}/public/${config.kind}`, { signal: controller.signal })
      .then(async (response) => {
        if (!response.ok) throw new Error("Directory request failed.");
        const data = await response.json();
        if (!Array.isArray(data)) throw new Error("Directory response was invalid.");
        if (!controller.signal.aborted) setItems(data);
      })
      .catch(() => { if (!controller.signal.aborted) setLoadError(true); })
      .finally(() => { if (!controller.signal.aborted) setLoading(false); });
    return () => controller.abort();
  }, [config.kind, attempt]);

  return (
    <div className="min-h-[70vh] bg-asrt-bg">
      <header className="border-b border-white/10 py-10 sm:py-16">
        <div className="mx-auto max-w-7xl px-4 sm:px-8">
          <p className="asrt-meta">{config.eyebrow}</p>
          <h1 className="asrt-display-section mt-2 text-5xl sm:text-6xl">{config.title}</h1>
          <p className="asrt-lead mt-4">{config.description}</p>
          <nav className="mt-6 flex flex-wrap gap-2" aria-label="Organisation directories">
            {directoryLinks.map(({ kind, label }) => (
              <Link key={kind} href={"/" + kind} aria-current={config.kind === kind ? "page" : undefined}
                className={"asrt-button asrt-button--secondary" + (config.kind === kind ? " asrt-current" : "")}>
                {label}
              </Link>
            ))}
          </nav>
        </div>
      </header>

      <section className="mx-auto max-w-7xl px-4 py-8 sm:px-8 sm:py-12" aria-label={config.title + " directory"}>
        {loading ? (
          <Skeleton label={"Loading " + config.kind} />
        ) : loadError ? (
          <StatePanel tone="error" title="Directory could not load"
            action={<button type="button" className="asrt-button asrt-button--secondary" onClick={() => setAttempt(attempt + 1)}>Try again</button>}>
            Try loading the directory again.
          </StatePanel>
        ) : items.length ? (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {items.map((item) => (
              <Link key={item.id} href={`/${config.kind}/${item.slug}`}
                className="asrt-panel asrt-card-hover flex min-w-0 flex-col overflow-hidden">
                {item.logo_url && (
                  <div className="flex h-32 items-center justify-center border-b border-white/10 bg-asrt-bg p-4">
                    <img src={resolveApiMediaUrl(item.logo_url)} alt="" loading="lazy"
                      className="max-h-20 w-auto max-w-full object-contain" />
                  </div>
                )}
                <div className="flex flex-1 flex-col p-5">
                  {item.category_label && <p className="asrt-meta">{item.category_label}</p>}
                  <h2 className="asrt-display-section mt-1 text-3xl">{item.name}</h2>
                  {item.tagline && <p className="mt-2 text-sm text-asrt-muted">{item.tagline}</p>}
                  <div className="mt-auto flex items-center justify-between gap-2 pt-5 text-sm text-asrt-muted">
                    <span>Open profile</span>
                    <ArrowRight aria-hidden="true" size={16} strokeWidth={1.5} />
                  </div>
                </div>
              </Link>
            ))}
          </div>
        ) : (
          <StatePanel title={config.emptyTitle} action={
            <Link href={`/contact?type=${config.enquiryType}`} className="asrt-button asrt-button--secondary">
              Submit enquiry <ArrowRight aria-hidden="true" size={16} strokeWidth={1.5} />
            </Link>
          }>{config.emptyCopy}</StatePanel>
        )}
      </section>
    </div>
  );
}

export interface DirectoryDetailData {
  id: string;
  slug: string;
  name: string;
  tagline: string;
  description: string;
  products_services: string;
  logo_url: string;
  website_url: string | null;
  instagram_url: string | null;
  youtube_url: string | null;
  discord_url: string | null;
  category_label: string;
  campaign_title?: string | null;
  campaign_description?: string;
}

export function DirectoryDetailClient({ kind, slug }: { kind: DirectoryKind; slug: string }) {
  const [item, setItem] = useState<DirectoryDetailData | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState(false);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    const controller = new AbortController();
    setLoading(true);
    setLoadError(false);
    fetch(`${PUBLIC_API_BASE}/public/${kind}/${encodeURIComponent(slug)}`, { signal: controller.signal })
      .then(async (response) => {
        if (!response.ok && response.status !== 404) throw new Error("Profile request failed.");
        const data = response.ok ? await response.json() : null;
        if (!controller.signal.aborted) setItem(data);
      })
      .catch(() => { if (!controller.signal.aborted) setLoadError(true); })
      .finally(() => { if (!controller.signal.aborted) setLoading(false); });
    return () => controller.abort();
  }, [kind, slug, attempt]);

  if (loading || loadError || !item) {
    return (
      <div className="mx-auto min-h-[60vh] max-w-3xl px-4 py-12 sm:px-8">
        {loading ? <Skeleton label="Loading organisation profile" /> : (
          <StatePanel heading="h1" tone={loadError ? "error" : "neutral"}
            title={loadError ? "Profile could not load" : "Profile not found"} action={
              <>
                {loadError && <button type="button" onClick={() => setAttempt(attempt + 1)}
                  className="asrt-button asrt-button--primary">Try again</button>}
                <Link href={`/${kind}`} className="asrt-button asrt-button--secondary">Back to {kind}</Link>
              </>
            }>{loadError ? "Retry to load this profile." : "This listing is unavailable."}</StatePanel>
        )}
      </div>
    );
  }

  return <DirectoryView item={item} kind={kind} />;
}

export function DirectoryView({ item, kind }: { item: DirectoryDetailData; kind: string }) {
  const links = [
    { label: "Official website", url: item.website_url },
    { label: "Instagram", url: item.instagram_url },
    { label: "YouTube", url: item.youtube_url },
    { label: "Discord", url: item.discord_url },
  ].filter((link) => link.url && /^https?:\/\//i.test(link.url));

  return (
    <article className="mx-auto max-w-5xl px-4 py-8 sm:px-8 sm:py-12">
      <Link href={`/${kind}`} className="asrt-button asrt-button--quiet">
        <ArrowLeft aria-hidden="true" size={16} strokeWidth={1.5} /> Back to {kind}
      </Link>

      <div className="asrt-panel mt-4 p-5 sm:p-8">
        <div className="flex flex-wrap items-center gap-6 sm:justify-between">
          <div>
            {item.category_label && <p className="asrt-meta">{item.category_label}</p>}
            <h1 className="asrt-display-section mt-1 text-4xl sm:text-5xl">{item.name}</h1>
            {item.tagline && <p className="asrt-lead mt-2">{item.tagline}</p>}
          </div>
          {item.logo_url && <img src={resolveApiMediaUrl(item.logo_url)} alt="" className="max-h-16 w-auto max-w-full object-contain" />}
        </div>

        {item.description && <p className="mt-6 whitespace-pre-line border-t border-white/10 pt-6 text-sm text-asrt-text">{item.description}</p>}
        {item.products_services && (
          <section className="mt-6 border-t border-white/10 pt-6">
            <h2 className="text-base font-semibold">Products &amp; services</h2>
            <p className="mt-2 whitespace-pre-line text-sm text-asrt-muted">{item.products_services}</p>
          </section>
        )}
        {item.campaign_title && (
          <section className="mt-6 rounded-lg bg-asrt-elevated p-4">
            <p className="asrt-meta">Active campaign</p>
            <h2 className="asrt-display-section mt-1 text-2xl">{item.campaign_title}</h2>
            {item.campaign_description && <p className="mt-2 text-sm text-asrt-muted">{item.campaign_description}</p>}
          </section>
        )}
        {links.length > 0 && (
          <div className="mt-6 flex flex-wrap gap-2 border-t border-white/10 pt-6">
            {links.map((link) => (
              <a key={link.label} href={link.url!} target="_blank" rel="noopener noreferrer"
                className="asrt-button asrt-button--secondary">
                {link.label} <ExternalLink aria-hidden="true" size={16} strokeWidth={1.5} />
              </a>
            ))}
          </div>
        )}
      </div>
    </article>
  );
}
