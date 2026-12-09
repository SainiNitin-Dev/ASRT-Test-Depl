import Link from "next/link";
import React from "react";
import { ArrowUpRight, Mail, ShieldCheck } from "lucide-react";

import { AsrtBrandMark } from "@/components/ui/AsrtBrandMark";
import type { BrandSettings } from "@/types/platform";

interface FooterProps {
  brand: BrandSettings;
}

export function Footer({ brand }: FooterProps) {
  const year = new Date().getUTCFullYear();
  const approvedPublicEmail = brand.public_contact_json?.approved_public_email?.trim() || "";

  return (
    <footer className="border-t border-white/[0.08] bg-[#050608] text-asrt-muted">
      <div className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
        <div className="grid gap-12 md:grid-cols-2 lg:grid-cols-12">
          {/* Brand Column */}
          <div className="lg:col-span-4">
            <Link href="/" className="inline-flex items-center gap-3">
              {brand.logo_url ? (
                <img
                  src={brand.logo_url}
                  alt={`${brand.organization_name} Logo`}
                  className="h-9 w-auto object-contain"
                />
              ) : (
                <AsrtBrandMark className="h-9 w-9" showTemporaryBadge />
              )}
              <div>
                <p className="font-display text-2xl font-extrabold uppercase tracking-[0.12em] text-white">
                  {brand.organization_name}
                </p>
                <p className="font-mono text-[10px] uppercase tracking-[0.22em] text-asrt-muted">
                  {brand.full_name}
                </p>
              </div>
            </Link>
            <p className="mt-5 max-w-sm text-sm leading-relaxed text-asrt-muted">
              {brand.tagline} Built for clean racing standards, verified driver identity, and
              long-term motorsport community excellence.
            </p>

            {approvedPublicEmail && (
              <p className="mt-4 inline-flex items-center gap-2 font-mono text-xs text-asrt-text">
                <Mail className="h-3.5 w-3.5 text-asrt-accent" />
                <a href={`mailto:${approvedPublicEmail}`} className="hover:underline">
                  {approvedPublicEmail}
                </a>
              </p>
            )}

            <div className="mt-5 inline-flex items-center gap-2 rounded-sm border border-white/10 bg-white/[0.02] px-3 py-2 font-mono text-[11px] text-asrt-muted">
              <ShieldCheck className="h-4 w-4 text-asrt-accent" />
              <span>Data Integrity First · Zero Fabricated Stats</span>
            </div>
          </div>

          {/* Competition & Platform */}
          <div className="lg:col-span-2">
            <h3 className="font-mono text-xs font-semibold uppercase tracking-[0.2em] text-white">
              Platform
            </h3>
            <ul className="mt-4 space-y-2.5 text-sm">
              <li>
                <Link href="/" className="transition-colors hover:text-white">
                  Home
                </Link>
              </li>
              <li>
                <Link href="/sim-shepherds" className="transition-colors hover:text-white">
                  Sim Shepherds
                </Link>
              </li>
              <li>
                <Link href="/drivers" className="transition-colors hover:text-white">
                  Drivers
                </Link>
              </li>
              <li>
                <Link href="/racing" className="transition-colors hover:text-white">
                  Racing
                </Link>
              </li>
              {brand.pit_shop_public_enabled !== false && (
                <li>
                  <Link href="/pit-shop" className="transition-colors hover:text-white">
                    ASRT.co PIT SHOP
                  </Link>
                </li>
              )}
              <li>
                <Link href="/news" className="transition-colors hover:text-white">
                  News
                </Link>
              </li>
            </ul>
          </div>

          {/* Partnerships & Contact */}
          <div className="lg:col-span-3">
            <h3 className="font-mono text-xs font-semibold uppercase tracking-[0.2em] text-white">
              Partnerships &amp; Support
            </h3>
            <ul className="mt-4 space-y-2.5 text-sm">
              <li>
                <Link href="/partners" className="transition-colors hover:text-white">
                  Official Partners
                </Link>
              </li>
              <li>
                <Link href="/collaborators" className="transition-colors hover:text-white">
                  Collaborators
                </Link>
              </li>
              <li>
                <Link href="/sponsors" className="transition-colors hover:text-white">
                  Sponsors
                </Link>
              </li>
              <li>
                <Link href="/contact" className="transition-colors hover:text-white">
                  Get in Touch
                </Link>
              </li>
              <li>
                <Link href="/privacy" className="transition-colors hover:text-white">
                  Privacy Policy
                </Link>
              </li>
              <li>
                <Link href="/terms" className="transition-colors hover:text-white">
                  Terms of Service
                </Link>
              </li>
            </ul>
          </div>

          {/* Configurable Social Channels */}
          <div className="lg:col-span-3">
            <h3 className="font-mono text-xs font-semibold uppercase tracking-[0.2em] text-white">
              Official Channels
            </h3>
            <ul className="mt-4 space-y-2.5 text-sm">
              {brand.social_links_json.map((social) => {
                const safeUrl =
                  social.url &&
                  (social.url.startsWith("https://") || social.url.startsWith("http://"))
                    ? social.url
                    : "";
                return (
                  <li key={social.platform}>
                    {safeUrl ? (
                      <a
                        href={safeUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1.5 transition-colors hover:text-white"
                      >
                        <span>{social.label}</span>
                        <ArrowUpRight className="h-3.5 w-3.5 text-asrt-accent" />
                      </a>
                    ) : (
                      <span className="inline-flex items-center gap-2 text-asrt-muted/70">
                        <span>{social.label}</span>
                        <span className="rounded border border-white/10 px-1.5 py-0.5 font-mono text-[10px] uppercase">
                          Link Pending
                        </span>
                      </span>
                    )}
                  </li>
                );
              })}
            </ul>
          </div>
        </div>

        {/* Bottom Copyright & Governance Bar */}
        <div className="mt-14 flex flex-col items-start justify-between gap-4 border-t border-white/[0.08] pt-8 text-xs sm:flex-row sm:items-center">
          <p className="font-mono text-[11px] uppercase tracking-wider text-asrt-muted/80">
            &copy; {year} {brand.copyright_text || `${brand.organization_name} Platform.`}
          </p>
          <div className="flex flex-wrap items-center gap-5 font-mono text-[11px] uppercase tracking-wider">
            <Link href="/privacy" className="transition-colors hover:text-white">
              Privacy
            </Link>
            <Link href="/terms" className="transition-colors hover:text-white">
              Terms
            </Link>
            <Link href="/admin" className="text-asrt-accent transition-colors hover:text-asrt-accentHover">
              Owner Dashboard
            </Link>
          </div>
        </div>
      </div>
    </footer>
  );
}
