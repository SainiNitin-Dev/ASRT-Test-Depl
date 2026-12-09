"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import React, { useEffect, useRef, useState } from "react";
import {
  ChevronDown,
  ExternalLink,
  Eye,
  Menu,
  MoreVertical,
  Shield,
  ShoppingBag,
  UserCheck,
  X,
} from "lucide-react";

import {
  usePlatformSession,
  type OwnerPreviewMode,
} from "@/components/layout/OwnerPreviewContext";
import { PublicSignInModal } from "@/components/layout/PublicSignInModal";
import { AsrtBrandMark } from "@/components/ui/AsrtBrandMark";
import { DiscordLogo, SteamLogo } from "@/components/ui/BrandLogos";
import { PitShopBrandMark } from "@/components/ui/PitShopBrandMark";
import type { BrandSettings, NavigationItem } from "@/types/platform";

interface NavbarProps {
  brand: BrandSettings;
  navigation: NavigationItem[];
}

const PARTNERS_GROUP_HREFS = new Set(["/partners", "/collaborators", "/sponsors"]);

const PREVIEW_OPTIONS: { mode: OwnerPreviewMode; label: string }[] = [
  { mode: "owner", label: "Owner / Admin" },
  { mode: "verified_member", label: "Verified Member (C)" },
  { mode: "steam_only", label: "Registered User (B)" },
  { mode: "guest", label: "Public Visitor (A)" },
];

