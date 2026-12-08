import React from "react";
import { DirectoryListClient } from "@/components/public/DirectoryDirectoryClient";

export default function PartnersPage() {
  return (
    <DirectoryListClient
      config={{
        kind: "partners",
        sector: "06A",
        eyebrow: "INDEPENDENT BUSINESS DIRECTORY",
        title: "Official Partners",
        description:
          "Approved business partners supporting the ASRT sim-racing ecosystem — independently managed from Collaborators and Sponsors.",
        emptyTitle: "No Approved Partners Published Yet",
        emptyCopy:
          "ASRT never invents partnerships. Approved business partners appear here with verified profiles and links once published in the Owner Admin Control Centre.",
        enquiryType: "partnership",
      }}
    />
  );
}
