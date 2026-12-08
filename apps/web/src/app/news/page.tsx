import React from "react";
import { MilestonePageShell } from "@/components/layout/MilestonePageShell";

export default function NewsPage() {
  return (
    <MilestonePageShell
      sector="07"
      eyebrow="PADDOCK BRIEFING"
      title="News & Announcements"
      description="Official articles, announcements, categories, rich images and videos, drafts, scheduled publishing, and explicit-consent email dispatches."
      milestoneLabel="Milestone 4 · Newsroom"
      readyCapabilities={[
        "PostgreSQL 'news_articles' with draft, scheduled & published workflows",
        "Explicit-consent newsletter subscription with unsubscribe tokens (live now)",
        "Category filtering and rich media/video support",
        "Owner Control Centre editorial management",
      ]}
    />
  );
}
