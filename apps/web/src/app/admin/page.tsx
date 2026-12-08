import React from "react";
import { MilestonePageShell } from "@/components/layout/MilestonePageShell";

export default function AdminPage() {
  return (
    <MilestonePageShell
      sector="ADMIN"
      eyebrow="PRIVATE OWNER CONTROL CENTRE"
      title="ASRT Owner Dashboard"
      description="Private, role-protected administration suite for non-technical website management: visual page editing, drag-and-drop section ordering, media library, content management, publishing versions, and audit logs."
      milestoneLabel="Milestone 6 · Owner Visual Control Centre"
      readyCapabilities={[
        "Protected FastAPI RBAC endpoints (/api/v1/cms/admin/brand & /sections) with audit logging",
        "Automatic PageVersion snapshots created on every section edit for rollback",
        "Scoped ARC Discord Bot & AI Service Token API (/api/v1/integrations/admin/service-tokens)",
        "Secure JWT owner login ready via BOOTSTRAP_OWNER_EMAIL & BOOTSTRAP_OWNER_PASSWORD in .env",
      ]}
    />
  );
}
