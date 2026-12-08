import React from "react";
import { MilestonePageShell } from "@/components/layout/MilestonePageShell";

export default function SponsorsPage() {
  return (
    <MilestonePageShell
      sector="06C"
      eyebrow="INDEPENDENT DIRECTORY"
      title="Official Sponsors"
      description="Dedicated sponsor directory with campaign metadata, sponsorship tiers, active dates, logos, banners, and links — independently managed from Partners and Collaborators."
      milestoneLabel="Milestone 3 · Directories"
      readyCapabilities={[
        "Independent PostgreSQL 'sponsors' table (/api/v1/public/sponsors)",
        "Campaign title, description, tier & active window tracking",
        "Dedicated sponsor profile pages",
        "Zero fabricated sponsor relationships",
      ]}
    />
  );
}
