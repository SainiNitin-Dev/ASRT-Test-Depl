"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import React, { useEffect, useRef, useState } from "react";
import { ChevronDown, ChevronRight, ExternalLink, Eye, Menu, Shield, UserCheck, X } from "lucide-react";

import { usePlatformSession, type OwnerPreviewMode } from "@/components/layout/OwnerPreviewContext";
import { PublicSignInModal } from "@/components/layout/PublicSignInModal";
import { AsrtBrandMark } from "@/components/ui/AsrtBrandMark";
import { DiscordLogo, SteamLogo } from "@/components/ui/BrandLogos";
import type { BrandSettings, NavigationItem } from "@/types/platform";

interface NavbarProps {
  brand: BrandSettings;
  navigation: NavigationItem[];
  pitShopFeatured: boolean;
}

const PARTNERS_GROUP_HREFS = new Set(["/partners", "/collaborators", "/sponsors"]);

const PREVIEW_OPTIONS: { mode: OwnerPreviewMode; label: string; description: string }[] = [
  { mode: "guest", label: "Public visitor", description: "Public pages with a guest session" },
  { mode: "steam_only", label: "Steam registered", description: "Steam sign-in with Discord verification pending" },
  { mode: "verified_member", label: "Verified member", description: "Steam sign-in and verified Discord membership" },
  { mode: "owner", label: "Owner / admin", description: "Authorised owner controls" },
];

type Popup = "partners" | "preview";

const navLink = "relative inline-flex min-h-11 items-center gap-2 rounded-lg px-2 text-sm font-medium text-asrt-muted transition-colors hover:bg-asrt-surface hover:text-asrt-text";
const menuLink = "relative flex min-h-11 w-full items-center justify-between gap-3 rounded-lg px-3 py-2 text-left text-sm text-asrt-muted transition-colors hover:bg-asrt-elevated hover:text-asrt-text";
const drawerAction = "asrt-button w-full !justify-between";

