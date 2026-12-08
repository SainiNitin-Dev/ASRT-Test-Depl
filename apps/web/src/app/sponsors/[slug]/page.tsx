import React from "react";
import { DirectoryDetailClient } from "@/components/public/DirectoryDirectoryClient";

export default async function SponsorDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  return <DirectoryDetailClient kind="sponsors" slug={slug} />;
}
