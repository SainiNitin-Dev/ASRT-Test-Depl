import React from "react";
import { RacingEventDetailClient } from "@/components/public/RacingHubClient";

export default async function RacingEventDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  return <RacingEventDetailClient slug={slug} />;
}
