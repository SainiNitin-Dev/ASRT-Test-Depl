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
      className="fixed inset-0 m-0 h-full max-h-none w-full max-w-none overflow-y-auto overscroll-contain bg-transparent text-asrt-text backdrop:bg-black/75"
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
        <div className="asrt-panel relative w-full max-w-md p-6 shadow-lg sm:p-8">
          <button
            type="button"
            autoFocus
            onClick={onClose}
            aria-label="Close sign-in"
            className="asrt-button asrt-button--quiet absolute right-4 top-4 w-11 !px-2"
          >
            <X aria-hidden="true" size={20} strokeWidth={1.5} />
          </button>

          <div className="mb-4">
            <AsrtBrandMark className="h-9" />
          </div>
          <h2
            id="asrt-signin-modal-title"
            className="font-display text-4xl font-semibold leading-tight"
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
              className="asrt-button asrt-button--primary w-full"
            >
              <SteamLogo />
              <span>Sign in with Steam</span>
              <ArrowRight aria-hidden="true" size={16} strokeWidth={1.5} />
            </a>
            {hasValidDiscordInvite && (
              <a
                href={discordInviteUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="asrt-button asrt-button--secondary w-full"
              >
                <DiscordLogo />
                <span>Join ASRT Discord</span>
                <ExternalLink aria-hidden="true" size={16} strokeWidth={1.5} />
              </a>
            )}
          </div>

          <div className="mt-6 flex justify-center border-t border-white/10 pt-3">
            <Link
              href="/admin"
              onClick={onClose}
              className="asrt-button asrt-button--quiet"
            >
              <ShieldCheck aria-hidden="true" size={16} strokeWidth={1.5} />
              Admin sign-in
            </Link>
          </div>
        </div>
      </div>
    </dialog>
  );
}
