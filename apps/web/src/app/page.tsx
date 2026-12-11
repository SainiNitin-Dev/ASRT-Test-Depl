import React from "react";

import { HomePageRenderer } from "@/components/home/HomePageRenderer";
import { fetchHomePageData } from "@/lib/api";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  const { data } = await fetchHomePageData();
  return <HomePageRenderer payload={data} />;
}
