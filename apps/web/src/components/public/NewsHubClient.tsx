"use client";

import Link from "next/link";
import React, { useEffect, useState } from "react";
import { ArrowLeft, ArrowUpRight, Calendar } from "lucide-react";

import { Skeleton, StatePanel } from "@/components/ui/Feedback";
import { PUBLIC_API_BASE } from "@/lib/api";
import { resolveApiMediaUrl } from "@/lib/driver-api";
import type { NewsCard } from "@/types/platform";

export function NewsHubClient() {
  const [articles, setArticles] = useState<NewsCard[]>([]);
  const [category, setCategory] = useState("all");
  const [status, setStatus] = useState<"loading" | "ready" | "error">("loading");
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    const controller = new AbortController();
    fetch(`${PUBLIC_API_BASE}/public/news`, { signal: controller.signal })
      .then(async response => {
        if (!response.ok) throw new Error("Could not load articles");
        const result: NewsCard[] = await response.json();
        if (!Array.isArray(result)) throw new Error("Could not load articles");
        if (controller.signal.aborted) return;
        setArticles(result);
        setStatus("ready");
      })
      .catch(() => { if (!controller.signal.aborted) setStatus("error"); });
    return () => controller.abort();
  }, [attempt]);

  const categories = Array.from(new Set(articles.map(article => article.category)));
  const filtered = category === "all" ? articles : articles.filter(article => article.category === category);

  return (
    <div className="min-h-screen bg-asrt-bg">
      <section className="border-b border-white/10 bg-asrt-surface py-12 sm:py-16">
        <div className="mx-auto max-w-7xl px-4 sm:px-8">
          <h1 className="asrt-display-section text-5xl sm:text-6xl">ASRT Newsroom</h1>
          <p className="asrt-lead mt-4">
            Official ASRT announcements, championship briefings, Sim Shepherds updates, and community news.
          </p>
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-4 py-8 sm:px-8 sm:py-12">
        {status === "loading" ? <Skeleton label="Loading articles" /> : status === "error" ? (
          <StatePanel title="Couldn’t load the newsroom" tone="error" action={
            <button type="button" className="asrt-button asrt-button--secondary" onClick={() => {
              setStatus("loading");
              setAttempt(attempt + 1);
            }}>Try again</button>
          }>Check your connection and try again.</StatePanel>
        ) : articles.length ? (
          <>
            <div role="group" aria-label="Article categories" className="mb-8 flex flex-wrap gap-2">
              {["all", ...categories.filter(item => item !== "all")].map(item => (
                <button type="button" key={item} aria-pressed={category === item} onClick={() => setCategory(item)}
                  className={`asrt-button asrt-button--secondary ${category === item ? "asrt-current" : ""}`}>
                  {item === "all" ? "All categories" : item}
                </button>
              ))}
            </div>
            {filtered.length ? (
              <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
                {filtered.map(article => (
                  <Link key={article.id} href={`/news/${article.slug}`} className="asrt-panel asrt-card-hover group flex flex-col p-5">
                    {article.cover_image_url && (
                      <img src={resolveApiMediaUrl(article.cover_image_url)} alt="" loading="lazy"
                        className="mb-4 aspect-video w-full rounded-lg object-cover" />
                    )}
                    <p className="asrt-meta">{article.category}</p>
                    <h2 className="asrt-display-section mt-2 text-3xl group-hover:underline">{article.title}</h2>
                    {article.excerpt && <p className="mt-2 line-clamp-3 text-sm text-asrt-muted">{article.excerpt}</p>}
                    <div className="asrt-meta mt-4 flex flex-1 items-end justify-between gap-3 border-t border-white/10 pt-3 tabular-nums">
                      {article.published_at ? new Date(article.published_at).toLocaleDateString() : "Published"}
                      <ArrowUpRight aria-hidden="true" className="size-4" />
                    </div>
                  </Link>
                ))}
              </div>
            ) : <StatePanel title="No articles in this category" action={
              <button type="button" className="asrt-button asrt-button--secondary" onClick={() => setCategory("all")}>Show all articles</button>
            } />}
          </>
        ) : (
          <StatePanel title="No published articles yet">ASRT announcements and race briefings will appear here when published.</StatePanel>
        )}
      </section>
    </div>
  );
}

export function NewsArticleDetailClient({ slug }: { slug: string }) {
  const [article, setArticle] = useState<Article | null>(null);
  const [status, setStatus] = useState<"loading" | "ready" | "missing" | "error">("loading");
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    const controller = new AbortController();
    setStatus("loading");
    fetch(`${PUBLIC_API_BASE}/public/news/${encodeURIComponent(slug)}`, { signal: controller.signal })
      .then(async response => {
        if (controller.signal.aborted) return;
        if (response.status === 404) {
          setStatus("missing");
          return;
        }
        if (!response.ok) throw new Error("Could not load article");
        const result = await response.json();
        if (controller.signal.aborted) return;
        setArticle(result);
        setStatus(result ? "ready" : "missing");
      })
      .catch(() => { if (!controller.signal.aborted) setStatus("error"); });
    return () => controller.abort();
  }, [slug, attempt]);

  if (status === "ready" && article) return <ArticleView article={article} />;

  return (
    <div className="mx-auto min-h-[65vh] max-w-4xl px-4 py-12 sm:px-8">
      {status === "loading" ? (
        <Skeleton label="Loading article" />
      ) : status === "error" ? (
        <StatePanel heading="h1" title="Couldn’t load this article" tone="error" action={
          <button type="button" className="asrt-button asrt-button--secondary" onClick={() => setAttempt(attempt + 1)}>Try again</button>
        }>Check your connection and try again.</StatePanel>
      ) : (
        <StatePanel heading="h1" title="Article not found"
          action={<Link className="asrt-button asrt-button--secondary" href="/news">Back to ASRT Newsroom</Link>} />
      )}
    </div>
  );
}

export interface Article {
  title: string;
  excerpt: string;
  body_markdown: string;
  category: string;
  cover_image_url: string;
  published_at: string | null;
}

export function ArticleView({ article }: { article: Article }) {
  return (
    <article className="min-h-screen bg-asrt-bg py-8 sm:py-12">
      <div className="mx-auto max-w-4xl px-4 sm:px-8">
        <Link href="/news" className="asrt-button asrt-button--quiet">
          <ArrowLeft aria-hidden="true" className="size-4" /> Back to ASRT Newsroom
        </Link>
        <div className="asrt-panel mt-6 p-5 sm:p-8 lg:p-10">
          <div className="asrt-meta flex flex-wrap items-center gap-3">
            <span>{article.category}</span>
            {article.published_at && (
              <time dateTime={article.published_at} className="inline-flex items-center gap-2 tabular-nums">
                <Calendar aria-hidden="true" className="size-4" /> {new Date(article.published_at).toLocaleDateString()}
              </time>
            )}
          </div>
          <h1 className="asrt-display-section mt-4 break-words text-4xl sm:text-5xl">{article.title}</h1>
          {article.excerpt && <p className="asrt-lead mt-3">{article.excerpt}</p>}
          {article.cover_image_url && <img src={resolveApiMediaUrl(article.cover_image_url)} alt={article.title} className="mt-6 w-full rounded-lg" />}
          <div className="mt-8 whitespace-pre-line break-words border-t border-white/10 pt-6 leading-relaxed text-asrt-text">
            {article.body_markdown}
          </div>
        </div>
      </div>
    </article>
  );
}
