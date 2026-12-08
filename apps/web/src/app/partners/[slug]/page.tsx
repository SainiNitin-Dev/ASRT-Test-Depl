import React from "react";
import { DirectoryDetailClient } from "@/components/public/DirectoryDirectoryClient";

export default async function PartnerDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  return <DirectoryDetailClient kind="partners" slug={slug} />;
}
