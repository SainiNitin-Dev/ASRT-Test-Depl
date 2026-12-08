import React from "react";
import { ArrowLeft, ShieldCheck } from "lucide-react";

import { MotorsportButton } from "@/components/ui/MotorsportButton";

export default function PrivacyPolicyPage() {
  return (
    <section className="min-h-[75vh] bg-asrt-bg py-20">
      <div className="mx-auto max-w-4xl px-4 sm:px-6 lg:px-8">
        <MotorsportButton href="/" variant="ghost" className="mb-8">
          <ArrowLeft className="h-4 w-4" />
          <span>Back to ASRT Home</span>
        </MotorsportButton>

        <div className="mb-4 inline-flex items-center gap-2 font-mono text-xs uppercase tracking-[0.2em] text-asrt-accent">
          <ShieldCheck className="h-4 w-4" />
          <span>Governance &amp; Data Privacy</span>
        </div>

        <h1 className="font-display text-5xl font-extrabold uppercase text-white">
          Privacy Policy
        </h1>

        <div className="asrt-panel mt-8 space-y-6 p-8 text-sm leading-relaxed text-asrt-muted">
          <section>
            <h2 className="font-display text-2xl font-bold uppercase text-white">
              1. Privacy by Default
            </h2>
            <p className="mt-2">
              ASRT collects only the minimum information required to operate driver profiles,
              racing registrations, enquiries, and explicit-consent announcements. Private driver
              details (such as email addresses, real names where unapproved, SteamID64 identifiers,
              and private country settings) are never exposed on public API endpoints without
              explicit driver opt-in.
            </p>
          </section>

          <section>
            <h2 className="font-display text-2xl font-bold uppercase text-white">
              2. Steam OpenID &amp; Discord Linking
            </h2>
            <p className="mt-2">
              Steam login uses server-side Steam OpenID 2.0 solely to verify account ownership.
              ASRT does not assume unrestricted access to your game library and clearly separates
              verified information from self-declared simulator profiles.
            </p>
          </section>

          <section>
            <h2 className="font-display text-2xl font-bold uppercase text-white">
              3. Driver Photographs &amp; Optional AI Portraits
            </h2>
            <p className="mt-2">
              Original photographs uploaded by drivers are preserved untouched. Any future generated
              racing-suit portrait requires explicit driver preview and approval before it can be
              displayed publicly.
            </p>
          </section>

          <section>
            <h2 className="font-display text-2xl font-bold uppercase text-white">
              4. Email Announcements
            </h2>
            <p className="mt-2">
              Email updates require explicit opt-in consent and include an unsubscribe mechanism on
              every communication.
            </p>
          </section>
        </div>
      </div>
    </section>
  );
}
