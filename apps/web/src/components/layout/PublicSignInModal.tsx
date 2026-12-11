"use client";

import Link from "next/link";
import { useEffect, useRef } from "react";
import { ArrowRight, ExternalLink, ShieldCheck, X } from "lucide-react";

import { AsrtBrandMark } from "@/components/ui/AsrtBrandMark";
import { DiscordLogo, SteamLogo } from "@/components/ui/BrandLogos";
import { getSteamLoginStartUrl } from "@/lib/driver-api";

interface PublicSignInModalProps {
  open: boolean;
  onClose: () => void;
  discordInviteUrl: string;
}

export function PublicSignInModal({
  open,
  onClose,
  discordInviteUrl,
}: PublicSignInModalProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog || dialog.open === open) return;
    if (open) dialog.showModal();
    else dialog.close();
  }, [open]);

  const hasValidDiscordInvite = Boolean(
    discordInviteUrl &&
      /^https:\/\/(discord\.gg|discord\.com\/invite|discordapp\.com\/invite)\//i.test(
        discordInviteUrl.trim()
      )
  );

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby="asrt-signin-modal-title"
      className="fixed inset-0 m-0 h-full max-h-none w-full max-w-none overflow-y-auto overscroll-contain bg-transparent text-white backdrop:bg-black/80 backdrop:backdrop-blur-md"
      onCancel={(event) => {
        event.preventDefault();
        onClose();
      }}
    >
      <div
        className="grid min-h-full place-items-center px-4 py-6"
        onClick={(event) => {
          if (event.target === event.currentTarget) onClose();
        }}
      >
        <div className="asrt-panel asrt-panel-chamfer relative w-full max-w-md border border-white/14 bg-asrt-surface p-6 shadow-2xl sm:p-7">
          <div className="asrt-gold-hairline absolute inset-x-0 top-0 h-[1px]" />

          <button
            type="button"
            onClick={onClose}
            aria-label="Close sign-in"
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
            Sign in to ASRT
          </h2>
          <p className="mt-2 text-sm leading-relaxed text-asrt-muted">
            Use Steam to sign in or create your driver account. Link Discord and join the ASRT server
            to access member simulator directories.
          </p>

          <div className="mt-6 space-y-3">
            <a
              href={getSteamLoginStartUrl()}
              className="asrt-panel-chamfer flex w-full items-center justify-center gap-3 bg-asrt-accent px-5 py-3.5 font-mono text-xs font-bold uppercase tracking-[0.14em] text-white transition-colors hover:bg-asrt-accentHover"
            >
              <SteamLogo className="h-5 w-5 shrink-0 text-white" />
              <span>Sign in with Steam</span>
              <ArrowRight className="h-4 w-4" />
            </a>
            {hasValidDiscordInvite && (
              <a
                href={discordInviteUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="flex w-full items-center justify-center gap-2.5 border border-[#5865F2]/55 bg-[#5865F2]/16 px-5 py-3 font-mono text-xs font-semibold uppercase tracking-[0.14em] text-white transition-colors hover:bg-[#5865F2]/30"
              >
                <DiscordLogo className="h-4 w-4 shrink-0 text-[#B9C2FF]" />
                <span>Join ASRT Discord</span>
                <ExternalLink className="h-3.5 w-3.5" />
              </a>
            )}
          </div>

          <div className="mt-5 flex justify-center border-t border-white/[0.08] pt-4 text-xs">
            <Link
              href="/admin"
              onClick={onClose}
              className="inline-flex items-center gap-1.5 font-semibold text-asrt-gold transition-colors hover:text-white"
            >
              <ShieldCheck className="h-4 w-4" aria-hidden="true" />
              Admin sign-in
            </Link>
          </div>
        </div>
      </div>
    </dialog>
  );
}
