"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import React, { useState } from "react";
import { ChevronDown, Menu, Shield, X } from "lucide-react";

import { AsrtBrandMark } from "@/components/ui/AsrtBrandMark";
import type { BrandSettings, NavigationItem } from "@/types/platform";

interface NavbarProps {
  brand: BrandSettings;
  navigation: NavigationItem[];
}

const PRIMARY_HREFS = new Set([
  "/",
  "/sim-shepherds",
  "/drivers",
  "/racing",
  "/pit-stop",
  "/news",
  "/contact",
]);

const ECOSYSTEM_HREFS = new Set(["/partners", "/collaborators", "/sponsors"]);

export function Navbar({ brand, navigation }: NavbarProps) {
  const pathname = usePathname();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [ecosystemOpen, setEcosystemOpen] = useState(false);

  const primaryLinks = navigation.filter((n) => PRIMARY_HREFS.has(n.href));
  const ecosystemLinks = navigation.filter((n) => ECOSYSTEM_HREFS.has(n.href));

  const discordHref = brand.discord_invite_url || "/contact#discord";
  const discordExternal = Boolean(brand.discord_invite_url);

  return (
    <header className="sticky top-0 z-50 border-b border-white/[0.08] bg-asrt-bg/85 backdrop-blur-xl">
      <div className="mx-auto flex h-20 max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
        {/* Brand Identity */}
        <Link
          href="/"
          className="group flex items-center gap-3 focus-visible:outline-none"
          aria-label={`${brand.organization_name} Home`}
        >
          <AsrtBrandMark className="h-8 w-8 transition-transform duration-200 group-hover:scale-105" />
          <div className="flex flex-col">
            <span className="font-display text-2xl font-extrabold uppercase leading-none tracking-[0.12em] text-asrt-text">
              {brand.organization_name}
            </span>
            <span className="font-mono text-[10px] uppercase tracking-[0.22em] text-asrt-muted">
              Sim Racing
            </span>
          </div>
        </Link>

        {/* Desktop Navigation */}
        <nav aria-label="Main navigation" className="hidden items-center gap-1 lg:flex">
          {primaryLinks.slice(0, 6).map((item) => {
            const active = pathname === item.href;
            return (
              <Link
                key={item.id}
                href={item.href}
                className={`relative px-3.5 py-2 font-mono text-xs uppercase tracking-[0.14em] transition-colors ${
                  active
                    ? "text-white"
                    : "text-asrt-muted hover:text-asrt-text"
                }`}
              >
                {item.label}
                {active && (
                  <span className="absolute inset-x-3.5 -bottom-[1px] h-[2px] bg-asrt-accent" />
                )}
              </Link>
            );
          })}

          {/* Independent Ecosystem Directories Dropdown (Partners, Collaborators, Sponsors) */}
          <div
            className="relative"
            onMouseEnter={() => setEcosystemOpen(true)}
            onMouseLeave={() => setEcosystemOpen(false)}
          >
            <button
              type="button"
              onClick={() => setEcosystemOpen((v) => !v)}
              aria-expanded={ecosystemOpen}
              className={`inline-flex items-center gap-1 px-3.5 py-2 font-mono text-xs uppercase tracking-[0.14em] transition-colors ${
                ECOSYSTEM_HREFS.has(pathname)
                  ? "text-white"
                  : "text-asrt-muted hover:text-asrt-text"
              }`}
            >
              Ecosystem
              <ChevronDown
                className={`h-3.5 w-3.5 transition-transform duration-200 ${
                  ecosystemOpen ? "rotate-180" : ""
                }`}
              />
            </button>

            {ecosystemOpen && (
              <div className="absolute left-0 top-full w-56 pt-2">
                <div className="asrt-panel rounded-sm p-1.5 shadow-2xl">
                  {ecosystemLinks.map((item) => (
                    <Link
                      key={item.id}
                      href={item.href}
                      onClick={() => setEcosystemOpen(false)}
                      className={`block px-3.5 py-2.5 font-mono text-xs uppercase tracking-[0.14em] transition-colors ${
                        pathname === item.href
                          ? "bg-asrt-accent/15 text-white"
                          : "text-asrt-muted hover:bg-white/[0.05] hover:text-white"
                      }`}
                    >
                      {item.label}
                    </Link>
                  ))}
                </div>
              </div>
            )}
          </div>

          <Link
            href="/contact"
            className={`relative px-3.5 py-2 font-mono text-xs uppercase tracking-[0.14em] transition-colors ${
              pathname === "/contact"
                ? "text-white"
                : "text-asrt-muted hover:text-asrt-text"
            }`}
          >
            Get in Touch
            {pathname === "/contact" && (
              <span className="absolute inset-x-3.5 -bottom-[1px] h-[2px] bg-asrt-accent" />
            )}
          </Link>
        </nav>

        {/* Actions */}
        <div className="hidden items-center gap-3 lg:flex">
          <Link
            href="/admin"
            title="Private Owner Control Centre"
            aria-label="Private Owner Control Centre"
            className="inline-flex h-10 w-10 items-center justify-center border border-white/10 bg-white/[0.02] text-asrt-muted transition-colors hover:border-white/25 hover:text-white"
          >
            <Shield className="h-4 w-4" />
          </Link>

          {discordExternal ? (
            <a
              href={discordHref}
              target="_blank"
              rel="noopener noreferrer"
              className="asrt-panel-chamfer bg-asrt-accent px-5 py-2.5 font-mono text-xs font-semibold uppercase tracking-[0.16em] text-white transition-colors hover:bg-asrt-accentHover"
            >
              Join Discord
            </a>
          ) : (
            <Link
              href={discordHref}
              className="asrt-panel-chamfer bg-asrt-accent px-5 py-2.5 font-mono text-xs font-semibold uppercase tracking-[0.16em] text-white transition-colors hover:bg-asrt-accentHover"
            >
              Join Discord
            </Link>
          )}
        </div>

        {/* Mobile Menu Button */}
        <button
          type="button"
          onClick={() => setMobileOpen((v) => !v)}
          aria-label="Toggle navigation menu"
          aria-expanded={mobileOpen}
          className="inline-flex h-10 w-10 items-center justify-center border border-white/10 text-asrt-text lg:hidden"
        >
          {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
        </button>
      </div>

      {/* Mobile Navigation Drawer */}
      {mobileOpen && (
        <div className="border-t border-white/10 bg-asrt-surface px-4 pb-6 pt-4 lg:hidden">
          <nav aria-label="Mobile navigation" className="flex flex-col gap-1">
            {navigation.map((item) => {
              const active = pathname === item.href;
              return (
                <Link
                  key={item.id}
                  href={item.href}
                  onClick={() => setMobileOpen(false)}
                  className={`border-l-2 px-3 py-2.5 font-mono text-xs uppercase tracking-[0.16em] ${
                    active
                      ? "border-asrt-accent bg-white/[0.04] text-white"
                      : "border-transparent text-asrt-muted hover:border-white/20 hover:text-white"
                  }`}
                >
                  {item.label}
                </Link>
              );
            })}
          </nav>

          <div className="mt-5 flex items-center gap-3 border-t border-white/10 pt-5">
            <Link
              href={discordHref}
              onClick={() => setMobileOpen(false)}
              className="asrt-panel-chamfer flex-1 bg-asrt-accent px-4 py-3 text-center font-mono text-xs font-semibold uppercase tracking-[0.16em] text-white"
            >
              Join ASRT Discord
            </Link>
            <Link
              href="/admin"
              onClick={() => setMobileOpen(false)}
              className="inline-flex items-center gap-2 border border-white/15 px-3.5 py-3 font-mono text-xs uppercase tracking-wider text-asrt-muted"
            >
              <Shield className="h-3.5 w-3.5" />
              Owner
            </Link>
          </div>
        </div>
      )}
    </header>
  );
}
