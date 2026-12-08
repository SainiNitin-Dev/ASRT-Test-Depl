import React from "react";
import { MilestonePageShell } from "@/components/layout/MilestonePageShell";

export default function DriversPage() {
  return (
    <MilestonePageShell
      sector="03"
      eyebrow="THE GRID"
      title="Drivers Portal"
      description="Server-side Steam OpenID driver verification, optional Discord linking, public/private profile controls, separate simulator leaderboards, and the modular consent-first AI Driver Portrait system."
      milestoneLabel="Milestone 2 · Drivers & Auth"
      readyCapabilities={[
        "Server-side Steam OpenID 2.0 ownership verification endpoint",
        "Strict separation of verified vs. self-declared simulator profiles",
        "Immutable original face upload + explicit driver approval for AI suit portraits",
        "Search, simulator filters, and separate ACC / LMU / iRacing leaderboards",
      ]}
    />
  );
}
