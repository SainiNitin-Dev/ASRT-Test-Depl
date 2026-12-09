"use client";

import { AnimatePresence, motion } from "framer-motion";
import React, { useEffect } from "react";
import { AlertCircle, ArrowRight, ExternalLink, ShieldCheck, X } from "lucide-react";

import { AsrtBrandMark } from "@/components/ui/AsrtBrandMark";
import { DiscordLogo, SteamLogo } from "@/components/ui/BrandLogos";
import { getSteamLoginStartUrl } from "@/lib/driver-api";
import { modalContentTransition, modalOverlayTransition } from "@/lib/motion";

export const WELCOME_MODAL_DISMISSED_KEY = "asrt_welcome_dismissed_session";

interface PublicSignInModalProps {
  open: boolean;
  onClose: () => void;
  discordInviteUrl: string;
}

/**
 * Canonical Account & Public Sign-In Modal:
 * Single consistent registration/sign-in entry point across ASRT.co Driver Network:
 *   1. Sign in with Steam (official Steam OpenID 2.0 — primary & ONLY website login)
 *   2. Join ASRT Discord (canonical server invite from Owner Admin — never redirects elsewhere)
 *   3. Explore ASRT as Guest (remembers dismissal for this session; Account always reopens)
 */
export function PublicSignInModal({
  open,
  onClose,
  discordInviteUrl,
}: PublicSignInModalProps) {
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, onClose]);

  const hasValidDiscordInvite = Boolean(
    discordInviteUrl &&
      /^https:\/\/(discord\.gg|discord\.com\/invite|discordapp\.com\/invite)\//i.test(
        discordInviteUrl.trim()
      )
  );

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          role="dialog"
          aria-modal="true"
          aria-labelledby="asrt-signin-modal-title"
          initial={modalOverlayTransition.initial}
          animate={modalOverlayTransition.animate}
          exit={modalOverlayTransition.exit}
          className="fixed inset-0 z-[90] flex items-center justify-center overflow-y-auto bg-black/82 px-4 py-6 backdrop-blur-md"
          onClick={(e) => {
            if (e.target === e.currentTarget) onClose();
          }}
        >
          <motion.div
            initial={modalContentTransition.initial}
            animate={modalContentTransition.animate}
            exit={modalContentTransition.exit}
            className="asrt-panel asrt-panel-chamfer relative w-full max-w-md border border-white/14 bg-asrt-surface p-7 shadow-2xl"
          >
            <div className="asrt-gold-hairline absolute inset-x-0 top-0 h-[1px]" />

            <button
              type="button"
              onClick={onClose}
              aria-label="Close welcome sign in modal"
              className="absolute right-4 top-4 inline-flex h-8 w-8 items-center justify-center border border-white/10 text-asrt-muted transition-colors hover:border-asrt-gold/50 hover:text-white"
            >
              <X className="h-4 w-4" />
            </button>

            <div className="mb-4">
              <AsrtBrandMark className="h-9" />
            </div>
            <h2
              id="asrt-signin-modal-title"
              className="mt-2 font-display text-3xl font-extrabold uppercase tracking-tight text-white"
            >
              Enter The Grid
            </h2>
            <p className="mt-2 text-sm leading-relaxed text-asrt-muted">
              Sign in or register through official Steam OpenID. Link Discord and join the official
              ASRT server to unlock member simulator directories.
            </p>

            <div className="mt-6 space-y-3">
              {/* Choice 1: Canonical Steam OpenID Sign-In with genuine Steam logo */}
              <a
                href={getSteamLoginStartUrl()}
                className="asrt-panel-chamfer flex w-full items-center justify-center gap-3 bg-asrt-accent px-5 py-3.5 font-mono text-xs font-bold uppercase tracking-[0.14em] text-white transition-all hover:bg-asrt-accentHover active:scale-[0.985]"
              >
                <SteamLogo className="h-5 w-5 shrink-0 text-white" />
                <span>Sign in with Steam</span>
                <ArrowRight className="h-4 w-4" />
              </a>

              {/* Choice 2: Canonical ASRT Discord Invite with genuine Discord logo */}
              {hasValidDiscordInvite ? (
                <a
                  href={discordInviteUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={onClose}
                  className="flex w-full items-center justify-center gap-2.5 border border-[#5865F2]/55 bg-[#5865F2]/16 px-5 py-3 font-mono text-xs font-semibold uppercase tracking-[0.14em] text-white transition-colors hover:bg-[#5865F2]/30"
                >
                  <DiscordLogo className="h-4 w-4 shrink-0 text-[#B9C2FF]" />
                  <span>Join ASRT Discord</span>
                  <ExternalLink className="h-3.5 w-3.5" />
                </a>
              ) : (
                <div className="flex items-start gap-2 border border-amber-400/30 bg-amber-500/10 px-4 py-3 text-xs text-amber-200">
                  <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-amber-400" />
                  <span>
                    <strong>Join ASRT Discord:</strong> Server invite URL not configured or invalid
                    in Owner Admin.
                  </span>
                </div>
              )}

              {/* Choice 3: Explore ASRT as Guest */}
              <button
                type="button"
                onClick={onClose}
                className="w-full border border-white/12 bg-black/40 py-3 font-mono text-xs font-semibold uppercase tracking-wider text-asrt-text transition-colors hover:border-asrt-gold/45 hover:text-white"
              >
                Explore ASRT as Guest
              </button>
            </div>

            <div className="mt-5 flex items-start gap-2 border-t border-white/[0.08] pt-4 text-[11px] text-asrt-muted">
              <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-asrt-gold" />
              <span>
                Passwordless Steam OpenID authentication only — no email registration. Reopen
                anytime from <strong className="text-white">Account</strong> or the navigation menu.
              </span>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
