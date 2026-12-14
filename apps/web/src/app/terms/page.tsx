import React from "react";
import { ArrowLeft, FileText } from "lucide-react";

import { MotorsportButton } from "@/components/ui/MotorsportButton";

export default function TermsOfServicePage() {
  return (
    <section className="min-h-[75vh] bg-asrt-bg py-10 sm:py-16">
      <div className="mx-auto max-w-4xl px-4 sm:px-6 lg:px-8">
        <MotorsportButton href="/" variant="ghost" className="mb-6">
          <ArrowLeft className="h-4 w-4" />
          <span>Back to ASRT Home</span>
        </MotorsportButton>

        <div className="mb-4 inline-flex items-center gap-2 text-sm text-asrt-muted">
          <FileText className="h-4 w-4" />
          <span>Platform Standards</span>
        </div>

        <h1 className="asrt-display-section text-5xl text-white">
          Terms of Service
        </h1>

        <div className="asrt-panel mt-8 space-y-6 p-5 sm:p-8 text-base leading-relaxed text-asrt-muted">
          <section>
            <h2 className="asrt-display-section text-2xl text-white">
              1. Community Conduct &amp; Clean Racing
            </h2>
            <p className="mt-2">
              Participation in ASRT events, driver directories, and community channels requires
              respectful conduct and adherence to published race briefings and steward decisions.
            </p>
          </section>

          <section>
            <h2 className="asrt-display-section text-2xl text-white">
              2. Accurate Profile Information
            </h2>
            <p className="mt-2">
              Drivers must not impersonate other racers or submit falsified credentials. Verified
              credentials and self-declared simulator details are labelled transparently across
              the platform.
            </p>
          </section>

          <section>
            <h2 className="asrt-display-section text-2xl text-white">
              3. External Retailers &amp; ASRT Pit Stop Listings
            </h2>
            <p className="mt-2">
              ASRT Pit Stop displays hardware listings in INR from approved retailers, authorised
              feeds, or owner-verified manual entries with last-checked timestamps. Final pricing
              and stock availability are always confirmed on the destination retailer&apos;s website.
            </p>
          </section>
        </div>
      </div>
    </section>
  );
}
