import React from "react";
import { MilestonePageShell } from "@/components/layout/MilestonePageShell";

export default function RacingPage() {
  return (
    <MilestonePageShell
      sector="04"
      eyebrow="TRACK OPERATIONS"
      title="Racing Centre"
      description="Future-ready championships, upcoming events, driver registration, entry lists, schedules, race briefings, verified results, standings, and past events."
      milestoneLabel="Milestone 4 · Racing System"
      readyCapabilities={[
        "PostgreSQL tables for events, entries, verified results & championship standings",
        "Honest empty state until official ASRT events are published",
        "Event briefing Markdown, structured session schedules & entry caps",
        "Future ARC Discord bot webhook hooks for event notifications",
      ]}
    />
  );
}
