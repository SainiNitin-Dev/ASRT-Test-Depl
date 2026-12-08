import React from "react";
import { DirectoryListClient } from "@/components/public/DirectoryDirectoryClient";

export default function SponsorsPage() {
  return (
    <DirectoryListClient
      config={{
        kind: "sponsors",
        sector: "06C",
        eyebrow: "INDEPENDENT SPONSOR DIRECTORY",
        title: "Official Sponsors",
        description:
          "Official ASRT sponsors and active motorsport campaign partners — maintained independently from Business Partners and Collaborators.",
        emptyTitle: "No Official Sponsors Published Yet",
        emptyCopy:
          "ASRT never fabricates sponsorships. Official sponsor profiles and campaign details appear here once approved and published.",
        enquiryType: "partnership",
      }}
    />
  );
}
