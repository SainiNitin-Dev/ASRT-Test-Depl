import React from "react";
import { DriverPublicProfileClient } from "@/components/drivers/DriverPublicProfileClient";

export default async function DriverProfilePage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  return <DriverPublicProfileClient slug={slug} />;
}
