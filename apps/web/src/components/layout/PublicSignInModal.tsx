"use client";

import Link from "next/link";
import React, { useEffect } from "react";
import { ArrowRight, ShieldCheck, X } from "lucide-react";

import { getSteamLoginStartUrl } from "@/lib/driver-api";

interface PublicSignInModalProps {
  open: boolean;
  onClose: () => void;
  discordHref: string;
  discordExternal: boolean;
}

/**
 * Public Sign-In Modal:
 * - Steam OpenID 2.0 is the primary and ONLY website authentication method (no email login/registration).
 * - Direct Join ASRT Discord option without requiring registration.
 * - Easy cancel/close back to public browsing without ever trapping visitors.
 */
export function PublicSignInModal({
  open,
  onClose,
  discordHref,
  discordExternal,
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

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="asrt-signin-modal-title"
      className="fixed inset-0 z-[80] flex items-center justify-center bg-black/80 px-4 backdrop-blur-sm"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="asrt-panel asrt-panel-chamfer relative w-full max-w-md border border-white/15 bg-asrt-surface p-7 shadow-2xl">
        <button
          type="button"
          onClick={onClose}
          aria-label="Close sign in dialog"
          className="absolute right-4 top-4 inline-flex h-8 w-8 items-center justify-center border border-white/10 text-asrt-muted hover:border-white/30 hover:text-white"
        >
          <X className="h-4 w-4" />
        </button>

        <p className="font-mono text-[11px] uppercase tracking-[0.22em] text-asrt-accent">
          ASRT Driver Access
        </p>
        <h2
          id="asrt-signin-modal-title"
          className="mt-2 font-display text-3xl font-extrabold uppercase text-white"
        >
          Sign In With Steam
        </h2>
        <p className="mt-2 text-sm leading-relaxed text-asrt-muted">
          Steam OpenID is ASRT&apos;s only website authentication method. Public browsing and
          joining Discord never require an account.
        </p>

        <div className="mt-6 space-y-3">
          <a
            href={getSteamLoginStartUrl()}
            className="asrt-panel-chamfer flex w-full items-center justify-center gap-2.5 border border-asrt-accent/70 bg-[#171a21] px-5 py-3.5 font-mono text-xs font-bold uppercase tracking-[0.15em] text-white transition-colors hover:bg-asrt-accent"
          >
            <span>Sign in with Steam (Official OpenID)</span>
            <ArrowRight className="h-4 w-4" />
          </a>

          {discordExternal ? (
            <a
              href={discordHref}
              target="_blank"
              rel="noopener noreferrer"
              onClick={onClose}
              className="flex w-full items-center justify-center gap-2 border border-indigo-400/40 bg-indigo-500/15 px-5 py-3 font-mono text-xs font-semibold uppercase tracking-[0.14em] text-indigo-200 hover:bg-indigo-500/25"
            >
              <span>Join ASRT Discord</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </a>
          ) : (
            <Link
              href={discordHref}
              onClick={onClose}
              className="flex w-full items-center justify-center gap-2 border border-indigo-400/40 bg-indigo-500/15 px-5 py-3 font-mono text-xs font-semibold uppercase tracking-[0.14em] text-indigo-200 hover:bg-indigo-500/25"
            >
              <span>Join ASRT Discord</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          )}

          <button
            type="button"
            onClick={onClose}
            className="w-full border border-white/10 py-2.5 font-mono text-[11px] uppercase tracking-wider text-asrt-muted hover:border-white/25 hover:text-white"
          >
            Cancel &amp; Continue Browsing
          </button>
        </div>

        <div className="mt-5 flex items-start gap-2 border-t border-white/[0.08] pt-4 text-[11px] text-asrt-muted">
          <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-emerald-400" />
          <span>
            No email registration or passwords required. You can sign in anytime from the Drivers
            page or top navigation.
          </span>
        </div>
      </div>
    </div>
  );
}
