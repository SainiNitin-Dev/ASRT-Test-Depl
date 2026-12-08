import React from "react";
import { DirectoryListClient } from "@/components/public/DirectoryDirectoryClient";

export default function CollaboratorsPage() {
  return (
    <DirectoryListClient
      config={{
        kind: "collaborators",
        sector: "06B",
        eyebrow: "INDEPENDENT CREATOR & COMMUNITY DIRECTORY",
        title: "Collaborators",
        description:
          "Creators, sim-racing communities, teams, and organisations collaborating with ASRT — independently managed from Official Partners and Sponsors.",
        emptyTitle: "No Approved Collaborators Published Yet",
        emptyCopy:
          "Approved creators, communities, and collaborating motorsport teams will appear here once published from the Owner Admin Control Centre.",
        enquiryType: "collaboration",
      }}
    />
  );
}
