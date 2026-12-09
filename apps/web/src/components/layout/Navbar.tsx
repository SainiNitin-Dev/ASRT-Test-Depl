"use client";

import { AnimatePresence, motion } from "framer-motion";
import Link from "next/link";
import { usePathname } from "next/navigation";
import React, { useEffect, useRef, useState } from "react";
import {
  ChevronDown,
  ChevronRight,
  ExternalLink,
  Eye,
  Menu,
  Shield,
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
import {
  drawerOverlayTransition,
  drawerPanelTransition,
  dropdownTransition,
} from "@/lib/motion";
import type { BrandSettings, NavigationItem } from "@/types/platform";

interface NavbarProps {
  brand: BrandSettings;
  navigation: NavigationItem[];
}

const PARTNERS_GROUP_HREFS = new Set(["/partners", "/collaborators", "/sponsors"]);

const PREVIEW_OPTIONS: { mode: OwnerPreviewMode; label: string; tag: string }[] = [
  { mode: "owner", label: "Admin Experience", tag: "Owner" },
  { mode: "guest", label: "Public Visitor", tag: "State A" },
  { mode: "steam_only", label: "Registered User", tag: "State B" },
  { mode: "verified_member", label: "Verified Member", tag: "State C" },
];

/**
 * Clean, Uncrowded International Motorsport Header:
 * - Left: ASRT.co Driver Network brand identity.
 * - Center: Clean, unboxed typographic page links + Partners dropdown + subtle Pit Shop link.
 * - Right: Single restrained Account control + compact Owner-only switch (when authenticated) + single 3-line Hamburger menu.
 * - Zero boxed button clutter; zero duplicated Join Discord or Account buttons in header; zero Three-Dot Menu.
 */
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

  const [drawerOpen, setDrawerOpen] = useState(false);
  const [partnersOpen, setPartnersOpen] = useState(false);
  const [previewMenuOpen, setPreviewMenuOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);

  const dropdownRef = useRef<HTMLDivElement | null>(null);
  const previewRef = useRef<HTMLDivElement | null>(null);

  const isHomeRoute = pathname === "/";
  const isPitShopRoute = pathname.startsWith("/pit-shop") || pathname.startsWith("/pit-stop");
  const pitShopPublicEnabled = brand.pit_shop_public_enabled !== false;

  // Respect Owner preview simulation visually without altering backend RBAC
  const isSignedInAccount =
    effectiveAccessState !== "guest" && (Boolean(realSession?.authenticated) || isSimulatingPreview);
  const showEligibleDriverBadge = effectiveAccessState === "verified_member";
  const accountLabel =
    isSimulatingPreview && previewMode === "verified_member"
      ? "Verified Preview"
      : isSimulatingPreview && previewMode === "steam_only"
        ? "Steam Preview"
        : realSession?.driver?.racing_name || realSession?.user?.display_name || "Portal";

  useEffect(() => {
    setDrawerOpen(false);
    setPartnersOpen(false);
    setPreviewMenuOpen(false);
  }, [pathname]);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 28);
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setPartnersOpen(false);
        setPreviewMenuOpen(false);
        setDrawerOpen(false);
      }
    };
    const onClickOutside = (e: MouseEvent) => {
      const target = e.target as Node;
      if (dropdownRef.current && !dropdownRef.current.contains(target)) {
        setPartnersOpen(false);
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

  useEffect(() => {
    if (typeof document === "undefined") return;
    document.body.style.overflow = drawerOpen ? "hidden" : "";
    return () => {
      document.body.style.overflow = "";
    };
  }, [drawerOpen]);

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

  const primaryLinks = [
    { href: "/", label: "Home" },
    { href: "/drivers", label: "Drivers" },
    { href: "/sim-shepherds", label: "Sim Shepherds" },
    { href: "/racing", label: "Racing" },
    { href: "/news", label: "News" },
  ];

  const discordInviteUrl = brand.discord_invite_url?.trim() || "";
  const hasDiscordInvite =
    /^https:\/\/(discord\.gg|discord\.com\/invite|discordapp\.com\/invite)\//i.test(
      discordInviteUrl
    );

  return (
    <>
      <header
        className={`fixed inset-x-0 top-0 z-50 transition-all duration-300 ${
          scrolled || !isHomeRoute
            ? "border-b border-white/[0.08] bg-[#07080A] shadow-[0_10px_32px_rgba(0,0,0,0.65)]"
            : "bg-gradient-to-b from-[#07080A]/85 via-[#07080A]/45 to-transparent"
        }`}
      >
        <div className="mx-auto flex h-[72px] max-w-7xl items-center justify-between gap-4 px-5 sm:px-8">
          {/* Left: Clean ASRT.co Brand Identity */}
          <Link
            href="/"
            className="group flex shrink-0 items-center gap-3 focus:outline-none"
            aria-label="ASRT.co Driver Network Home"
          >
            {brand.logo_url ? (
              <img
                src={brand.logo_url}
                alt={`${brand.organization_name} Logo`}
                className="h-7 w-auto object-contain"
              />
            ) : (
              <AsrtBrandMark className="h-7 w-7 transition-transform duration-200 group-hover:scale-105" />
            )}
            <div className="flex flex-col">
              <span className="font-display text-[21px] font-extrabold leading-none tracking-[0.07em] text-white">
                ASRT<span className="text-asrt-gold">.co</span>
              </span>
              <span className="mt-0.5 text-[9px] font-medium uppercase tracking-[0.26em] text-white/55">
                Driver Network
              </span>
            </div>
          </Link>

          {/* Center: Clean, Unboxed Primary Navigation */}
          <nav aria-label="Main navigation" className="hidden items-center gap-7 lg:flex">
            {primaryLinks.slice(0, 3).map((item) => {
              const active =
                item.href === "/" ? pathname === "/" : pathname.startsWith(item.href);
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  aria-current={active ? "page" : undefined}
                  className={`relative py-2 text-[12px] font-medium uppercase tracking-[0.14em] transition-colors ${
                    active ? "text-white" : "text-white/65 hover:text-white"
                  }`}
                >
                  {item.label}
                  {active && (
                    <span className="absolute inset-x-0 -bottom-0.5 h-[1.5px] bg-asrt-gold" />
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
                className={`relative inline-flex items-center gap-1.5 py-2 text-[12px] font-medium uppercase tracking-[0.14em] transition-colors ${
                  PARTNERS_GROUP_HREFS.has(pathname)
                    ? "text-white"
                    : "text-white/65 hover:text-white"
                }`}
              >
                <span>Partners</span>
                <ChevronDown
                  className={`h-3.5 w-3.5 transition-transform duration-200 ${
                    partnersOpen ? "rotate-180 text-asrt-gold" : "opacity-70"
                  }`}
                />
                {PARTNERS_GROUP_HREFS.has(pathname) && (
                  <span className="absolute inset-x-0 -bottom-0.5 h-[1.5px] bg-asrt-gold" />
                )}
              </button>

              <AnimatePresence>
                {partnersOpen && (
                  <motion.div
                    role="menu"
                    initial={dropdownTransition.initial}
                    animate={dropdownTransition.animate}
                    exit={dropdownTransition.exit}
                    className="absolute left-0 top-full z-[60] w-52 pt-3"
                  >
                    <div className="border border-white/10 bg-[#0B0D12] p-1.5 shadow-2xl">
                      {partnerSubLinks.map((item) => {
                        const subActive = pathname === item.href;
                        return (
                          <Link
                            key={item.id}
                            href={item.href}
                            role="menuitem"
                            aria-current={subActive ? "page" : undefined}
                            onClick={() => setPartnersOpen(false)}
                            className={`flex items-center justify-between px-3.5 py-2.5 text-[11px] font-medium uppercase tracking-[0.14em] transition-colors ${
                              subActive
                                ? "bg-asrt-gold/12 text-asrt-goldLight"
                                : "text-white/70 hover:bg-white/[0.04] hover:text-white"
                            }`}
                          >
                            <span>{item.label}</span>
                            <ChevronRight className="h-3 w-3 opacity-50" />
                          </Link>
                        );
                      })}
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>

            {primaryLinks.slice(3).map((item) => {
              const active = pathname.startsWith(item.href);
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  aria-current={active ? "page" : undefined}
                  className={`relative py-2 text-[12px] font-medium uppercase tracking-[0.14em] transition-colors ${
                    active ? "text-white" : "text-white/65 hover:text-white"
                  }`}
                >
                  {item.label}
                  {active && (
                    <span className="absolute inset-x-0 -bottom-0.5 h-[1.5px] bg-asrt-gold" />
                  )}
                </Link>
              );
            })}

            {/* Pit Shop: Subtle, clean typographic link — no bulky box */}
            {pitShopPublicEnabled && (
              <Link
                href="/pit-shop"
                aria-current={isPitShopRoute ? "page" : undefined}
                className={`relative inline-flex items-center gap-1.5 py-2 text-[12px] font-semibold uppercase tracking-[0.14em] transition-colors ${
                  isPitShopRoute ? "text-asrt-goldLight" : "text-asrt-gold/90 hover:text-asrt-goldLight"
                }`}
              >
                <span className="h-1 w-1 rounded-full bg-asrt-gold" />
                <span>Pit Shop</span>
                {isPitShopRoute && (
                  <span className="absolute inset-x-0 -bottom-0.5 h-[1.5px] bg-asrt-gold" />
                )}
              </Link>
            )}
          </nav>

          {/* Right: Clean, Restrained Controls (Account + Owner Pill + Single Hamburger) */}
          <div className="flex items-center gap-4">
            {/* Single Restrained Account Control */}
            <div className="hidden md:flex">
              {isSignedInAccount ? (
                <Link
                  href="/drivers/portal"
                  className="inline-flex items-center gap-2 text-[12px] font-medium uppercase tracking-[0.12em] text-white/90 transition-colors hover:text-asrt-goldLight"
                >
                  <span className="h-2 w-2 rounded-full bg-emerald-400" />
                  <span className="max-w-[120px] truncate">{accountLabel}</span>
                </Link>
              ) : (
                <button
                  type="button"
                  onClick={openAccountModal}
                  className="inline-flex items-center gap-2 text-[12px] font-medium uppercase tracking-[0.14em] text-white/80 transition-colors hover:text-white"
                >
                  <SteamLogo className="h-3.5 w-3.5 text-asrt-goldLight" />
                  <span>Account</span>
                </button>
              )}
            </div>

            {/* Compact Private Owner Mode Switch (Visible strictly to authenticated Owner) */}
            {isRealOwner && (
              <div ref={previewRef} className="relative">
                <button
                  type="button"
                  onClick={() => setPreviewMenuOpen((v) => !v)}
                  aria-expanded={previewMenuOpen}
                  aria-haspopup="menu"
                  aria-label="Owner admin and user preview switch"
                  title="Owner Mode Switch: Admin vs User Preview"
                  className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-[10px] font-semibold uppercase tracking-[0.14em] transition-all ${
                    isSimulatingPreview
                      ? "border-asrt-gold bg-asrt-gold/20 text-asrt-goldLight"
                      : "border-asrt-gold/40 bg-asrt-gold/10 text-asrt-goldLight hover:border-asrt-gold"
                  }`}
                >
                  {isSimulatingPreview ? (
                    <Eye className="h-3 w-3" />
                  ) : (
                    <Shield className="h-3 w-3" />
                  )}
                  <span className="hidden sm:inline">
                    {isSimulatingPreview ? "Preview" : "Admin"}
                  </span>
                  <ChevronDown
                    className={`h-3 w-3 transition-transform ${previewMenuOpen ? "rotate-180" : ""}`}
                  />
                </button>

                <AnimatePresence>
                  {previewMenuOpen && (
                    <motion.div
                      role="menu"
                      aria-label="Owner admin and preview modes"
                      initial={dropdownTransition.initial}
                      animate={dropdownTransition.animate}
                      exit={dropdownTransition.exit}
                      className="absolute right-0 top-full z-[70] mt-3 w-64 border border-white/12 bg-[#0B0D12] p-1.5 shadow-2xl"
                    >
                      <div className="border-b border-white/10 px-3 py-2">
                        <p className="font-mono text-[10px] font-semibold uppercase tracking-[0.18em] text-asrt-goldLight">
                          Owner View Switch
                        </p>
                        <p className="mt-0.5 text-[11px] text-asrt-muted">
                          Switch between Admin and User Preview
                        </p>
                      </div>
                      <div className="py-1">
                        {PREVIEW_OPTIONS.map((opt) => {
                          const selected = previewMode === opt.mode;
                          return (
                            <button
                              key={opt.mode}
                              type="button"
                              role="menuitemradio"
                              aria-checked={selected}
                              onClick={() => {
                                setPreviewMode(opt.mode);
                                setPreviewMenuOpen(false);
                              }}
                              className={`flex w-full items-center justify-between px-3 py-2 text-left text-[11px] font-medium uppercase tracking-wider transition-colors ${
                                selected
                                  ? "bg-asrt-gold/15 text-white"
                                  : "text-white/65 hover:bg-white/[0.04] hover:text-white"
                              }`}
                            >
                              <span>{opt.label}</span>
                              <span
                                className={`font-mono text-[9px] ${
                                  selected ? "text-asrt-goldLight" : "text-white/40"
                                }`}
                              >
                                {opt.tag}
                              </span>
                            </button>
                          );
                        })}
                      </div>
                      <div className="border-t border-white/10 pt-1">
                        <Link
                          href="/admin"
                          role="menuitem"
                          onClick={() => setPreviewMenuOpen(false)}
                          className="flex items-center justify-between px-3 py-2 text-[11px] font-semibold uppercase tracking-wider text-asrt-goldLight transition-colors hover:bg-asrt-gold/12 hover:text-white"
                        >
                          <span className="inline-flex items-center gap-2">
                            <Shield className="h-3.5 w-3.5" />
                            <span>Open Admin Centre</span>
                          </span>
                          <ChevronRight className="h-3.5 w-3.5" />
                        </Link>
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
            )}

            {/* Single Unified Three-Line Hamburger Menu (Desktop, Tablet & Mobile) */}
            <button
              type="button"
              onClick={() => setDrawerOpen((v) => !v)}
              aria-label={drawerOpen ? "Close navigation menu" : "Open navigation menu"}
              aria-expanded={drawerOpen}
              aria-controls="asrt-navigation-drawer"
              className="inline-flex h-9 w-9 items-center justify-center text-white/80 transition-colors hover:text-asrt-goldLight"
            >
              {drawerOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
            </button>
          </div>
        </div>
      </header>

      {/* Spacer for non-home routes so fixed header never overlaps page content */}
      {!isHomeRoute && <div className="h-[72px]" aria-hidden="true" />}

      {/* Unified Slide-Over Navigation Drawer (Desktop, Tablet & Mobile) */}
      <AnimatePresence>
        {drawerOpen && (
          <div className="fixed inset-0 z-[80]" id="asrt-navigation-drawer">
            <motion.div
              initial={drawerOverlayTransition.initial}
              animate={drawerOverlayTransition.animate}
              exit={drawerOverlayTransition.exit}
              onClick={() => setDrawerOpen(false)}
              className="fixed inset-0 bg-black/75 backdrop-blur-sm"
              aria-hidden="true"
            />

            <motion.aside
              role="dialog"
              aria-modal="true"
              aria-label="ASRT Platform Navigation"
              initial={drawerPanelTransition.initial}
              animate={drawerPanelTransition.animate}
              exit={drawerPanelTransition.exit}
              className="fixed inset-y-0 right-0 flex w-full max-w-sm flex-col border-l border-white/10 bg-[#090B0F] shadow-2xl"
            >
              <div className="flex items-center justify-between border-b border-white/[0.08] px-6 py-5">
                <div className="flex items-center gap-3">
                  <AsrtBrandMark className="h-6 w-6" />
                  <span className="font-display text-xl font-extrabold tracking-[0.08em] text-white">
                    ASRT<span className="text-asrt-gold">.co</span>
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => setDrawerOpen(false)}
                  aria-label="Close navigation menu"
                  className="inline-flex h-8 w-8 items-center justify-center text-white/65 transition-colors hover:text-white"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>

              <div className="flex-1 overflow-y-auto px-6 py-6">
                {/* Primary Platform Destinations */}
                <div>
                  <p className="mb-3 font-mono text-[10px] uppercase tracking-[0.24em] text-asrt-gold">
                    Navigate
                  </p>
                  <nav aria-label="Drawer navigation" className="space-y-1">
                    {primaryLinks.map((item) => {
                      const active =
                        item.href === "/" ? pathname === "/" : pathname.startsWith(item.href);
                      return (
                        <Link
                          key={item.href}
                          href={item.href}
                          aria-current={active ? "page" : undefined}
                          onClick={() => setDrawerOpen(false)}
                          className={`flex items-center justify-between py-2.5 text-sm font-medium uppercase tracking-[0.12em] transition-colors ${
                            active
                              ? "text-asrt-goldLight"
                              : "text-white/75 hover:text-white"
                          }`}
                        >
                          <span>{item.label}</span>
                          {item.href === "/drivers" && showEligibleDriverBadge ? (
                            <span className="font-mono text-[10px] text-emerald-400">Verified</span>
                          ) : (
                            <ChevronRight className="h-4 w-4 opacity-40" />
                          )}
                        </Link>
                      );
                    })}
                  </nav>
                </div>

                {/* Ecosystem & Secondary Pages */}
                <div className="mt-6 border-t border-white/[0.08] pt-6">
                  <p className="mb-3 font-mono text-[10px] uppercase tracking-[0.24em] text-asrt-gold">
                    Partnerships &amp; More
                  </p>
                  <div className="space-y-1">
                    {partnerSubLinks.map((item) => {
                      const active = pathname === item.href;
                      return (
                        <Link
                          key={item.id}
                          href={item.href}
                          aria-current={active ? "page" : undefined}
                          onClick={() => setDrawerOpen(false)}
                          className={`flex items-center justify-between py-2 text-xs font-medium uppercase tracking-[0.14em] transition-colors ${
                            active ? "text-asrt-goldLight" : "text-white/65 hover:text-white"
                          }`}
                        >
                          <span>{item.label}</span>
                          <ChevronRight className="h-3.5 w-3.5 opacity-40" />
                        </Link>
                      );
                    })}
                    <Link
                      href="/contact"
                      aria-current={pathname === "/contact" ? "page" : undefined}
                      onClick={() => setDrawerOpen(false)}
                      className={`flex items-center justify-between py-2 text-xs font-medium uppercase tracking-[0.14em] transition-colors ${
                        pathname === "/contact"
                          ? "text-asrt-goldLight"
                          : "text-white/65 hover:text-white"
                      }`}
                    >
                      <span>Get in Touch</span>
                      <ChevronRight className="h-3.5 w-3.5 opacity-40" />
                    </Link>

                    {pitShopPublicEnabled && (
                      <Link
                        href="/pit-shop"
                        aria-current={isPitShopRoute ? "page" : undefined}
                        onClick={() => setDrawerOpen(false)}
                        className="mt-3 flex items-center justify-between border-t border-white/[0.06] pt-3 text-xs font-semibold uppercase tracking-[0.16em] text-asrt-goldLight hover:text-white"
                      >
                        <span>ASRT.co PIT SHOP · India</span>
                        <ChevronRight className="h-3.5 w-3.5" />
                      </Link>
                    )}
                  </div>
                </div>

                {/* Account & Official Discord Community (Single Canonical Location in Nav) */}
                <div className="mt-6 border-t border-white/[0.08] pt-6">
                  <p className="mb-3 font-mono text-[10px] uppercase tracking-[0.24em] text-asrt-gold">
                    Account &amp; Community
                  </p>
                  <div className="space-y-2.5">
                    {isSignedInAccount ? (
                      <Link
                        href="/drivers/portal"
                        onClick={() => setDrawerOpen(false)}
                        className="flex w-full items-center justify-between bg-white/[0.06] px-4 py-3 text-xs font-semibold uppercase tracking-[0.14em] text-white transition-colors hover:bg-white/[0.1]"
                      >
                        <span className="inline-flex items-center gap-2.5">
                          <UserCheck className="h-4 w-4 text-emerald-400" />
                          <span>{accountLabel} · Driver Portal</span>
                        </span>
                        <ChevronRight className="h-4 w-4 opacity-60" />
                      </Link>
                    ) : (
                      <button
                        type="button"
                        onClick={() => {
                          setDrawerOpen(false);
                          openAccountModal();
                        }}
                        className="flex w-full items-center justify-between bg-asrt-accent px-4 py-3 text-xs font-semibold uppercase tracking-[0.14em] text-white transition-colors hover:bg-asrt-accentHover"
                      >
                        <span className="inline-flex items-center gap-2.5">
                          <SteamLogo className="h-4 w-4" />
                          <span>Sign In with Steam</span>
                        </span>
                        <ChevronRight className="h-4 w-4" />
                      </button>
                    )}

                    {hasDiscordInvite && (
                      <a
                        href={discordInviteUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        onClick={() => setDrawerOpen(false)}
                        className="flex w-full items-center justify-between border border-white/12 bg-white/[0.03] px-4 py-3 text-xs font-medium uppercase tracking-[0.14em] text-white/90 transition-colors hover:border-[#5865F2]/60 hover:bg-[#5865F2]/15 hover:text-white"
                      >
                        <span className="inline-flex items-center gap-2.5">
                          <DiscordLogo className="h-4 w-4 text-[#9AA5FF]" />
                          <span>Join ASRT Discord</span>
                        </span>
                        <ExternalLink className="h-3.5 w-3.5 opacity-60" />
                      </a>
                    )}

                    {isRealOwner && (
                      <Link
                        href="/admin"
                        onClick={() => setDrawerOpen(false)}
                        className="flex w-full items-center justify-between border border-asrt-gold/35 bg-asrt-gold/10 px-4 py-3 text-xs font-semibold uppercase tracking-[0.14em] text-asrt-goldLight transition-colors hover:bg-asrt-gold/20 hover:text-white"
                      >
                        <span className="inline-flex items-center gap-2.5">
                          <Shield className="h-4 w-4 text-asrt-gold" />
                          <span>Owner Admin Centre</span>
                        </span>
                        <ChevronRight className="h-4 w-4" />
                      </Link>
                    )}
                  </div>
                </div>
              </div>

              <div className="border-t border-white/[0.08] px-6 py-4">
                <p className="font-mono text-[10px] uppercase tracking-[0.22em] text-white/45">
                  One Team, One Territory
                </p>
              </div>
            </motion.aside>
          </div>
        )}
      </AnimatePresence>

      <PublicSignInModal
        open={accountModalOpen}
        onClose={closeAccountModal}
        discordInviteUrl={discordInviteUrl}
      />
    </>
  );
}
