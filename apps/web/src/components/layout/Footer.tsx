import Link from "next/link";
import React from "react";
import { ArrowUpRight, Mail } from "lucide-react";

import { AsrtBrandMark } from "@/components/ui/AsrtBrandMark";
import { DiscordLogo, InstagramLogo, YouTubeLogo } from "@/components/ui/BrandLogos";
import type { BrandSettings } from "@/types/platform";

interface FooterProps {
  brand: BrandSettings;
}

const EXCLUDED_PLATFORMS = new Set(["x", "twitter", "x / twitter", "tiktok"]);

function SocialGlyph({ platform }: { platform: string }) {
  const p = platform.toLowerCase();
  if (p.includes("discord")) return <DiscordLogo className="h-4 w-4" />;
  if (p.includes("instagram")) return <InstagramLogo className="h-4 w-4" />;
  if (p.includes("youtube")) return <YouTubeLogo className="h-4 w-4" />;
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

  // Strictly exclude Twitter/X and TikTok from public channels
  const cleanSocials = (brand.social_links_json || []).filter((s) => {
    const p = (s.platform || "").trim().toLowerCase();
    const l = (s.label || "").trim().toLowerCase();
    return (
      !EXCLUDED_PLATFORMS.has(p) &&
      !EXCLUDED_PLATFORMS.has(l) &&
      !p.includes("twitter") &&
      !l.includes("twitter") &&
      !p.includes("discord")
    );
  });

  return (
    <footer className="border-t border-white/10 bg-asrt-surface text-asrt-muted">
      <div className="mx-auto max-w-7xl px-4 py-12 sm:px-8">
        <div className="grid gap-8 sm:grid-cols-2 lg:grid-cols-12">
          {/* Brand Column */}
          <div className="lg:col-span-4">
            <Link href="/" className="inline-flex items-center" aria-label="ASRT Home">
              <AsrtBrandMark
                src={brand.logo_url || undefined}
                className="h-8"
              />
            </Link>
            <p className="mt-4 max-w-xs text-sm leading-relaxed text-asrt-muted">
              {brand.tagline || "Engineered for the grid. Built for the racers."}
            </p>
            {approvedPublicEmail && (
              <p className="mt-3 flex items-center gap-2 text-sm">
                <Mail aria-hidden="true" size={16} strokeWidth={1.5} className="shrink-0" />
                <a href={`mailto:${approvedPublicEmail}`} className="break-all rounded transition-colors hover:text-asrt-text hover:underline">
                  {approvedPublicEmail}
                </a>
              </p>
            )}
          </div>

          {/* Platform */}
          <div className="lg:col-span-3">
            <h3 className="text-sm font-semibold text-asrt-text">
              Platform
            </h3>
            <ul className="mt-3 grid grid-cols-2 gap-x-4 gap-y-2 text-sm">
              <li>
                <Link href="/drivers" className="rounded transition-colors hover:text-asrt-text hover:underline">
                  Drivers
                </Link>
              </li>
              <li>
                <Link href="/sim-shepherds" className="rounded transition-colors hover:text-asrt-text hover:underline">
                  Sim Shepherds
                </Link>
              </li>
              <li>
                <Link href="/racing" className="rounded transition-colors hover:text-asrt-text hover:underline">
                  Racing &amp; Events
                </Link>
              </li>
              <li>
                <Link href="/news" className="rounded transition-colors hover:text-asrt-text hover:underline">
                  News
                </Link>
              </li>
              {brand.pit_shop_public_enabled !== false && (
                <li>
                  <Link href="/pit-shop" className="rounded transition-colors hover:text-asrt-text hover:underline">
                    Pit Shop
                  </Link>
                </li>
              )}
              <li>
                <Link href="/contact" className="rounded transition-colors hover:text-asrt-text hover:underline">
                  Get in touch
                </Link>
              </li>
            </ul>
          </div>

          {/* Partnerships */}
          <div className="lg:col-span-2">
            <h3 className="text-sm font-semibold text-asrt-text">
              Ecosystem
            </h3>
            <ul className="mt-3 space-y-2 text-sm">
              <li>
                <Link href="/partners" className="rounded transition-colors hover:text-asrt-text hover:underline">
                  Official Partners
                </Link>
              </li>
              <li>
                <Link href="/collaborators" className="rounded transition-colors hover:text-asrt-text hover:underline">
                  Collaborators
                </Link>
              </li>
              <li>
                <Link href="/sponsors" className="rounded transition-colors hover:text-asrt-text hover:underline">
                  Sponsors
                </Link>
              </li>
            </ul>
          </div>

          {/* Official Channels (Discord, Instagram, YouTube — strictly NO Twitter/X or TikTok) */}
          <div className="lg:col-span-3">
            <h3 className="text-sm font-semibold text-asrt-text">
              Channels
            </h3>
            <ul className="mt-3 space-y-2 text-sm">
              {hasDiscordInvite && (
                <li>
                  <a
                    href={discordInviteUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-2 rounded transition-colors hover:text-asrt-text hover:underline"
                  >
                    <DiscordLogo className="h-4 w-4" />
                    <span>ASRT Discord</span>
                    <ArrowUpRight aria-hidden="true" size={16} strokeWidth={1.5} />
                  </a>
                </li>
              )}
              {cleanSocials.map((social) => {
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
                        className="inline-flex items-center gap-2 rounded transition-colors hover:text-asrt-text hover:underline"
                      >
                        <SocialGlyph platform={social.platform} />
                        <span>{social.label}</span>
                        <ArrowUpRight aria-hidden="true" size={16} strokeWidth={1.5} />
                      </a>
                    ) : (
                      <span className="inline-flex items-center gap-2">
                        <SocialGlyph platform={social.platform} />
                        <span>{social.label}</span>
                      </span>
                    )}
                  </li>
                );
              })}
            </ul>
          </div>
        </div>

        {/* Compact Governance Bar */}
        <div className="mt-8 flex flex-col items-start justify-between gap-4 border-t border-white/10 pt-6 text-sm sm:flex-row sm:items-center">
          <p>
            &copy; {year} {brand.copyright_text || "ASRT."}
          </p>
          <div className="flex flex-wrap items-center gap-4">
            <Link href="/privacy" className="rounded transition-colors hover:text-asrt-text hover:underline">
              Privacy
            </Link>
            <Link href="/terms" className="rounded transition-colors hover:text-asrt-text hover:underline">
              Terms
            </Link>
          </div>
        </div>
      </div>
    </footer>
  );
}
