import React from "react";
import { ContactFormClient } from "@/components/layout/ContactFormClient";
import { MilestonePageShell } from "@/components/layout/MilestonePageShell";

export default function ContactPage() {
  return (
    <MilestonePageShell
      sector="08"
      eyebrow="COMMUNICATIONS"
      title="Get in Touch"
      description="General, Partnership, Collaboration, and Sim Shepherds Team enquiries — plus official ASRT Discord and owner-configurable public contact methods. Private contact details are never exposed by default."
      milestoneLabel="Enquiry Form Live Now"
      readyCapabilities={[
        "Working enquiry submission wired to POST /api/v1/public/enquiries",
        "Categorised routing: General, Partnership, Collaboration, Team",
        "Configurable public Discord & email channels via BrandSettings",
        "Zero private contact info exposed by default",
      ]}
    >
      <div id="discord">
        <ContactFormClient />
      </div>
    </MilestonePageShell>
  );
}
