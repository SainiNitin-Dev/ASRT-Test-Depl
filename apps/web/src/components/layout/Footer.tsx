import Link from "next/link";
import React from "react";
import { ArrowUpRight, Mail, ShieldCheck } from "lucide-react";

import { AsrtBrandMark } from "@/components/ui/AsrtBrandMark";
import { DiscordLogo, InstagramLogo, YouTubeLogo } from "@/components/ui/BrandLogos";
import type { BrandSettings } from "@/types/platform";

interface FooterProps {
  brand: BrandSettings;
}

function SocialGlyph({ platform }: { platform: string }) {
  const p = platform.toLowerCase();
  if (p.includes("discord")) return <DiscordLogo className="h-3.5 w-3.5 text-[#9AA5FF]" />;
  if (p.includes("instagram")) return <InstagramLogo className="h-3.5 w-3.5 text-asrt-goldLight" />;
  if (p.includes("youtube")) return <YouTubeLogo className="h-3.5 w-3.5 text-asrt-accent" />;
  return null;
}

export function Footer({ brand }: FooterProps) {
  const year = new Date().getUTCFullYear();
  const approvedPublicEmail = brand.public_contact_json?.approved_public_email?.trim() || "";
  const discordInviteUrl = brand.discord_invite_url?.trim() || "";
  const hasDiscordInvite =
    /^https:\/\/(discord\.gg|discord\.com\/invite|discordapp\.com\/invite)\//i.test(
      discordInviteUrl
    );

  return (
    <footer className="relative border-t border-white/[0.08] bg-[#050608] text-asrt-muted">
      <div className="asrt-gold-hairline absolute inset-x-0 top-0 h-[1px] opacity-60" />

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
                <AsrtBrandMark className="h-8 w-8" />
              )}
              <div>
                <p className="font-display text-2xl font-extrabold leading-none tracking-[0.08em] text-white">
                  ASRT<span className="text-asrt-gold">.co</span>
                </p>
                <p className="mt-0.5 font-mono text-[9.5px] uppercase tracking-[0.24em] text-asrt-muted">
                  One Team, One Territory
                </p>
              </div>
            </Link>
            <p className="mt-5 max-w-sm text-sm leading-relaxed text-asrt-muted">
              Engineered for the grid. Built for the racers. Verified driver identities,
              competitive sim racing standards, and zero fabricated telemetry.
            </p>

            {approvedPublicEmail && (
              <p className="mt-4 inline-flex items-center gap-2 font-mono text-xs text-asrt-text">
                <Mail className="h-3.5 w-3.5 text-asrt-gold" />
                <a href={`mailto:${approvedPublicEmail}`} className="hover:text-white hover:underline">
                  {approvedPublicEmail}
                </a>
              </p>
            )}

            <div className="mt-5 inline-flex items-center gap-2 border border-asrt-gold/25 bg-asrt-gold/[0.06] px-3 py-2 font-mono text-[10px] uppercase tracking-wider text-asrt-goldLight">
              <ShieldCheck className="h-3.5 w-3.5 text-asrt-gold" />
              <span>Verified Identities · Zero Fabricated Data</span>
            </div>
          </div>

          {/* Competition & Platform */}
          <div className="lg:col-span-2">
            <h3 className="font-mono text-[11px] font-semibold uppercase tracking-[0.22em] text-asrt-goldLight">
              Platform
            </h3>
            <ul className="mt-4 space-y-2.5 text-sm">
              <li>
                <Link href="/" className="transition-colors hover:text-white">
                  Home
                </Link>
              </li>
              <li>
                <Link href="/drivers" className="transition-colors hover:text-white">
                  Drivers Network
                </Link>
              </li>
              <li>
                <Link href="/sim-shepherds" className="transition-colors hover:text-white">
                  Sim Shepherds
                </Link>
              </li>
              <li>
                <Link href="/racing" className="transition-colors hover:text-white">
                  Racing
                </Link>
              </li>
              <li>
                <Link href="/news" className="transition-colors hover:text-white">
                  News
                </Link>
              </li>
              {brand.pit_shop_public_enabled !== false && (
                <li>
                  <Link href="/pit-shop" className="text-asrt-goldLight transition-colors hover:text-white">
                    ASRT.co PIT SHOP
                  </Link>
                </li>
              )}
            </ul>
          </div>

          {/* Partnerships & Governance */}
          <div className="lg:col-span-3">
            <h3 className="font-mono text-[11px] font-semibold uppercase tracking-[0.22em] text-asrt-goldLight">
              Ecosystem &amp; Support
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

          {/* Official Channels */}
          <div className="lg:col-span-3">
            <h3 className="font-mono text-[11px] font-semibold uppercase tracking-[0.22em] text-asrt-goldLight">
              Official Channels
            </h3>
            <ul className="mt-4 space-y-2.5 text-sm">
              {hasDiscordInvite && (
                <li>
                  <a
                    href={discordInviteUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-2 text-white transition-colors hover:text-asrt-goldLight"
                  >
                    <DiscordLogo className="h-3.5 w-3.5 text-[#9AA5FF]" />
                    <span>Join ASRT Discord</span>
                    <ArrowUpRight className="h-3.5 w-3.5 text-asrt-gold" />
                  </a>
                </li>
              )}
              {brand.social_links_json
                .filter((s) => s.platform.toLowerCase() !== "tiktok")
                .map((social) => {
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
                          className="inline-flex items-center gap-2 transition-colors hover:text-white"
                        >
                          <SocialGlyph platform={social.platform} />
                          <span>{social.label}</span>
                          <ArrowUpRight className="h-3.5 w-3.5 text-asrt-gold" />
                        </a>
                      ) : (
                        <span className="inline-flex items-center gap-2 text-asrt-muted/65">
                          <SocialGlyph platform={social.platform} />
                          <span>{social.label}</span>
                          <span className="border border-white/10 px-1.5 py-0.5 font-mono text-[9px] uppercase">
                            Pending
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
            <Link
              href="/admin"
              className="text-asrt-goldLight transition-colors hover:text-white"
            >
              Owner Admin
            </Link>
          </div>
        </div>
      </div>
    </footer>
  );
}
