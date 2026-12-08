"use client";

import React, { useState } from "react";
import { BadgeCheck, Check, Copy, ExternalLink, MessageCircle, Plus } from "lucide-react";

interface DiscordConnectActionsProps {
  discordUserId?: string | null;
  discordUsername?: string | null;
  discordLinked?: boolean;
  discordServerMemberVerified?: boolean;
  compact?: boolean;
}

/**
 * Real Discord Connection Actions (STRICTLY separate from ASRT-native Friends & Chat):
 * - Add Friend (+ icon): opens genuine Discord user profile destination & allows copying username + User ID.
 * - Chat icon: opens genuine Discord DM/contact destination with honest fallback explaining Discord privacy settings.
 * - Discord Member badge: shown ONLY when ASRT Discord server membership is verified via authorised ARC integration.
 */
export function DiscordConnectActions({
  discordUserId,
  discordUsername,
  discordLinked,
  discordServerMemberVerified,
  compact = false,
}: DiscordConnectActionsProps) {
  const [copiedField, setCopiedField] = useState<string | null>(null);
  const [showFallbackInfo, setShowFallbackInfo] = useState(false);

  const hasGenuineIdentity = Boolean(discordUserId || (discordLinked && discordUsername));
  if (!hasGenuineIdentity && !discordUsername) return null;

  const webProfileUrl = discordUserId ? `https://discord.com/users/${discordUserId}` : null;
  const appDmUrl = discordUserId ? `discord://-/users/${discordUserId}` : null;

  async function copyText(label: string, text: string, e: React.MouseEvent) {
    e.preventDefault();
    e.stopPropagation();
    try {
      await navigator.clipboard.writeText(text);
      setCopiedField(label);
      setTimeout(() => setCopiedField(null), 1800);
    } catch {
      // clipboard unavailable
    }
  }

  if (compact) {
    return (
      <div
        className="mt-3 flex flex-wrap items-center gap-1.5 border-t border-white/[0.06] pt-3"
        onClick={(e) => e.stopPropagation()}
      >
        {discordServerMemberVerified && (
          <span className="inline-flex items-center gap-1 border border-indigo-400/50 bg-indigo-500/20 px-2 py-0.5 font-mono text-[9px] uppercase text-indigo-200">
            <BadgeCheck className="h-3 w-3 text-indigo-300" />
            Discord Member
          </span>
        )}
        {webProfileUrl ? (
          <>
            <a
              href={webProfileUrl}
              target="_blank"
              rel="noopener noreferrer"
              title={`Add ${discordUsername || discordUserId} on Discord (opens Discord profile)`}
              className="inline-flex items-center gap-1 border border-indigo-400/35 bg-indigo-500/10 px-2 py-1 font-mono text-[10px] uppercase text-indigo-200 hover:bg-indigo-500/25"
            >
              <Plus className="h-3 w-3" />
              <span>Discord Friend</span>
            </a>
            <a
              href={appDmUrl || webProfileUrl}
              target="_blank"
              rel="noopener noreferrer"
              title="Open Discord Direct Message destination"
              className="inline-flex items-center gap-1 border border-indigo-400/35 bg-indigo-500/10 px-2 py-1 font-mono text-[10px] uppercase text-indigo-200 hover:bg-indigo-500/25"
            >
              <MessageCircle className="h-3 w-3" />
              <span>Discord Chat</span>
            </a>
          </>
        ) : (
          discordUsername && (
            <button
              type="button"
              onClick={(e) => copyText("handle", discordUsername, e)}
              className="inline-flex items-center gap-1 border border-indigo-400/30 bg-indigo-500/10 px-2 py-1 font-mono text-[10px] text-indigo-200 hover:bg-indigo-500/20"
            >
              {copiedField === "handle" ? (
                <Check className="h-3 w-3 text-emerald-400" />
              ) : (
                <Copy className="h-3 w-3" />
              )}
              <span>Discord: {discordUsername}</span>
            </button>
          )
        )}
      </div>
    );
  }

  return (
    <div className="mt-5 border border-indigo-400/25 bg-indigo-500/[0.06] p-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-2">
          <span className="font-mono text-[11px] uppercase tracking-wider text-indigo-200">
            Discord Connection
          </span>
          {discordServerMemberVerified ? (
            <span className="inline-flex items-center gap-1 border border-indigo-400/50 bg-indigo-500/25 px-2 py-0.5 font-mono text-[10px] uppercase text-white">
              <BadgeCheck className="h-3.5 w-3.5 text-indigo-300" />
              Discord Member (ASRT Server Verified)
            </span>
          ) : discordLinked ? (
            <span className="border border-white/15 bg-black/40 px-2 py-0.5 font-mono text-[10px] uppercase text-asrt-muted">
              Discord Linked · Server Membership Unverified
            </span>
          ) : null}
        </div>
        <button
          type="button"
          onClick={() => setShowFallbackInfo((v) => !v)}
          className="font-mono text-[10px] uppercase text-indigo-300 hover:underline"
        >
          {showFallbackInfo ? "Hide Discord Privacy Note" : "How Discord Requests Work"}
        </button>
      </div>

      <div className="mt-3 flex flex-wrap items-center gap-2">
        {/* Distinct Action 1: Add Friend (+ icon) */}
        {webProfileUrl ? (
          <a
            href={webProfileUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 border border-indigo-400/50 bg-indigo-500/20 px-3 py-2 font-mono text-[11px] font-semibold uppercase text-white hover:bg-indigo-500/35"
          >
            <Plus className="h-3.5 w-3.5" />
            <span>Add Friend on Discord</span>
            <ExternalLink className="h-3 w-3" />
          </a>
        ) : null}

        {/* Distinct Action 2: Chat icon */}
        {webProfileUrl ? (
          <a
            href={appDmUrl || webProfileUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 border border-indigo-400/40 bg-black/40 px-3 py-2 font-mono text-[11px] font-semibold uppercase text-indigo-200 hover:border-indigo-300 hover:text-white"
          >
            <MessageCircle className="h-3.5 w-3.5" />
            <span>Open Discord Chat</span>
            <ExternalLink className="h-3 w-3" />
          </a>
        ) : null}

        {/* Copy verified Discord Username */}
        {discordUsername && (
          <button
            type="button"
            onClick={(e) => copyText("username", discordUsername, e)}
            className="inline-flex items-center gap-1.5 border border-white/15 bg-black/40 px-3 py-2 font-mono text-[11px] text-white hover:border-indigo-400"
          >
            {copiedField === "username" ? (
              <Check className="h-3.5 w-3.5 text-emerald-400" />
            ) : (
              <Copy className="h-3.5 w-3.5 text-indigo-300" />
            )}
            <span>@{discordUsername}</span>
          </button>
        )}

        {/* Copy verified Discord User ID */}
        {discordUserId && (
          <button
            type="button"
            onClick={(e) => copyText("uid", discordUserId, e)}
            className="inline-flex items-center gap-1.5 border border-white/10 bg-black/40 px-2.5 py-2 font-mono text-[10px] text-asrt-muted hover:text-white"
          >
            {copiedField === "uid" ? (
              <Check className="h-3 w-3 text-emerald-400" />
            ) : (
              <Copy className="h-3 w-3" />
            )}
            <span>ID: {discordUserId}</span>
          </button>
        )}
      </div>

      {showFallbackInfo && (
        <p className="mt-3 border-t border-indigo-400/20 pt-2.5 text-xs leading-relaxed text-asrt-muted">
          Discord does not allow websites or bots to send friend requests or bypass DM privacy
          restrictions on your behalf. Clicking <strong>Add Friend on Discord</strong> or{" "}
          <strong>Open Discord Chat</strong> opens this driver&apos;s verified Discord identity
          directly in Discord. If Discord restricts DMs because you do not share a server, copy
          their verified username above or use ASRT&apos;s built-in Friends &amp; Private Messages.
        </p>
      )}
    </div>
  );
}
