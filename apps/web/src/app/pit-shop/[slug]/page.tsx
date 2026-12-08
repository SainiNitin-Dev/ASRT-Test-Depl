import React from "react";
import { PitStopProductClient } from "@/components/pit-stop/PitStopProductClient";

export default async function PitShopProductPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  return <PitStopProductClient slug={slug} />;
}
