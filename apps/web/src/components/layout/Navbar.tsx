"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import React, { useEffect, useRef, useState } from "react";
import { ChevronDown, LogIn, Menu, Shield, ShoppingBag, UserCheck, X } from "lucide-react";

import {
  PublicSignInModal,
  WELCOME_MODAL_DISMISSED_KEY,
} from "@/components/layout/PublicSignInModal";
import { AsrtBrandMark } from "@/components/ui/AsrtBrandMark";
import { PitShopBrandMark } from "@/components/ui/PitShopBrandMark";
import { driverApi } from "@/lib/driver-api";
import type { BrandSettings, NavigationItem } from "@/types/platform";

interface NavbarProps {
  brand: BrandSettings;
  navigation: NavigationItem[];
}

const PARTNERS_GROUP_HREFS = new Set(["/partners", "/collaborators", "/sponsors"]);

export function Navbar({ brand, navigation }: NavbarProps) {
  const pathname = usePathname();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [partnersOpen, setPartnersOpen] = useState(false);
  const [signInOpen, setSignInOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const [signedInDriver, setSignedInDriver] = useState<string | null>(null);
  const dropdownRef = useRef<HTMLDivElement | null>(null);
  const isPitShopRoute = pathname.startsWith("/pit-shop") || pathname.startsWith("/pit-stop");
  const pitShopPublicEnabled = brand.pit_shop_public_enabled !== false;

  useEffect(() => {
    driverApi
      .getSession()
      .then((res) => {
        if (res.authenticated && res.driver) {
          setSignedInDriver(res.driver.racing_name);
        } else {
          setSignedInDriver(null);
          // Show welcome modal on initial guest visit (never on /admin or /email), remembered per session
          if (
            !res.authenticated &&
            typeof window !== "undefined" &&
            !pathname.startsWith("/admin") &&
            !pathname.startsWith("/email") &&
            sessionStorage.getItem(WELCOME_MODAL_DISMISSED_KEY) !== "1"
          ) {
            setSignInOpen(true);
          }
        }
      })
      .catch(() => setSignedInDriver(null));
  }, [pathname]);

  function closeSignInModal() {
    if (typeof window !== "undefined") {
      sessionStorage.setItem(WELCOME_MODAL_DISMISSED_KEY, "1");
    }
    setSignInOpen(false);
  }

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 24);
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setPartnersOpen(false);
        setMobileOpen(false);
      }
    };
    const onClickOutside = (e: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target as Node)) {
        setPartnersOpen(false);
      }
    };
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("keydown", onKeyDown);
    window.addEventListener("mousedown", onClickOutside);
    return () => {
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("keydown", onKeyDown);
      window.removeEventListener("mousedown", onClickOutside);
    };
  }, []);

  const visibleNav = navigation.filter((n) => n.is_visible);
  const navByHref = new Map(visibleNav.map((n) => [n.href, n]));

  const partnerSubLinks: NavigationItem[] = [
    navByHref.get("/partners") || {
      id: "p-1",
      location: "header",
      label: "Partners",
      href: "/partners",
      sort_order: 1,
      is_visible: true,
      open_in_new_tab: false,
    },
    navByHref.get("/collaborators") || {
      id: "p-2",
      location: "header",
      label: "Collaborators",
      href: "/collaborators",
      sort_order: 2,
      is_visible: true,
      open_in_new_tab: false,
    },
    navByHref.get("/sponsors") || {
      id: "p-3",
      location: "header",
      label: "Sponsors",
      href: "/sponsors",
      sort_order: 3,
      is_visible: true,
      open_in_new_tab: false,
    },
  ];

  // Primary bar order per ASRT spec: Home, Sim Shepherds, Drivers, Partners (dropdown), Racing, News, Get in Touch
  const beforePartners = visibleNav.filter((n) =>
    ["/", "/sim-shepherds", "/drivers"].includes(n.href)
  );
  const afterPartners = visibleNav.filter((n) =>
    ["/racing", "/news", "/contact"].includes(n.href)
  );

  const discordInviteUrl = brand.discord_invite_url?.trim() || "";
  const hasDiscordInvite = /^https:\/\/(discord\.gg|discord\.com\/invite|discordapp\.com\/invite)\//i.test(
    discordInviteUrl
  );

  return (
    <>
    <header
      className={`sticky top-0 z-50 border-b transition-all duration-200 ${
        scrolled
          ? "border-white/[0.12] bg-[#07080A]/95 shadow-[0_8px_32px_rgba(0,0,0,0.55)] backdrop-blur-xl"
          : "border-white/[0.08] bg-asrt-bg/80 backdrop-blur-lg"
      }`}
    >
      <div
        className={`mx-auto flex max-w-7xl items-center justify-between px-4 transition-all duration-200 sm:px-6 lg:px-8 ${
          scrolled ? "h-16" : "h-20"
        }`}
      >
        {/* Brand Logo & Homepage Link */}
        <Link
          href="/"
          className="group flex items-center gap-3 focus-visible:outline-none"
          aria-label={`${brand.organization_name} Home`}
        >
          {brand.logo_url ? (
            <img
              src={brand.logo_url}
              alt={`${brand.organization_name} Logo`}
              className="h-8 w-auto object-contain"
            />
          ) : (
            <AsrtBrandMark className="h-8 w-8 transition-transform duration-200 group-hover:scale-105" />
          )}
          <div className="flex flex-col">
            <span className="font-display text-2xl font-extrabold uppercase leading-none tracking-[0.12em] text-asrt-text">
              {brand.organization_name}
            </span>
            <span className="font-mono text-[10px] uppercase tracking-[0.22em] text-asrt-muted">
              Sim Racing
            </span>
          </div>
        </Link>

        {/* Desktop Main Navigation */}
        <nav aria-label="Main navigation" className="hidden items-center gap-0.5 lg:flex">
          {beforePartners.map((item) => {
            const active = pathname === item.href;
            return (
              <Link
                key={item.id}
                href={item.href}
                aria-current={active ? "page" : undefined}
                className={`relative px-3 py-2 font-mono text-xs uppercase tracking-[0.14em] transition-colors ${
                  active ? "text-white" : "text-asrt-muted hover:text-asrt-text"
                }`}
              >
                {item.label}
                {active && (
                  <span className="absolute inset-x-3 -bottom-[1px] h-[2px] bg-asrt-accent" />
                )}
              </Link>
            );
          })}

          {/* Partners Category Menu (Partners, Collaborators, Sponsors) */}
          <div ref={dropdownRef} className="relative">
            <button
              type="button"
              onClick={() => setPartnersOpen((v) => !v)}
              aria-expanded={partnersOpen}
              aria-haspopup="menu"
              className={`relative inline-flex items-center gap-1 px-3 py-2 font-mono text-xs uppercase tracking-[0.14em] transition-colors ${
                PARTNERS_GROUP_HREFS.has(pathname)
                  ? "text-white"
                  : "text-asrt-muted hover:text-asrt-text"
              }`}
            >
              <span>Partners</span>
              <ChevronDown
                className={`h-3.5 w-3.5 transition-transform duration-200 ${
                  partnersOpen ? "rotate-180" : ""
                }`}
              />
              {PARTNERS_GROUP_HREFS.has(pathname) && (
                <span className="absolute inset-x-3 -bottom-[1px] h-[2px] bg-asrt-accent" />
              )}
            </button>

            {partnersOpen && (
              <div role="menu" className="absolute left-0 top-full w-60 pt-2">
                <div className="asrt-panel rounded-sm p-1.5 shadow-2xl">
                  {partnerSubLinks.map((item) => {
                    const subActive = pathname === item.href;
                    return (
                      <Link
                        key={item.id}
                        href={item.href}
                        role="menuitem"
                        aria-current={subActive ? "page" : undefined}
                        onClick={() => setPartnersOpen(false)}
                        className={`block px-3.5 py-2.5 font-mono text-xs uppercase tracking-[0.14em] transition-colors ${
                          subActive
                            ? "bg-asrt-accent/15 text-white"
                            : "text-asrt-muted hover:bg-white/[0.05] hover:text-white"
                        }`}
                      >
                        {item.label}
                      </Link>
                    );
                  })}
                </div>
              </div>
            )}
          </div>

          {afterPartners.map((item) => {
            const active = pathname === item.href;
            return (
              <Link
                key={item.id}
                href={item.href}
                aria-current={active ? "page" : undefined}
                className={`relative px-2.5 py-2 font-mono text-xs uppercase tracking-[0.13em] transition-colors ${
                  active ? "text-white" : "text-asrt-muted hover:text-asrt-text"
                }`}
              >
                {item.label}
                {active && (
                  <span className="absolute inset-x-2.5 -bottom-[1px] h-[2px] bg-asrt-accent" />
                )}
              </Link>
            );
          })}

          {/* Distinct Destination: ASRT.co PIT SHOP (strictly removed when globally Hidden!) */}
          {pitShopPublicEnabled && (
            <Link
              href="/pit-shop"
              aria-current={isPitShopRoute ? "page" : undefined}
              className={`ml-2 inline-flex items-center gap-2 border px-3 py-1.5 transition-colors ${
                isPitShopRoute
                  ? "border-asrt-accent bg-asrt-accent/20"
                  : "border-white/15 bg-white/[0.03] hover:border-asrt-accent/70"
              }`}
            >
              <ShoppingBag className="h-3.5 w-3.5 text-asrt-accent" />
              <PitShopBrandMark size="nav" />
            </Link>
          )}
        </nav>

        {/* Action Cluster: Driver Sign-In (Steam) / Driver Portal + Join Discord + Owner Admin */}
        <div className="hidden items-center gap-2 lg:flex">
          {signedInDriver ? (
            <Link
              href="/drivers/portal"
              className="inline-flex items-center gap-1.5 border border-emerald-500/40 bg-emerald-500/10 px-3 py-2 font-mono text-[11px] uppercase tracking-[0.12em] text-emerald-200 transition-colors hover:border-emerald-400 hover:text-white"
            >
              <UserCheck className="h-3.5 w-3.5 text-emerald-400" />
              <span>Portal</span>
            </Link>
          ) : (
            <button
              type="button"
              onClick={() => setSignInOpen(true)}
              className="inline-flex items-center gap-1.5 border border-white/15 bg-white/[0.03] px-3 py-2 font-mono text-[11px] uppercase tracking-[0.12em] text-asrt-text transition-colors hover:border-white/35 hover:bg-white/[0.08]"
            >
              <LogIn className="h-3.5 w-3.5 text-asrt-accent" />
              <span>Sign In</span>
            </button>
          )}

          {hasDiscordInvite ? (
            <a
              href={discordInviteUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="asrt-panel-chamfer bg-asrt-accent px-4 py-2 font-mono text-[11px] font-semibold uppercase tracking-[0.15em] text-white transition-colors hover:bg-asrt-accentHover"
            >
              Join Discord
            </a>
          ) : (
            <span
              title="ASRT Discord invite URL not configured yet in Owner Admin"
              className="border border-white/10 bg-white/[0.02] px-3 py-2 font-mono text-[10px] uppercase tracking-wider text-asrt-muted"
            >
              Discord Pending
            </span>
          )}

          <Link
            href="/admin"
            title="Private Owner Control Centre"
            aria-label="Private Owner Control Centre"
            className="inline-flex h-9 w-9 items-center justify-center border border-white/10 bg-white/[0.02] text-asrt-muted transition-colors hover:border-white/25 hover:text-white"
          >
            <Shield className="h-4 w-4" />
          </Link>
        </div>

        {/* Mobile Menu Trigger */}
        <button
          type="button"
          onClick={() => setMobileOpen((v) => !v)}
          aria-label={mobileOpen ? "Close navigation menu" : "Open navigation menu"}
          aria-expanded={mobileOpen}
          className="inline-flex h-10 w-10 items-center justify-center border border-white/15 text-asrt-text lg:hidden"
        >
          {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
        </button>
      </div>

      {/* Mobile Navigation Drawer */}
      {mobileOpen && (
        <div className="border-t border-white/10 bg-asrt-surface px-4 pb-6 pt-4 lg:hidden">
          <nav aria-label="Mobile navigation" className="flex flex-col gap-1">
            {visibleNav
              .filter((item) => item.href !== "/pit-stop" && item.href !== "/pit-shop")
              .map((item) => {
              const active = pathname === item.href;
              return (
                <Link
                  key={item.id}
                  href={item.href}
                  aria-current={active ? "page" : undefined}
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
            {pitShopPublicEnabled && (
              <Link
                href="/pit-shop"
                onClick={() => setMobileOpen(false)}
                className={`mt-2 flex items-center justify-between border px-3 py-2.5 ${
                  isPitShopRoute
                    ? "border-asrt-accent bg-asrt-accent/15"
                    : "border-white/15 bg-black/40"
                }`}
              >
                <PitShopBrandMark size="nav" />
                <span className="font-mono text-[10px] uppercase tracking-wider text-asrt-accent">
                  India Marketplace →
                </span>
              </Link>
            )}
          </nav>

          <div className="mt-5 grid grid-cols-2 gap-3 border-t border-white/10 pt-5">
            {signedInDriver ? (
              <Link
                href="/drivers/portal"
                onClick={() => setMobileOpen(false)}
                className="inline-flex items-center justify-center gap-2 border border-emerald-500/40 bg-emerald-500/10 px-3 py-3 font-mono text-xs uppercase tracking-wider text-emerald-200"
              >
                <UserCheck className="h-3.5 w-3.5 text-emerald-400" />
                <span>Driver Portal</span>
              </Link>
            ) : (
              <button
                type="button"
                onClick={() => {
                  setMobileOpen(false);
                  setSignInOpen(true);
                }}
                className="inline-flex items-center justify-center gap-2 border border-white/15 bg-white/[0.03] px-3 py-3 font-mono text-xs uppercase tracking-wider text-white"
              >
                <LogIn className="h-3.5 w-3.5 text-asrt-accent" />
                <span>Sign In</span>
              </button>
            )}
            {hasDiscordInvite ? (
              <a
                href={discordInviteUrl}
                target="_blank"
                rel="noopener noreferrer"
                onClick={() => setMobileOpen(false)}
                className="asrt-panel-chamfer bg-asrt-accent px-3 py-3 text-center font-mono text-xs font-semibold uppercase tracking-wider text-white"
              >
                Join Discord
              </a>
            ) : (
              <span className="flex items-center justify-center border border-white/10 bg-black/30 px-3 py-3 text-center font-mono text-[10px] uppercase text-asrt-muted">
                Discord Pending
              </span>
            )}
          </div>
          <div className="mt-3">
            <Link
              href="/admin"
              onClick={() => setMobileOpen(false)}
              className="inline-flex w-full items-center justify-center gap-2 border border-white/10 py-2.5 font-mono text-[11px] uppercase tracking-wider text-asrt-muted"
            >
              <Shield className="h-3.5 w-3.5" />
              <span>Private Owner Control Centre</span>
            </Link>
          </div>
        </div>
      )}
    </header>
    <PublicSignInModal
      open={signInOpen}
      onClose={closeSignInModal}
      discordInviteUrl={discordInviteUrl}
    />
    </>
  );
}
