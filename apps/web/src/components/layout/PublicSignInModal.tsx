"use client";

import React, { useEffect } from "react";
import { AlertCircle, ArrowRight, ExternalLink, ShieldCheck, X } from "lucide-react";

import { getSteamLoginStartUrl } from "@/lib/driver-api";

export const WELCOME_MODAL_DISMISSED_KEY = "asrt_welcome_dismissed_session";

interface PublicSignInModalProps {
  open: boolean;
  onClose: () => void;
  discordInviteUrl: string;
}

/**
 * Welcome & Public Sign-In Modal:
 * Offers the exact three choices:
 *   1. Sign in with Steam (primary & ONLY website authentication — zero email login)
 *   2. Join ASRT Discord (uses ONLY the centrally configured server invite URL; never redirects to Contact)
 *   3. Explore ASRT as Guest (remembers dismissal for this browsing session; Sign In button always reopens it)
 * Never auto-dismisses; stays visible until the visitor chooses or closes it.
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

  if (!open) return null;

  const hasValidDiscordInvite = Boolean(
    discordInviteUrl &&
      /^https:\/\/(discord\.gg|discord\.com\/invite|discordapp\.com\/invite)\//i.test(
        discordInviteUrl.trim()
      )
  );

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="asrt-signin-modal-title"
      className="fixed inset-0 z-[90] flex items-center justify-center bg-black/80 px-4 py-6 backdrop-blur-sm overflow-y-auto"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="asrt-panel asrt-panel-chamfer relative w-full max-w-md border border-white/15 bg-asrt-surface p-7 shadow-2xl">
        <button
          type="button"
          onClick={onClose}
          aria-label="Close welcome sign in modal"
          className="absolute right-4 top-4 inline-flex h-8 w-8 items-center justify-center border border-white/10 text-asrt-muted hover:border-white/30 hover:text-white"
        >
          <X className="h-4 w-4" />
        </button>

        <p className="font-mono text-[11px] uppercase tracking-[0.22em] text-asrt-accent">
          Welcome to ASRT
        </p>
        <h2
          id="asrt-signin-modal-title"
          className="mt-2 font-display text-3xl font-extrabold uppercase text-white"
        >
          Enter The Grid
        </h2>
        <p className="mt-2 text-sm leading-relaxed text-asrt-muted">
          Choose how you would like to continue. Steam OpenID is ASRT&apos;s only website sign-in
          method; simulator directories unlock once your ASRT Discord server membership is verified.
        </p>

        <div className="mt-6 space-y-3">
          {/* Choice 1: Sign in with Steam */}
          <a
            href={getSteamLoginStartUrl()}
            className="asrt-panel-chamfer flex w-full items-center justify-center gap-2.5 border border-asrt-accent/70 bg-[#171a21] px-5 py-3.5 font-mono text-xs font-bold uppercase tracking-[0.15em] text-white transition-colors hover:bg-asrt-accent"
          >
            <span>Sign in with Steam</span>
            <ArrowRight className="h-4 w-4" />
          </a>

          {/* Choice 2: Join ASRT Discord (genuine configured invite ONLY — never /contact) */}
          {hasValidDiscordInvite ? (
            <a
              href={discordInviteUrl}
              target="_blank"
              rel="noopener noreferrer"
              onClick={onClose}
              className="flex w-full items-center justify-center gap-2 border border-indigo-400/50 bg-indigo-500/20 px-5 py-3 font-mono text-xs font-semibold uppercase tracking-[0.14em] text-white hover:bg-indigo-500/35"
            >
              <span>Join ASRT Discord</span>
              <ExternalLink className="h-3.5 w-3.5" />
            </a>
          ) : (
            <div className="flex items-start gap-2 border border-amber-400/30 bg-amber-500/10 px-4 py-3 text-xs text-amber-200">
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-amber-400" />
              <span>
                <strong>Join ASRT Discord:</strong> Server invite URL not configured yet in Owner
                Admin.
              </span>
            </div>
          )}

          {/* Choice 3: Explore ASRT as Guest */}
          <button
            type="button"
            onClick={onClose}
            className="w-full border border-white/15 bg-black/40 py-3 font-mono text-xs font-semibold uppercase tracking-wider text-asrt-text hover:border-white/35 hover:text-white"
          >
            Explore ASRT as Guest
          </button>
        </div>

        <div className="mt-5 flex items-start gap-2 border-t border-white/[0.08] pt-4 text-[11px] text-asrt-muted">
          <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-emerald-400" />
          <span>
            No email registration or passwords. You can reopen this dialog anytime from the Sign In
            button in the navigation bar.
          </span>
        </div>
      </div>
    </div>
  );
}
