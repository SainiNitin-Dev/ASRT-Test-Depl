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
 * Unified ASRT.co Global Navigation:
 * - Three-Dot Menu completely removed.
 * - Single three-line Hamburger Menu retained consistently across Desktop, Tablet & Mobile.
 * - Private Owner-Only Admin / User Preview Switch visible strictly to real authenticated Owner.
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

  // Close drawer on route change
  useEffect(() => {
    setDrawerOpen(false);
    setPartnersOpen(false);
    setPreviewMenuOpen(false);
  }, [pathname]);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 24);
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

  // Lock body scroll while navigation drawer is open
  useEffect(() => {
    if (typeof document === "undefined") return;
    if (drawerOpen) {
      document.body.style.overflow = "hidden";
    } else {
      document.body.style.overflow = "";
    }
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
        className={`sticky top-0 z-50 border-b transition-all duration-200 ${
          scrolled
            ? "border-white/[0.11] bg-[#07080A]/94 shadow-[0_12px_36px_rgba(0,0,0,0.65)] backdrop-blur-xl"
            : "border-white/[0.07] bg-asrt-bg/84 backdrop-blur-lg"
        }`}
      >
        <div
          className={`mx-auto flex max-w-7xl items-center justify-between gap-3 px-4 transition-all duration-200 sm:px-6 lg:px-8 ${
            scrolled ? "h-16" : "h-[74px]"
          }`}
        >
          {/* Left: Clean ASRT.co Brand Identity */}
          <Link
            href="/"
            className="group flex shrink-0 items-center gap-3 focus-visible:outline-none"
            aria-label="ASRT.co Driver Network Home"
          >
            {brand.logo_url ? (
              <img
                src={brand.logo_url}
                alt={`${brand.organization_name} Logo`}
                className="h-8 w-auto object-contain"
              />
            ) : (
              <AsrtBrandMark className="h-7 w-7 transition-transform duration-200 group-hover:scale-105" />
            )}
            <div className="flex flex-col">
              <span className="font-display text-[22px] font-extrabold leading-none tracking-[0.07em] text-asrt-text">
                ASRT<span className="text-asrt-gold">.co</span>
              </span>
              <span className="mt-0.5 font-mono text-[8.5px] uppercase tracking-[0.26em] text-asrt-muted">
                Driver Network
              </span>
            </div>
          </Link>

          {/* Center: Clean Minimal Desktop Navigation */}
          <nav aria-label="Main navigation" className="hidden items-center gap-1 lg:flex">
            {primaryLinks.slice(0, 3).map((item) => {
              const active =
                item.href === "/" ? pathname === "/" : pathname.startsWith(item.href);
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  aria-current={active ? "page" : undefined}
                  className={`relative px-3 py-2 font-mono text-[11px] uppercase tracking-[0.15em] transition-colors ${
                    active ? "text-white" : "text-asrt-muted hover:text-white"
                  }`}
                >
                  {item.label}
                  {active && (
                    <span className="absolute inset-x-3 -bottom-[1px] h-[2px] bg-asrt-gold" />
                  )}
                </Link>
              );
            })}

            {/* Partners / Collaborators / Sponsors Dropdown */}
            <div ref={dropdownRef} className="relative">
              <button
                type="button"
                onClick={() => setPartnersOpen((v) => !v)}
                aria-expanded={partnersOpen}
                aria-haspopup="menu"
                className={`relative inline-flex items-center gap-1 px-3 py-2 font-mono text-[11px] uppercase tracking-[0.15em] transition-colors ${
                  PARTNERS_GROUP_HREFS.has(pathname)
                    ? "text-white"
                    : "text-asrt-muted hover:text-white"
                }`}
              >
                <span>Partners</span>
                <ChevronDown
                  className={`h-3.5 w-3.5 transition-transform duration-200 ${
                    partnersOpen ? "rotate-180 text-asrt-gold" : ""
                  }`}
                />
                {PARTNERS_GROUP_HREFS.has(pathname) && (
                  <span className="absolute inset-x-3 -bottom-[1px] h-[2px] bg-asrt-gold" />
                )}
              </button>

              <AnimatePresence>
                {partnersOpen && (
                  <motion.div
                    role="menu"
                    initial={dropdownTransition.initial}
                    animate={dropdownTransition.animate}
                    exit={dropdownTransition.exit}
                    className="absolute left-0 top-full z-[60] w-52 pt-2.5"
                  >
                    <div className="asrt-panel p-1.5 shadow-2xl">
                      {partnerSubLinks.map((item) => {
                        const subActive = pathname === item.href;
                        return (
                          <Link
                            key={item.id}
                            href={item.href}
                            role="menuitem"
                            aria-current={subActive ? "page" : undefined}
                            onClick={() => setPartnersOpen(false)}
                            className={`flex items-center justify-between px-3.5 py-2.5 font-mono text-[11px] uppercase tracking-[0.14em] transition-colors ${
                              subActive
                                ? "bg-asrt-gold/15 text-asrt-goldLight"
                                : "text-asrt-muted hover:bg-white/[0.04] hover:text-white"
                            }`}
                          >
                            <span>{item.label}</span>
                            <ChevronRight className="h-3 w-3 opacity-60" />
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
                  className={`relative px-3 py-2 font-mono text-[11px] uppercase tracking-[0.15em] transition-colors ${
                    active ? "text-white" : "text-asrt-muted hover:text-white"
                  }`}
                >
                  {item.label}
                  {active && (
                    <span className="absolute inset-x-3 -bottom-[1px] h-[2px] bg-asrt-gold" />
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
                    ? "border-asrt-gold/70 bg-asrt-gold/12"
                    : "border-white/12 bg-white/[0.02] hover:border-asrt-gold/55"
                }`}
              >
                <ShoppingBag className="h-3.5 w-3.5 text-asrt-gold" />
                <PitShopBrandMark size="nav" />
              </Link>
            )}
          </nav>

          {/* Right Action Cluster: Account + Discord + Owner-Only Switch + Single Hamburger Menu */}
          <div className="flex items-center gap-2">
            {/* Desktop Account & Discord */}
            <div className="hidden items-center gap-2 md:flex">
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
                  className="inline-flex items-center gap-2 border border-white/14 bg-white/[0.03] px-3 py-2 font-mono text-[11px] uppercase tracking-[0.12em] text-asrt-text transition-colors hover:border-asrt-gold/50 hover:bg-white/[0.06] hover:text-white"
                >
                  <SteamLogo className="h-3.5 w-3.5 text-asrt-goldLight" />
                  <span>Account</span>
                </button>
              )}

              {hasDiscordInvite ? (
                <a
                  href={discordInviteUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="asrt-panel-chamfer hidden items-center gap-1.5 bg-[#5865F2] px-3.5 py-2 font-mono text-[11px] font-semibold uppercase tracking-[0.12em] text-white transition-colors hover:bg-[#4752C4] xl:inline-flex"
                >
                  <DiscordLogo className="h-3.5 w-3.5" />
                  <span>Join Discord</span>
                </a>
              ) : null}
            </div>

            {/* PRIVATE OWNER-ONLY ADMIN / USER PREVIEW SWITCH (Visible strictly to authenticated Owner) */}
            {isRealOwner && (
              <div ref={previewRef} className="relative">
                <button
                  type="button"
                  onClick={() => setPreviewMenuOpen((v) => !v)}
                  aria-expanded={previewMenuOpen}
                  aria-haspopup="menu"
                  aria-label="Owner admin and user preview switch"
                  title="Owner Mode Switch: Admin vs User Preview"
                  className={`inline-flex items-center gap-1.5 border px-2.5 py-2 font-mono text-[10px] font-semibold uppercase tracking-wider transition-all ${
                    isSimulatingPreview
                      ? "border-asrt-gold bg-asrt-gold/20 text-asrt-goldLight"
                      : "border-asrt-gold/45 bg-[#14120D] text-asrt-goldLight hover:border-asrt-gold hover:bg-asrt-gold/15"
                  }`}
                >
                  {isSimulatingPreview ? (
                    <Eye className="h-3.5 w-3.5 text-asrt-goldLight" />
                  ) : (
                    <Shield className="h-3.5 w-3.5 text-asrt-gold" />
                  )}
                  <span className="hidden sm:inline">
                    {isSimulatingPreview ? "User Preview" : "Admin"}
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
                      className="absolute right-0 top-full z-[70] mt-2 w-64 border border-asrt-gold/30 bg-[#0B0C10] p-1.5 shadow-2xl"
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
                              className={`flex w-full items-center justify-between px-3 py-2 text-left font-mono text-[11px] uppercase transition-colors ${
                                selected
                                  ? "bg-asrt-gold/18 text-white"
                                  : "text-asrt-muted hover:bg-white/[0.04] hover:text-white"
                              }`}
                            >
                              <span>{opt.label}</span>
                              <span
                                className={`text-[9px] tracking-widest ${
                                  selected ? "text-asrt-goldLight" : "text-asrt-muted/70"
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
                          className="flex items-center justify-between px-3 py-2 font-mono text-[11px] font-semibold uppercase text-asrt-goldLight transition-colors hover:bg-asrt-gold/12 hover:text-white"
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

            {/* SINGLE UNIFIED THREE-LINE HAMBURGER NAVIGATION MENU (Desktop, Tablet & Mobile) */}
            <button
              type="button"
              onClick={() => setDrawerOpen((v) => !v)}
              aria-label={drawerOpen ? "Close navigation menu" : "Open navigation menu"}
              aria-expanded={drawerOpen}
              aria-controls="asrt-navigation-drawer"
              className={`inline-flex h-9 w-9 items-center justify-center border transition-colors ${
                drawerOpen
                  ? "border-asrt-gold bg-asrt-gold/15 text-white"
                  : "border-white/15 bg-white/[0.03] text-asrt-text hover:border-asrt-gold/60 hover:text-white"
              }`}
            >
              {drawerOpen ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
            </button>
          </div>
        </div>
      </header>

      {/* UNIFIED SLIDE-OVER NAVIGATION DRAWER (Desktop, Tablet & Mobile) */}
      <AnimatePresence>
        {drawerOpen && (
          <div className="fixed inset-0 z-[80]" id="asrt-navigation-drawer">
            {/* Backdrop */}
            <motion.div
              initial={drawerOverlayTransition.initial}
              animate={drawerOverlayTransition.animate}
              exit={drawerOverlayTransition.exit}
              onClick={() => setDrawerOpen(false)}
              className="fixed inset-0 bg-black/75 backdrop-blur-sm"
              aria-hidden="true"
            />

            {/* Slide-Over Drawer Panel */}
            <motion.aside
              role="dialog"
              aria-modal="true"
              aria-label="ASRT Platform Navigation"
              initial={drawerPanelTransition.initial}
              animate={drawerPanelTransition.animate}
              exit={drawerPanelTransition.exit}
              className="fixed inset-y-0 right-0 flex w-full max-w-sm flex-col border-l border-white/12 bg-[#090B0F] shadow-2xl"
            >
              {/* Drawer Header */}
              <div className="flex items-center justify-between border-b border-white/10 px-6 py-5">
                <div className="flex items-center gap-3">
                  <AsrtBrandMark className="h-6 w-6" />
                  <div className="flex flex-col">
                    <span className="font-display text-xl font-extrabold leading-none tracking-[0.08em] text-white">
                      ASRT<span className="text-asrt-gold">.co</span>
                    </span>
                    <span className="mt-0.5 font-mono text-[9px] uppercase tracking-[0.24em] text-asrt-muted">
                      Navigation
                    </span>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setDrawerOpen(false)}
                  aria-label="Close navigation menu"
                  className="inline-flex h-8 w-8 items-center justify-center border border-white/12 text-asrt-muted transition-colors hover:border-asrt-gold/60 hover:text-white"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              {/* Drawer Body */}
              <div className="flex-1 overflow-y-auto px-6 py-5">
                {/* Category 1: Main Platform */}
                <div>
                  <p className="mb-2.5 font-mono text-[10px] uppercase tracking-[0.24em] text-asrt-gold">
                    Platform
                  </p>
                  <nav aria-label="Primary drawer navigation" className="space-y-1">
                    {primaryLinks.map((item) => {
                      const active =
                        item.href === "/" ? pathname === "/" : pathname.startsWith(item.href);
                      return (
                        <Link
                          key={item.href}
                          href={item.href}
                          aria-current={active ? "page" : undefined}
                          onClick={() => setDrawerOpen(false)}
                          className={`flex items-center justify-between border-l-2 px-3.5 py-2.5 font-mono text-xs uppercase tracking-[0.15em] transition-colors ${
                            active
                              ? "border-asrt-gold bg-asrt-gold/10 text-white"
                              : "border-transparent text-asrt-muted hover:border-white/25 hover:bg-white/[0.03] hover:text-white"
                          }`}
                        >
                          <span>{item.label}</span>
                          {item.href === "/drivers" && showEligibleDriverItem ? (
                            <span className="border border-emerald-500/40 bg-emerald-500/15 px-1.5 py-0.5 text-[9px] text-emerald-300">
                              Verified
                            </span>
                          ) : (
                            <ChevronRight className="h-3.5 w-3.5 opacity-50" />
                          )}
                        </Link>
                      );
                    })}
                  </nav>
                </div>

                {/* Category 2: Partnerships & Ecosystem */}
                <div className="mt-6 border-t border-white/[0.08] pt-5">
                  <p className="mb-2.5 font-mono text-[10px] uppercase tracking-[0.24em] text-asrt-gold">
                    Ecosystem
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
                          className={`flex items-center justify-between border-l-2 px-3.5 py-2 font-mono text-xs uppercase tracking-[0.14em] transition-colors ${
                            active
                              ? "border-asrt-gold bg-asrt-gold/10 text-white"
                              : "border-transparent text-asrt-muted hover:border-white/25 hover:bg-white/[0.03] hover:text-white"
                          }`}
                        >
                          <span>{item.label}</span>
                          <ChevronRight className="h-3.5 w-3.5 opacity-50" />
                        </Link>
                      );
                    })}
                    <Link
                      href="/contact"
                      aria-current={pathname === "/contact" ? "page" : undefined}
                      onClick={() => setDrawerOpen(false)}
                      className={`flex items-center justify-between border-l-2 px-3.5 py-2 font-mono text-xs uppercase tracking-[0.14em] transition-colors ${
                        pathname === "/contact"
                          ? "border-asrt-gold bg-asrt-gold/10 text-white"
                          : "border-transparent text-asrt-muted hover:border-white/25 hover:bg-white/[0.03] hover:text-white"
                      }`}
                    >
                      <span>Get in Touch</span>
                      <ChevronRight className="h-3.5 w-3.5 opacity-50" />
                    </Link>

                    {/* ASRT.co PIT SHOP (Strictly gated on global visibility) */}
                    {pitShopPublicEnabled && (
                      <Link
                        href="/pit-shop"
                        aria-current={isPitShopRoute ? "page" : undefined}
                        onClick={() => setDrawerOpen(false)}
                        className={`mt-3 flex items-center justify-between border px-3.5 py-3 transition-colors ${
                          isPitShopRoute
                            ? "border-asrt-gold bg-asrt-gold/12"
                            : "border-white/12 bg-black/50 hover:border-asrt-gold/60"
                        }`}
                      >
                        <div className="flex items-center gap-2.5">
                          <ShoppingBag className="h-4 w-4 text-asrt-gold" />
                          <PitShopBrandMark size="nav" />
                        </div>
                        <span className="font-mono text-[10px] uppercase tracking-wider text-asrt-goldLight">
                          India →
                        </span>
                      </Link>
                    )}
                  </div>
                </div>

                {/* Category 3: Account & Official Community (Zero Duplicate Controls) */}
                <div className="mt-6 border-t border-white/[0.08] pt-5">
                  <p className="mb-2.5 font-mono text-[10px] uppercase tracking-[0.24em] text-asrt-gold">
                    Account &amp; Community
                  </p>
                  <div className="space-y-2.5">
                    {showAsSignedInDriver ? (
                      <Link
                        href="/drivers/portal"
                        onClick={() => setDrawerOpen(false)}
                        className="flex w-full items-center justify-between border border-emerald-500/40 bg-emerald-500/10 px-4 py-3 font-mono text-xs uppercase tracking-wider text-emerald-200 transition-colors hover:border-emerald-400 hover:text-white"
                      >
                        <span className="inline-flex items-center gap-2.5">
                          <UserCheck className="h-4 w-4 text-emerald-400" />
                          <span>{driverLabel} · Portal</span>
                        </span>
                        <ChevronRight className="h-3.5 w-3.5" />
                      </Link>
                    ) : (
                      <button
                        type="button"
                        onClick={() => {
                          setDrawerOpen(false);
                          openAccountModal();
                        }}
                        className="asrt-panel-chamfer flex w-full items-center justify-between bg-asrt-accent px-4 py-3 font-mono text-xs font-semibold uppercase tracking-wider text-white transition-colors hover:bg-asrt-accentHover"
                      >
                        <span className="inline-flex items-center gap-2.5">
                          <SteamLogo className="h-4 w-4" />
                          <span>Account · Steam Sign In</span>
                        </span>
                        <ChevronRight className="h-3.5 w-3.5" />
                      </button>
                    )}

                    {hasDiscordInvite ? (
                      <a
                        href={discordInviteUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        onClick={() => setDrawerOpen(false)}
                        className="flex w-full items-center justify-between border border-[#5865F2]/55 bg-[#5865F2]/18 px-4 py-3 font-mono text-xs font-semibold uppercase tracking-wider text-white transition-colors hover:bg-[#5865F2]/30"
                      >
                        <span className="inline-flex items-center gap-2.5">
                          <DiscordLogo className="h-4 w-4 text-[#B9C2FF]" />
                          <span>Join ASRT Discord</span>
                        </span>
                        <ExternalLink className="h-3.5 w-3.5 opacity-80" />
                      </a>
                    ) : (
                      <div className="border border-white/10 bg-black/40 px-4 py-3 font-mono text-[10px] uppercase text-asrt-muted">
                        Official Discord Invite Pending
                      </div>
                    )}

                    {/* Owner Control Centre shown ONLY to real authenticated Owner */}
                    {isRealOwner && (
                      <Link
                        href="/admin"
                        onClick={() => setDrawerOpen(false)}
                        className="flex w-full items-center justify-between border border-asrt-gold/45 bg-asrt-gold/10 px-4 py-3 font-mono text-xs font-semibold uppercase tracking-wider text-asrt-goldLight transition-colors hover:bg-asrt-gold/20 hover:text-white"
                      >
                        <span className="inline-flex items-center gap-2.5">
                          <Shield className="h-4 w-4 text-asrt-gold" />
                          <span>Owner Admin Centre</span>
                        </span>
                        <ChevronRight className="h-3.5 w-3.5" />
                      </Link>
                    )}
                  </div>
                </div>
              </div>

              {/* Drawer Footer */}
              <div className="border-t border-white/[0.08] px-6 py-4">
                <p className="font-mono text-[10px] uppercase tracking-[0.2em] text-asrt-muted">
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