export function Navbar({ brand, navigation, pitShopFeatured }: NavbarProps) {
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
  const [popup, setPopup] = useState<Popup | null>(null);
  const drawerRef = useRef<HTMLDialogElement>(null);
  const menuTriggerRef = useRef<HTMLButtonElement>(null);
  const partnersRef = useRef<HTMLDivElement>(null);
  const previewRef = useRef<HTMLDivElement>(null);
  const firstFocus = useRef<"first" | "last">("first");

  const isHomeRoute = pathname === "/";
  const isPitShopRoute = pathname.startsWith("/pit-shop") || pathname.startsWith("/pit-stop");
  const pitShopPublicEnabled = brand.pit_shop_public_enabled !== false &&
    navigation.some((item) => item.is_visible && ["/pit-shop", "/pit-stop"].includes(item.href));
  const showPitShopInPrimaryNav = pitShopPublicEnabled && pitShopFeatured;

  const isSignedInAccount =
    effectiveAccessState !== "guest" && (Boolean(realSession?.authenticated) || isSimulatingPreview);
  const accountLabel =
    isSimulatingPreview && previewMode === "verified_member"
      ? "Verified member"
      : isSimulatingPreview && previewMode === "steam_only"
        ? "Steam registered"
        : realSession?.driver?.racing_name || realSession?.user?.display_name || "Portal";

  useEffect(() => {
    setDrawerOpen(false);
    setPopup(null);
  }, [pathname]);

  useEffect(() => {
    const dialog = drawerRef.current;
    if (!dialog) return;
    if (!drawerOpen) {
      if (dialog.open) dialog.close();
      return;
    }
    dialog.showModal();
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      if (dialog.open) dialog.close();
      document.body.style.overflow = previousOverflow;
    };
  }, [drawerOpen]);

  useEffect(() => {
    if (!popup) return;
    const container = popup === "partners" ? partnersRef.current : previewRef.current;
    const menuItems = container?.querySelectorAll<HTMLElement>("[role^='menuitem']");
    if (menuItems?.length) {
      menuItems[firstFocus.current === "first" ? 0 : menuItems.length - 1].focus();
    }
    function dismissOutside(event: PointerEvent) {
      if (event.target instanceof Node && !container?.contains(event.target)) setPopup(null);
    }
    document.addEventListener("pointerdown", dismissOutside);
    return () => document.removeEventListener("pointerdown", dismissOutside);
  }, [popup]);

  function togglePopup(name: Popup) {
    firstFocus.current = "first";
    setPopup(popup === name ? null : name);
  }

  function closePopup(container: HTMLElement) {
    container.querySelector<HTMLButtonElement>("[aria-haspopup='menu']")?.focus();
    setPopup(null);
  }

  function handlePopupKeys(event: React.KeyboardEvent<HTMLDivElement>, name: Popup) {
    const { currentTarget: container, key } = event;
    if (popup !== name) {
      if (key === "ArrowDown" || key === "ArrowUp") {
        event.preventDefault();
        firstFocus.current = key === "ArrowDown" ? "first" : "last";
        setPopup(name);
      }
      return;
    }

    if (key === "Escape") {
      event.preventDefault();
      event.stopPropagation();
      closePopup(container);
      return;
    }
    if (!["ArrowDown", "ArrowUp", "Home", "End"].includes(key)) return;
    const menuItems = Array.from(container.querySelectorAll<HTMLElement>("[role^='menuitem']"));
    if (!menuItems.length) return;

    event.preventDefault();
    const index = menuItems.indexOf(document.activeElement as HTMLElement);
    if (key === "Home") menuItems[0].focus();
    else if (key === "End") menuItems[menuItems.length - 1].focus();
    else if (key === "ArrowDown") menuItems[(index + 1) % menuItems.length].focus();
    else menuItems[(index <= 0 ? menuItems.length : index) - 1].focus();
  }

  function dismissPopupOnBlur(event: React.FocusEvent<HTMLDivElement>) {
    if (!event.currentTarget.contains(event.relatedTarget)) setPopup(null);
  }

  function closeDrawer() {
    drawerRef.current?.close();
    setDrawerOpen(false);
    menuTriggerRef.current?.focus();
  }

  const visibleNav = navigation.filter((item) => item.location === "header" && item.is_visible);
  const partnerSubLinks = visibleNav.filter((item) => PARTNERS_GROUP_HREFS.has(item.href));
  const primaryLinks = visibleNav
    .filter((item) => ["/", "/drivers", "/sim-shepherds", "/racing", "/news"].includes(item.href))
    .map((item) => ({ ...item, label: item.href === "/racing" && item.label === "Racing" ? "Racing & Events" : item.label }));
  const shop = visibleNav.find((item) => item.href === "/pit-stop" || item.href === "/pit-shop");
  const shopLabel = shop?.label === "ASRT Pit Stop" ? "Pit Shop" : shop?.label;
  const contact = visibleNav.find((item) => item.href === "/contact");
  const partnersActive = partnerSubLinks.some((item) => isCurrent(item.href));

  const discordInviteUrl = brand.discord_invite_url?.trim() || "";
  const hasDiscordInvite = /^https:\/\/(discord\.gg|discord\.com\/invite|discordapp\.com\/invite)\//i.test(discordInviteUrl);

  function isCurrent(href: string) {
    return pathname === href || (href !== "/" && pathname.startsWith(href + "/"));
  }

  function primaryLink(item: NavigationItem) {
    const active = isCurrent(item.href);
    return (
      <Link key={item.href} href={item.href} aria-current={active ? "page" : undefined}
        className={navLink + (active ? " asrt-current text-asrt-text" : "")}>
        {item.label}
      </Link>
    );
  }

  function drawerLink(href: string, label: string | undefined, active: boolean) {
    return (
      <Link key={href} href={href} aria-current={active ? "page" : undefined} onClick={closeDrawer}
        className={menuLink + (active ? " asrt-current bg-asrt-elevated text-asrt-text" : "")}>
        <span>{label}</span>
        {href === "/drivers" && effectiveAccessState === "verified_member"
          ? <span className="asrt-meta">Verified</span>
          : <ChevronRight aria-hidden="true" size={16} strokeWidth={1.5} />}
      </Link>
    );
  }

  return (
    <>
      <header className="fixed inset-x-0 top-0 z-50 border-b border-white/10 bg-asrt-bg">
        <div className="mx-auto flex h-[72px] max-w-7xl items-center justify-between gap-2 px-4 sm:gap-4 sm:px-8">
          <Link href="/" aria-label="ASRT home" className="inline-flex min-h-11 shrink-0 items-center rounded-lg">
            <AsrtBrandMark src={brand.logo_url || undefined} className="h-5 max-w-28 sm:h-7 sm:max-w-40" />
          </Link>

          <nav aria-label="Main navigation" className="hidden min-w-0 items-center gap-1 xl:flex 2xl:gap-3">
            {primaryLinks.slice(0, 3).map(primaryLink)}
            {partnerSubLinks.length > 0 && (
              <div ref={partnersRef} className="relative" onBlur={dismissPopupOnBlur}
                onKeyDown={(event) => handlePopupKeys(event, "partners")}>
                <button type="button" onClick={() => togglePopup("partners")} aria-expanded={popup === "partners"}
                  aria-haspopup="menu" aria-controls={popup === "partners" ? "asrt-partners-menu" : undefined}
                  className={navLink + (partnersActive ? " asrt-current text-asrt-text" : "")}>
                  Partners
                  <ChevronDown aria-hidden="true" size={16} strokeWidth={1.5} />
                </button>
                {popup === "partners" && (
                  <div id="asrt-partners-menu" role="menu" aria-label="Partners"
                    className="asrt-panel absolute left-0 top-full mt-2 w-52 p-2 shadow-lg">
                    {partnerSubLinks.map((item) => (
                      <Link key={item.id} href={item.href} role="menuitem" tabIndex={-1}
                        aria-current={isCurrent(item.href) ? "page" : undefined}
                        onClick={() => { if (partnersRef.current) closePopup(partnersRef.current); }}
                        className={menuLink + (isCurrent(item.href) ? " asrt-current bg-asrt-elevated text-asrt-text" : "")}>
                        {item.label}
                        <ChevronRight aria-hidden="true" size={16} strokeWidth={1.5} />
                      </Link>
                    ))}
                  </div>
                )}
              </div>
            )}
            {primaryLinks.slice(3).map(primaryLink)}
            {showPitShopInPrimaryNav && (
              <Link href="/pit-shop" aria-current={isPitShopRoute ? "page" : undefined}
                className={navLink + (isPitShopRoute ? " asrt-current text-asrt-text" : "")}>
                {shopLabel}
              </Link>
            )}
          </nav>

          <div className="flex min-w-0 items-center gap-1 sm:gap-2">
            {isSignedInAccount ? (
              <div className="hidden min-w-0 md:block">
                <Link href="/drivers/portal" className="asrt-button asrt-button--quiet">
                  <span className="max-w-28 truncate">{accountLabel}</span>
                </Link>
              </div>
            ) : (
              <button type="button" onClick={openAccountModal} aria-haspopup="dialog"
                className="asrt-button asrt-button--quiet whitespace-nowrap !px-2 sm:!px-4">
                Account
              </button>
            )}

            {isRealOwner && (
              <div ref={previewRef} className="relative" onBlur={dismissPopupOnBlur}
                onKeyDown={(event) => handlePopupKeys(event, "preview")}>
                <button type="button" onClick={() => togglePopup("preview")} aria-expanded={popup === "preview"}
                  aria-haspopup="menu" aria-controls={popup === "preview" ? "asrt-preview-menu" : undefined}
                  aria-label="Owner access preview"
                  className={"asrt-button asrt-button--quiet min-w-[44px] !px-2 " + (isSimulatingPreview ? "asrt-current" : "")}>
                  {isSimulatingPreview
                    ? <Eye aria-hidden="true" size={16} strokeWidth={1.5} />
                    : <Shield aria-hidden="true" size={16} strokeWidth={1.5} />}
                  <span className="hidden sm:inline">{isSimulatingPreview ? "Preview" : "Owner"}</span>
                </button>
                {popup === "preview" && (
                  <div id="asrt-preview-menu" role="menu" aria-label="Owner access preview"
                    className="asrt-panel absolute -right-12 top-full mt-2 w-72 max-w-[calc(100vw-2rem)] p-2 shadow-lg sm:right-0">
                    <div className="px-3 pb-2 pt-1">
                      <p className="text-sm font-semibold text-asrt-text">Access preview</p>
                      <p className="asrt-meta mt-1">Preview the site as another user type</p>
                    </div>
                    {PREVIEW_OPTIONS.map((option) => {
                      const active = previewMode === option.mode;
                      return (
                        <button key={option.mode} type="button" role="menuitemradio" tabIndex={-1} aria-checked={active}
                          onClick={() => {
                            setPreviewMode(option.mode);
                            if (previewRef.current) closePopup(previewRef.current);
                          }}
                          className={menuLink + (active ? " asrt-current bg-asrt-elevated text-asrt-text" : "")}>
                          <span>
                            <span className="block font-medium">{option.label}</span>
                            <span className="asrt-meta block">{option.description}</span>
                          </span>
                        </button>
                      );
                    })}
                    <div className="mt-2 border-t border-white/10 pt-2">
                      <Link href="/admin" role="menuitem" tabIndex={-1}
                        onClick={() => { if (previewRef.current) closePopup(previewRef.current); }} className={menuLink}>
                        Open Admin Center
                        <ChevronRight aria-hidden="true" size={16} strokeWidth={1.5} />
                      </Link>
                    </div>
                  </div>
                )}
              </div>
            )}

            <button type="button" onClick={() => { setPopup(null); setDrawerOpen(true); }}
              ref={menuTriggerRef} aria-haspopup="dialog" aria-expanded={drawerOpen}
              aria-controls="asrt-navigation-drawer" aria-label="Open navigation menu"
              className="asrt-button asrt-button--quiet w-11 !px-2">
              <Menu aria-hidden="true" size={20} strokeWidth={1.5} />
            </button>
          </div>
        </div>
      </header>

      {!isHomeRoute && <div className="h-[72px]" aria-hidden="true" />}

      <dialog id="asrt-navigation-drawer" ref={drawerRef} aria-labelledby="asrt-navigation-title"
        className="fixed inset-y-0 left-auto right-0 m-0 h-full max-h-none w-full max-w-sm overflow-hidden border-l border-white/10 bg-asrt-surface text-asrt-text backdrop:bg-black/75"
        onCancel={(event) => { event.preventDefault(); closeDrawer(); }}
        onClick={(event) => {
          if (event.target !== event.currentTarget) return;
          const bounds = event.currentTarget.getBoundingClientRect();
          if (event.clientX < bounds.left || event.clientX > bounds.right) closeDrawer();
        }}>
        <div className="flex h-full flex-col">
          <div className="flex items-center justify-between border-b border-white/10 px-6 py-3">
            <h2 id="asrt-navigation-title" className="text-base font-semibold">Navigation</h2>
            <button type="button" autoFocus onClick={closeDrawer} aria-label="Close navigation menu"
              className="asrt-button asrt-button--quiet w-11 !px-2">
              <X aria-hidden="true" size={20} strokeWidth={1.5} />
            </button>
          </div>

          <div className="flex-1 space-y-6 overflow-y-auto overscroll-contain px-4 py-4">
            <nav aria-label="Drawer navigation" className="space-y-1">
              {primaryLinks.map((item) => drawerLink(item.href, item.label, isCurrent(item.href)))}
              {showPitShopInPrimaryNav && drawerLink("/pit-shop", shopLabel, isPitShopRoute)}
            </nav>

            {(partnerSubLinks.length > 0 || contact || (pitShopPublicEnabled && !showPitShopInPrimaryNav)) && (
              <div className="border-t border-white/10 pt-4">
                <p className="asrt-meta mb-2 px-3">Partnerships &amp; support</p>
                <div className="space-y-1">
                  {partnerSubLinks.map((item) => drawerLink(item.href, item.label, isCurrent(item.href)))}
                  {contact && drawerLink("/contact", contact.label, isCurrent("/contact"))}
                  {pitShopPublicEnabled && !showPitShopInPrimaryNav && drawerLink("/pit-shop", shopLabel, isPitShopRoute)}
                </div>
              </div>
            )}

            <div className="space-y-2 border-t border-white/10 pt-4">
              <p className="asrt-meta mb-2 px-3">Account &amp; community</p>
              {isSignedInAccount ? (
                <Link href="/drivers/portal" onClick={closeDrawer} className={drawerAction + " asrt-button--secondary"}>
                  <span className="inline-flex items-center gap-2">
                    <UserCheck aria-hidden="true" size={16} strokeWidth={1.5} />
                    <span className="min-w-0 break-words text-left">{accountLabel} · Driver Portal</span>
                  </span>
                  <ChevronRight aria-hidden="true" size={16} strokeWidth={1.5} />
                </Link>
              ) : (
                <button type="button" onClick={() => { closeDrawer(); openAccountModal(); }}
                  className={drawerAction + " asrt-button--primary"} aria-haspopup="dialog">
                  <span className="inline-flex items-center gap-2"><SteamLogo /> Account sign-in</span>
                  <ChevronRight aria-hidden="true" size={16} strokeWidth={1.5} />
                </button>
              )}
              {hasDiscordInvite && (
                <a href={discordInviteUrl} target="_blank" rel="noopener noreferrer" onClick={closeDrawer}
                  className={drawerAction + " asrt-button--secondary"}>
                  <span className="inline-flex items-center gap-2"><DiscordLogo /> Join ASRT Discord</span>
                  <ExternalLink aria-hidden="true" size={16} strokeWidth={1.5} />
                </a>
              )}
              {isRealOwner && (
                <Link href="/admin" onClick={closeDrawer} className={drawerAction + " asrt-button--secondary"}>
                  <span className="inline-flex items-center gap-2">
                    <Shield aria-hidden="true" size={16} strokeWidth={1.5} />
                    Open Admin Center
                  </span>
                  <ChevronRight aria-hidden="true" size={16} strokeWidth={1.5} />
                </Link>
              )}
            </div>
          </div>
        </div>
      </dialog>

      <PublicSignInModal open={accountModalOpen} onClose={closeAccountModal} discordInviteUrl={discordInviteUrl} />
    </>
  );
}
