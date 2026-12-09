"use client";

import React, { useState } from "react";
import { AlertCircle, BadgeCheck, Check, Copy, ExternalLink, MessageCircle, Plus } from "lucide-react";

interface DiscordConnectActionsProps {
  discordUserId?: string | null;
  discordUsername?: string | null;
  discordLinked?: boolean;
  discordServerMemberVerified?: boolean;
  compact?: boolean;
}

const DISCORD_SNOWFLAKE_RE = /^\d{17,20}$/;

/**
 * Real Discord Connection Actions (STRICTLY separate from ASRT-native Friends & Chat):
 * - Add Friend (+ icon): opens the driver's genuine Discord profile destination (https://discord.com/users/{id})
 *   and allows copying their verified username & User ID. Never claims a friend request was sent.
 * - Chat icon: opens the driver's genuine Discord DM destination (discord://-/users/{id}) with an honest
 *   fallback explaining Discord privacy rules. Never claims a message was sent.
 * - Unsupported destinations (missing or invalid Discord Snowflake ID): displays a clear, honest fallback
 *   instead of a broken link, offering verified handle copy and pointing to ASRT-native Friends & Messages.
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

  const trimmedId = (discordUserId || "").trim();
  const trimmedUsername = (discordUsername || "").trim();
  const hasValidSnowflake = DISCORD_SNOWFLAKE_RE.test(trimmedId);
  const hasAnyIdentity = Boolean(hasValidSnowflake || trimmedUsername || discordLinked);

  if (!hasAnyIdentity) return null;

  const webProfileUrl = hasValidSnowflake ? `https://discord.com/users/${trimmedId}` : null;
  const appDmUrl = hasValidSnowflake ? `discord://-/users/${trimmedId}` : null;
  const displayTarget = trimmedUsername ? `@${trimmedUsername}` : hasValidSnowflake ? `ID ${trimmedId}` : "this driver";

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
        data-discord-target-id={hasValidSnowflake ? trimmedId : ""}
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
              aria-label={`Open Discord profile to add ${displayTarget} as friend`}
              title={`Open ${displayTarget} on Discord to send a friend request yourself`}
              className="inline-flex items-center gap-1 border border-indigo-400/35 bg-indigo-500/10 px-2 py-1 font-mono text-[10px] uppercase text-indigo-200 hover:bg-indigo-500/25"
            >
              <Plus className="h-3 w-3" />
              <span>Discord Friend</span>
            </a>
            <a
              href={appDmUrl || webProfileUrl}
              target="_blank"
              rel="noopener noreferrer"
              aria-label={`Open Discord direct chat destination for ${displayTarget}`}
              title={`Open Discord direct chat destination for ${displayTarget}`}
              className="inline-flex items-center gap-1 border border-indigo-400/35 bg-indigo-500/10 px-2 py-1 font-mono text-[10px] uppercase text-indigo-200 hover:bg-indigo-500/25"
            >
              <MessageCircle className="h-3 w-3" />
              <span>Discord Chat</span>
            </a>
          </>
        ) : trimmedUsername ? (
          <button
            type="button"
            onClick={(e) => copyText("handle", trimmedUsername, e)}
            title="Direct Discord deep-link unavailable without verified Discord ID — click to copy handle"
            className="inline-flex items-center gap-1 border border-indigo-400/30 bg-indigo-500/10 px-2 py-1 font-mono text-[10px] text-indigo-200 hover:bg-indigo-500/20"
          >
            {copiedField === "handle" ? (
              <Check className="h-3 w-3 text-emerald-400" />
            ) : (
              <Copy className="h-3 w-3" />
            )}
            <span>Copy Handle: @{trimmedUsername}</span>
          </button>
        ) : (
          <span className="font-mono text-[10px] text-asrt-muted">
            Discord destination unavailable — use ASRT Friends
          </span>
        )}
      </div>
    );
  }

  return (
    <div
      className="mt-5 border border-indigo-400/25 bg-indigo-500/[0.06] p-4"
      data-discord-target-id={hasValidSnowflake ? trimmedId : ""}
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-2">
          <span className="font-mono text-[11px] uppercase tracking-wider text-indigo-200">
            Discord Connection (Separate from ASRT Friends &amp; Chat)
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
            aria-label={`Open Discord profile to add ${displayTarget} as friend`}
            className="inline-flex items-center gap-1.5 border border-indigo-400/50 bg-indigo-500/20 px-3 py-2 font-mono text-[11px] font-semibold uppercase text-white hover:bg-indigo-500/35"
          >
            <Plus className="h-3.5 w-3.5" />
            <span>Open Discord Profile ({displayTarget})</span>
            <ExternalLink className="h-3 w-3" />
          </a>
        ) : null}

        {/* Distinct Action 2: Chat icon */}
        {webProfileUrl ? (
          <a
            href={appDmUrl || webProfileUrl}
            target="_blank"
            rel="noopener noreferrer"
            aria-label={`Open Discord direct chat destination for ${displayTarget}`}
            className="inline-flex items-center gap-1.5 border border-indigo-400/40 bg-black/40 px-3 py-2 font-mono text-[11px] font-semibold uppercase text-indigo-200 hover:border-indigo-300 hover:text-white"
          >
            <MessageCircle className="h-3.5 w-3.5" />
            <span>Open Discord Chat ({displayTarget})</span>
            <ExternalLink className="h-3 w-3" />
          </a>
        ) : null}

        {/* Copy verified Discord Username */}
        {trimmedUsername && (
          <button
            type="button"
            onClick={(e) => copyText("username", trimmedUsername, e)}
            className="inline-flex items-center gap-1.5 border border-white/15 bg-black/40 px-3 py-2 font-mono text-[11px] text-white hover:border-indigo-400"
          >
            {copiedField === "username" ? (
              <Check className="h-3.5 w-3.5 text-emerald-400" />
            ) : (
              <Copy className="h-3.5 w-3.5 text-indigo-300" />
            )}
            <span>{copiedField === "username" ? `Copied @${trimmedUsername}` : `@${trimmedUsername}`}</span>
          </button>
        )}

        {/* Copy verified Discord User ID */}
        {hasValidSnowflake && (
          <button
            type="button"
            onClick={(e) => copyText("uid", trimmedId, e)}
            className="inline-flex items-center gap-1.5 border border-white/10 bg-black/40 px-2.5 py-2 font-mono text-[10px] text-asrt-muted hover:text-white"
          >
            {copiedField === "uid" ? (
              <Check className="h-3 w-3 text-emerald-400" />
            ) : (
              <Copy className="h-3 w-3" />
            )}
            <span>{copiedField === "uid" ? "Copied ID" : `ID: ${trimmedId}`}</span>
          </button>
        )}
      </div>

      {/* Always-visible honest fallback when direct Discord User ID destination is unavailable */}
      {!webProfileUrl && (
        <div
          role="status"
          className="mt-3 flex items-start gap-2 border border-amber-400/30 bg-amber-500/10 p-3 text-xs leading-relaxed text-amber-100"
        >
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-amber-300" />
          <p>
            <strong>Direct Discord profile &amp; DM links are unavailable for this account</strong>{" "}
            because no verified numeric Discord User ID is linked yet.
            {trimmedUsername
              ? ` Copy @${trimmedUsername} above to add them manually in Discord, or use ASRT's built-in Friends & Private Messages.`
              : " Use ASRT's built-in Friends & Private Messages to connect safely."}
          </p>
        </div>
      )}

      {showFallbackInfo && (
        <p className="mt-3 border-t border-indigo-400/20 pt-2.5 text-xs leading-relaxed text-asrt-muted">
          ASRT never sends automated Discord friend requests or DMs on your behalf. Clicking{" "}
          <strong>Open Discord Profile</strong> or <strong>Open Discord Chat</strong> opens{" "}
          {displayTarget}&apos;s verified Discord destination in Discord so you can send a request
          or message yourself. If Discord restricts DMs due to privacy settings, copy their verified
          username above or use ASRT&apos;s built-in Friends &amp; Private Messages.
        </p>
      )}
    </div>
  );
}
