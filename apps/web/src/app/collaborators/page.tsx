import React from "react";
import { MilestonePageShell } from "@/components/layout/MilestonePageShell";

export default function CollaboratorsPage() {
  return (
    <MilestonePageShell
      sector="06B"
      eyebrow="INDEPENDENT DIRECTORY"
      title="Collaborators"
      description="Separate directory for creators, sim-racing communities, teams, and organisations collaborating with ASRT."
      milestoneLabel="Milestone 3 · Directories"
      readyCapabilities={[
        "Independent PostgreSQL 'collaborators' table (/api/v1/public/collaborators)",
        "Category typing: Creator, Community, Team, Organisation",
        "Dedicated collaborator profile pages & media slots",
        "Owner Control Centre publishing controls",
      ]}
    />
  );
}