export function Navbar({ brand, navigation }: NavbarProps) {
  const pathname = usePathname();
  const {
    realSession,
    isRealOwner,
    previewMode,
    setPreviewMode,
    effectiveAccessState,
    isSimulatingPreview,
    accountModalOpen,
    openAccountModal,
    closeAccountModal,
  } = usePlatformSession();

  const [mobileOpen, setMobileOpen] = useState(false);
  const [partnersOpen, setPartnersOpen] = useState(false);
  const [dotsOpen, setDotsOpen] = useState(false);
  const [previewMenuOpen, setPreviewMenuOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);

  const dropdownRef = useRef<HTMLDivElement | null>(null);
  const dotsRef = useRef<HTMLDivElement | null>(null);
  const previewRef = useRef<HTMLDivElement | null>(null);

  const isPitShopRoute = pathname.startsWith("/pit-shop") || pathname.startsWith("/pit-stop");
  const pitShopPublicEnabled = brand.pit_shop_public_enabled !== false;

  // Respect Owner preview simulation visually without altering backend RBAC
  const showAsSignedInDriver =
    effectiveAccessState !== "guest" && (Boolean(realSession?.driver) || isSimulatingPreview);
  const showEligibleDriverItem = effectiveAccessState === "verified_member";
  const driverLabel =
    isSimulatingPreview && previewMode === "verified_member"
      ? "Verified Preview"
      : isSimulatingPreview && previewMode === "steam_only"
        ? "Steam Preview"
        : realSession?.driver?.racing_name || "Account";

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 24);
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setPartnersOpen(false);
        setDotsOpen(false);
        setPreviewMenuOpen(false);
        setMobileOpen(false);
      }
    };
    const onClickOutside = (e: MouseEvent) => {
      const target = e.target as Node;
      if (dropdownRef.current && !dropdownRef.current.contains(target)) {
        setPartnersOpen(false);
      }
      if (dotsRef.current && !dotsRef.current.contains(target)) {
        setDotsOpen(false);
      }
      if (previewRef.current && !previewRef.current.contains(target)) {
        setPreviewMenuOpen(false);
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

  const beforePartners = visibleNav.filter((n) =>
    ["/", "/sim-shepherds", "/drivers"].includes(n.href)
  );
  const afterPartners = visibleNav.filter((n) => ["/racing", "/news"].includes(n.href));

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
            : "border-white/[0.08] bg-asrt-bg/85 backdrop-blur-lg"
        }`}
      >
        <div
          className={`mx-auto flex max-w-7xl items-center justify-between px-4 transition-all duration-200 sm:px-6 lg:px-8 ${
            scrolled ? "h-16" : "h-20"
          }`}
        >
          {/* Brand Logo: ASRT.co Driver Network */}
          <Link
            href="/"
            className="group flex items-center gap-3 focus-visible:outline-none"
            aria-label="ASRT.co Driver Network Home"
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
              <span className="font-display text-2xl font-extrabold leading-none tracking-[0.08em] text-asrt-text">
                ASRT<span className="text-asrt-accent">.co</span>
              </span>
              <span className="font-mono text-[9px] uppercase tracking-[0.22em] text-asrt-muted">
                Driver Network
              </span>
            </div>
          </Link>

          {/* Minimalistic Desktop Navigation */}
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

            {/* Partners Dropdown */}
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
                <div role="menu" className="absolute left-0 top-full w-56 pt-2">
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

            {/* Distinct Destination: ASRT.co PIT SHOP (strictly removed when Hidden) */}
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

          {/* Right Action Cluster: Account + Join Discord + Private Owner Preview Switch + Three-Dot Menu */}
          <div className="flex items-center gap-2">
            {/* Desktop Canonical Account Button */}
            <div className="hidden items-center gap-2 lg:flex">
              {showAsSignedInDriver ? (
                <Link
                  href="/drivers/portal"
                  className="inline-flex items-center gap-1.5 border border-emerald-500/40 bg-emerald-500/10 px-3 py-2 font-mono text-[11px] uppercase tracking-[0.12em] text-emerald-200 transition-colors hover:border-emerald-400 hover:text-white"
                >
                  <UserCheck className="h-3.5 w-3.5 text-emerald-400" />
                  <span className="max-w-[110px] truncate">{driverLabel}</span>
                </Link>
              ) : (
                <button
                  type="button"
                  onClick={openAccountModal}
                  className="inline-flex items-center gap-1.5 border border-white/15 bg-white/[0.03] px-3 py-2 font-mono text-[11px] uppercase tracking-[0.12em] text-asrt-text transition-colors hover:border-white/35 hover:bg-white/[0.08]"
                >
                  <SteamLogo className="h-3.5 w-3.5 text-asrt-accent" />
                  <span>Account</span>
                </button>
              )}

              {hasDiscordInvite ? (
                <a
                  href={discordInviteUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="asrt-panel-chamfer inline-flex items-center gap-1.5 bg-[#5865F2] px-3.5 py-2 font-mono text-[11px] font-semibold uppercase tracking-[0.13em] text-white transition-colors hover:bg-[#4752C4]"
                >
                  <DiscordLogo className="h-3.5 w-3.5" />
                  <span>Join Discord</span>
                </a>
              ) : (
                <span
                  title="Official ASRT Discord invite URL not configured yet in Owner Admin"
                  className="border border-white/10 bg-white/[0.02] px-3 py-2 font-mono text-[10px] uppercase tracking-wider text-asrt-muted"
                >
                  Discord Pending
                </span>
              )}
            </div>

            {/* PRIVATE OWNER-ONLY PREVIEW SWITCH (NEVER rendered for Guests or ordinary users!) */}
            {isRealOwner && (
              <div ref={previewRef} className="relative">
                <button
                  type="button"
                  onClick={() => setPreviewMenuOpen((v) => !v)}
                  aria-expanded={previewMenuOpen}
                  aria-haspopup="menu"
                  aria-label="Owner preview mode switch"
                  title="Private Owner Preview Switch (Visible Only To Owner)"
                  className={`inline-flex items-center gap-1.5 border px-2.5 py-2 font-mono text-[10px] font-semibold uppercase tracking-wider transition-colors ${
                    isSimulatingPreview
                      ? "border-amber-400/70 bg-amber-500/20 text-amber-200"
                      : "border-asrt-accent/50 bg-asrt-accent/15 text-white hover:bg-asrt-accent/25"
                  }`}
                >
                  <Eye className="h-3.5 w-3.5" />
                  <span className="hidden sm:inline">
                    {previewMode === "owner" ? "Owner View" : `Preview: ${previewMode}`}
                  </span>
                </button>

                {previewMenuOpen && (
                  <div
                    role="menu"
                    aria-label="Owner preview modes"
                    className="absolute right-0 top-full z-[65] mt-2 w-60 border border-white/15 bg-[#0C0E14] p-1.5 shadow-2xl"
                  >
                    <p className="border-b border-white/10 px-3 py-2 font-mono text-[10px] uppercase tracking-wider text-amber-300">
                      Private Owner Preview Switch
                    </p>
                    {PREVIEW_OPTIONS.map((opt) => (
                      <button
                        key={opt.mode}
                        type="button"
                        role="menuitemradio"
                        aria-checked={previewMode === opt.mode}
                        onClick={() => {
                          setPreviewMode(opt.mode);
                          setPreviewMenuOpen(false);
                        }}
                        className={`flex w-full items-center justify-between px-3 py-2 text-left font-mono text-[11px] uppercase transition-colors ${
                          previewMode === opt.mode
                            ? "bg-asrt-accent/20 text-white"
                            : "text-asrt-muted hover:bg-white/[0.05] hover:text-white"
                        }`}
                      >
                        <span>{opt.label}</span>
                        {previewMode === opt.mode && <span className="text-asrt-accent">●</span>}
                      </button>
                    ))}
                    <div className="mt-1 border-t border-white/10 pt-1">
                      <Link
                        href="/admin"
                        role="menuitem"
                        onClick={() => setPreviewMenuOpen(false)}
                        className="flex items-center gap-2 px-3 py-2 font-mono text-[11px] uppercase text-asrt-accent hover:bg-white/[0.05]"
                      >
                        <Shield className="h-3.5 w-3.5" />
                        <span>Owner Admin Centre</span>
                      </Link>
                    </div>
                  </div>
                )}
              </div>
            )}

            {/* CLEAN THREE-DOT MENU (Consistent on Desktop & Mobile) */}
            <div ref={dotsRef} className="relative">
              <button
                type="button"
                onClick={() => setDotsOpen((v) => !v)}
                aria-expanded={dotsOpen}
                aria-haspopup="menu"
                aria-label="Open ASRT navigation menu"
                className="inline-flex h-9 w-9 items-center justify-center border border-white/15 bg-white/[0.03] text-asrt-text transition-colors hover:border-asrt-accent hover:text-white"
              >
                <MoreVertical className="h-4 w-4" />
              </button>

              {dotsOpen && (
                <div
                  role="menu"
                  aria-label="ASRT Quick Menu"
                  className="absolute right-0 top-full z-[60] mt-2 w-64 border border-white/15 bg-[#0B0D12] p-2 shadow-2xl"
                >
                  <p className="px-3 py-1.5 font-mono text-[10px] uppercase tracking-[0.2em] text-asrt-muted">
                    ASRT.co Navigation
                  </p>

                  {/* Account */}
                  {showAsSignedInDriver ? (
                    <Link
                      href="/drivers/portal"
                      role="menuitem"
                      onClick={() => setDotsOpen(false)}
                      className="flex items-center justify-between px-3 py-2.5 font-mono text-xs uppercase text-emerald-300 hover:bg-white/[0.05]"
                    >
                      <span>Account · Driver Portal</span>
                      <UserCheck className="h-3.5 w-3.5" />
                    </Link>
                  ) : (
                    <button
                      type="button"
                      role="menuitem"
                      onClick={() => {
                        setDotsOpen(false);
                        openAccountModal();
                      }}
                      className="flex w-full items-center justify-between px-3 py-2.5 text-left font-mono text-xs uppercase text-white hover:bg-white/[0.05]"
                    >
                      <span>Account · Sign In</span>
                      <SteamLogo className="h-3.5 w-3.5 text-asrt-accent" />
                    </button>
                  )}

                  {/* Driver (labelled clearly when eligible) */}
                  <Link
                    href="/drivers"
                    role="menuitem"
                    onClick={() => setDotsOpen(false)}
                    className="flex items-center justify-between px-3 py-2.5 font-mono text-xs uppercase text-asrt-text hover:bg-white/[0.05] hover:text-white"
                  >
                    <span>Driver{showEligibleDriverItem ? " · Verified" : " Network"}</span>
                    {showEligibleDriverItem && (
                      <span className="border border-emerald-500/40 bg-emerald-500/15 px-1.5 py-0.5 text-[9px] text-emerald-300">
                        Active
                      </span>
                    )}
                  </Link>

                  <Link
                    href="/sim-shepherds"
                    role="menuitem"
                    onClick={() => setDotsOpen(false)}
                    className="block px-3 py-2.5 font-mono text-xs uppercase text-asrt-text hover:bg-white/[0.05] hover:text-white"
                  >
                    Sim Shepherds
                  </Link>

                  <div className="my-1.5 border-t border-white/10" />

                  <Link
                    href="/partners"
                    role="menuitem"
                    onClick={() => setDotsOpen(false)}
                    className="block px-3 py-2 font-mono text-xs uppercase text-asrt-muted hover:bg-white/[0.05] hover:text-white"
                  >
                    Partners / Collaborators / Sponsors
                  </Link>
                  <Link
                    href="/racing"
                    role="menuitem"
                    onClick={() => setDotsOpen(false)}
                    className="block px-3 py-2 font-mono text-xs uppercase text-asrt-muted hover:bg-white/[0.05] hover:text-white"
                  >
                    Racing &amp; Championships
                  </Link>
                  <Link
                    href="/news"
                    role="menuitem"
                    onClick={() => setDotsOpen(false)}
                    className="block px-3 py-2 font-mono text-xs uppercase text-asrt-muted hover:bg-white/[0.05] hover:text-white"
                  >
                    News &amp; Dispatches
                  </Link>
                  <Link
                    href="/contact"
                    role="menuitem"
                    onClick={() => setDotsOpen(false)}
                    className="block px-3 py-2 font-mono text-xs uppercase text-asrt-muted hover:bg-white/[0.05] hover:text-white"
                  >
                    Get in Touch
                  </Link>

                  {pitShopPublicEnabled && (
                    <Link
                      href="/pit-shop"
                      role="menuitem"
                      onClick={() => setDotsOpen(false)}
                      className="mt-1 flex items-center justify-between border border-white/10 bg-black/40 px-3 py-2 hover:border-asrt-accent"
                    >
                      <PitShopBrandMark size="nav" />
                      <span className="font-mono text-[10px] uppercase text-asrt-accent">
                        India →
                      </span>
                    </Link>
                  )}

                  {hasDiscordInvite && (
                    <a
                      href={discordInviteUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      role="menuitem"
                      onClick={() => setDotsOpen(false)}
                      className="mt-2 flex items-center justify-between bg-[#5865F2]/20 px-3 py-2.5 font-mono text-xs font-semibold uppercase text-white hover:bg-[#5865F2]/35"
                    >
                      <span className="inline-flex items-center gap-2">
                        <DiscordLogo className="h-3.5 w-3.5" />
                        <span>Join ASRT Discord</span>
                      </span>
                      <ExternalLink className="h-3 w-3" />
                    </a>
                  )}

                  {/* Owner Admin Centre shown ONLY to real authenticated Owner/Admin */}
                  {isRealOwner && (
                    <Link
                      href="/admin"
                      role="menuitem"
                      onClick={() => setDotsOpen(false)}
                      className="mt-1.5 flex items-center gap-2 border-t border-white/10 px-3 pt-2.5 pb-1 font-mono text-xs uppercase text-asrt-accent hover:text-white"
                    >
                      <Shield className="h-3.5 w-3.5" />
                      <span>Owner Control Centre</span>
                    </Link>
                  )}
                </div>
              )}
            </div>

            {/* Mobile Drawer Trigger */}
            <button
              type="button"
              onClick={() => setMobileOpen((v) => !v)}
              aria-label={mobileOpen ? "Close navigation menu" : "Open navigation menu"}
              aria-expanded={mobileOpen}
              className="inline-flex h-9 w-9 items-center justify-center border border-white/15 text-asrt-text lg:hidden"
            >
              {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
            </button>
          </div>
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
              {showAsSignedInDriver ? (
                <Link
                  href="/drivers/portal"
                  onClick={() => setMobileOpen(false)}
                  className="inline-flex items-center justify-center gap-2 border border-emerald-500/40 bg-emerald-500/10 px-3 py-3 font-mono text-xs uppercase tracking-wider text-emerald-200"
                >
                  <UserCheck className="h-3.5 w-3.5 text-emerald-400" />
                  <span>Account</span>
                </Link>
              ) : (
                <button
                  type="button"
                  onClick={() => {
                    setMobileOpen(false);
                    openAccountModal();
                  }}
                  className="inline-flex items-center justify-center gap-2 border border-white/15 bg-white/[0.03] px-3 py-3 font-mono text-xs uppercase tracking-wider text-white"
                >
                  <SteamLogo className="h-3.5 w-3.5 text-asrt-accent" />
                  <span>Account</span>
                </button>
              )}
              {hasDiscordInvite ? (
                <a
                  href={discordInviteUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={() => setMobileOpen(false)}
                  className="asrt-panel-chamfer inline-flex items-center justify-center gap-1.5 bg-[#5865F2] px-3 py-3 text-center font-mono text-xs font-semibold uppercase tracking-wider text-white"
                >
                  <DiscordLogo className="h-3.5 w-3.5" />
                  <span>Join Discord</span>
                </a>
              ) : (
                <span className="flex items-center justify-center border border-white/10 bg-black/30 px-3 py-3 text-center font-mono text-[10px] uppercase text-asrt-muted">
                  Discord Pending
                </span>
              )}
            </div>
          </div>
        )}
      </header>
      <PublicSignInModal
        open={accountModalOpen}
        onClose={closeAccountModal}
        discordInviteUrl={discordInviteUrl}
      />
    </>
  );
}
