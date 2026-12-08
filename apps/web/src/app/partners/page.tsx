import React from "react";
import { MilestonePageShell } from "@/components/layout/MilestonePageShell";

export default function PartnersPage() {
  return (
    <MilestonePageShell
      sector="06A"
      eyebrow="INDEPENDENT DIRECTORY"
      title="Approved Partners"
      description="Dedicated directory for approved ASRT business partners — independently managed from Collaborators and Sponsors, with individual business profile pages, logos, banners, products/services, and verified social links."
      milestoneLabel="Milestone 3 · Directories"
      readyCapabilities={[
        "Dedicated PostgreSQL 'partners' table & REST API (/api/v1/public/partners)",
        "Logo, banner, products/services, website, Instagram, YouTube & Discord links",
        "Dedicated partner profile page structure",
        "Zero fabricated partner listings",
      ]}
    />
  );
}
