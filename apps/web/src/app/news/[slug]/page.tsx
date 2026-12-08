import React from "react";
import { NewsArticleDetailClient } from "@/components/public/NewsHubClient";

export default async function NewsArticleDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  return <NewsArticleDetailClient slug={slug} />;
}
