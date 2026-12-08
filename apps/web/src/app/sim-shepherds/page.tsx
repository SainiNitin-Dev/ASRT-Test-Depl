import React from "react";
import { MilestonePageShell } from "@/components/layout/MilestonePageShell";

export default function SimShepherdsPage() {
  return (
    <MilestonePageShell
      sector="02"
      eyebrow="COMPETITIVE DIVISION"
      title="Sim Shepherds"
      description="ASRT's dedicated competitive sim-racing team across Assetto Corsa Competizione, Le Mans Ultimate, and iRacing — with simulator-filtered driver rosters and individual team-driver profile pages."
      milestoneLabel="Next Up for Visual Approval"
      readyCapabilities={[
        "Dedicated simulator filtering (ACC, LMU, iRacing) backed by FastAPI",
        "Zero fabricated team history or invented roster members",
        "Individual team-driver profile schema & verified Steam badges",
        "Owner Control Centre team roster & role management",
      ]}
    />
  );
}
