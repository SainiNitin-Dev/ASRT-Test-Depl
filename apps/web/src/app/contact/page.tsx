import React from "react";
import { Mail, MessageCircle, ShieldCheck } from "lucide-react";

import { ContactFormClient } from "@/components/layout/ContactFormClient";
import { DiscordLogo } from "@/components/ui/BrandLogos";
import { fetchHomePageData } from "@/lib/api";

export default async function ContactPage() {
  const { data } = await fetchHomePageData();
  const discordUrl = data.brand.discord_invite_url;
  const publicEmail = data.brand.public_contact_json?.approved_public_email?.trim() || "";

  return (
    <div className="min-h-screen bg-asrt-bg">
      <section className="relative overflow-hidden border-b border-white/[0.08] py-16 lg:py-20">
        <div aria-hidden="true" className="pointer-events-none absolute inset-0 bg-gold-radial" />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-telemetry-grid opacity-20"
        />
        <div className="relative z-10 mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="mb-4 inline-flex items-center gap-3 font-mono text-[11px] uppercase tracking-[0.22em] text-asrt-muted">
            <span className="text-asrt-goldLight">06</span>
            <span className="h-px w-6 bg-white/15" />
            <span>OFFICIAL COMMUNICATIONS</span>
          </div>
          <h1 className="font-display text-5xl font-extrabold uppercase leading-[0.94] text-white sm:text-6xl">
            Get in Touch
          </h1>
          <p className="mt-4 max-w-2xl text-base leading-relaxed text-asrt-muted">
            Reach ASRT for general community enquiries, business partnerships, creator
            collaborations, or Sim Shepherds team discussions.
          </p>
        </div>
      </section>

      <section className="py-14 lg:py-16">
        <div className="mx-auto grid max-w-7xl gap-10 px-4 sm:px-6 lg:grid-cols-12 lg:px-8">
          <div className="lg:col-span-7">
            <ContactFormClient />
          </div>

          <aside id="discord" className="space-y-5 lg:col-span-5">
            <div className="asrt-panel asrt-panel-chamfer p-6">
              <div className="flex items-center gap-2 font-mono text-xs uppercase text-indigo-300">
                <MessageCircle className="h-4 w-4" />
                <span>ASRT Discord Community</span>
              </div>
              <h2 className="mt-2 font-display text-3xl font-bold uppercase text-white">
                Join Our Discord Server
              </h2>
              <p className="mt-2 text-sm text-asrt-muted">
                Race briefings, community grids, driver discussions, and live paddock updates
                happen on the official ASRT Discord server — no website account required to join.
              </p>
              {discordUrl ? (
                <a
                  href={discordUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="asrt-panel-chamfer mt-5 inline-flex items-center justify-center gap-2 bg-[#5865F2] px-5 py-3 font-mono text-xs font-semibold uppercase tracking-wider text-white transition-colors hover:bg-[#4752C4]"
                >
                  <DiscordLogo className="h-4 w-4" />
                  <span>Join ASRT Discord</span>
                </a>
              ) : (
                <p className="mt-4 border border-white/10 bg-black/40 p-3 font-mono text-[11px] text-amber-300">
                  Official Discord invite URL can be configured anytime in Owner Admin → Branding &amp;
                  Navigation.
                </p>
              )}
            </div>

            {publicEmail && (
              <div className="asrt-panel p-6">
                <div className="flex items-center gap-2 font-mono text-xs uppercase text-asrt-accent">
                  <Mail className="h-4 w-4" />
                  <span>Approved Public Contact</span>
                </div>
                <a
                  href={`mailto:${publicEmail}`}
                  className="mt-2 block font-mono text-sm text-white hover:underline"
                >
                  {publicEmail}
                </a>
              </div>
            )}

            <div className="asrt-panel p-6 text-xs text-asrt-muted">
              <div className="flex items-center gap-2 font-mono text-[11px] uppercase text-emerald-400">
                <ShieldCheck className="h-4 w-4" />
                <span>Privacy &amp; Routing</span>
              </div>
              <p className="mt-2 leading-relaxed">
                All submissions are stored securely in the Owner Admin Control Centre. Private staff
                contact details are never exposed publicly.
              </p>
            </div>
          </aside>
        </div>
      </section>
    </div>
  );
}
