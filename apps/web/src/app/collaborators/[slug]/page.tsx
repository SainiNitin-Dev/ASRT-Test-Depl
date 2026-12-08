import React from "react";
import { DirectoryDetailClient } from "@/components/public/DirectoryDirectoryClient";

export default async function CollaboratorDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  return <DirectoryDetailClient kind="collaborators" slug={slug} />;
}
