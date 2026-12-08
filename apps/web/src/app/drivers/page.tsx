import React, { Suspense } from "react";

import { DriversHubClient } from "@/components/drivers/DriversHubClient";

export default function DriversPage() {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-[60vh] items-center justify-center bg-asrt-bg font-mono text-xs uppercase tracking-widest text-asrt-muted">
          Loading ASRT Drivers Portal...
        </div>
      }
    >
      <DriversHubClient />
    </Suspense>
  );
}
