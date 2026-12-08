import React from "react";
import { MilestonePageShell } from "@/components/layout/MilestonePageShell";

export default function PitStopPage() {
  return (
    <MilestonePageShell
      sector="05"
      eyebrow="INDIA SIM-RACING HARDWARE"
      title="ASRT Pit Stop"
      description="Dedicated Indian sim-racing hardware listings in INR — covering steering wheels, direct-drive wheelbases, pedals, cockpits, racing seats, shifters, handbrakes, monitors, and accessories."
      milestoneLabel="Milestone 5 · ASRT Pit Stop"
      readyCapabilities={[
        "INR pricing, retailer attribution, availability & last-checked timestamps",
        "Strict source provenance: authorised APIs, partner/affiliate feeds, or approved manual data only",
        "Category filtering across all 9 sim-racing hardware categories",
        "Never pretends automatic price monitoring exists without a real source",
      ]}
    />
  );
}
