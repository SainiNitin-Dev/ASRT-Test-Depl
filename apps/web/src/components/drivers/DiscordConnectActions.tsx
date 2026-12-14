"use client";

import React, { useEffect, useId, useState } from "react";
import { BadgeCheck, Check, Copy, ExternalLink, MessageCircle, Plus } from "lucide-react";

import { Notice } from "@/components/ui/Feedback";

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
  const [copyError, setCopyError] = useState(false);
  const noteId = useId();

  useEffect(() => {
    if (!copiedField) return;
    const timer = window.setTimeout(() => setCopiedField(null), 1800);
    return () => window.clearTimeout(timer);
  }, [copiedField]);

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
    setCopyError(false);
    setCopiedField(null);
    try {
      await navigator.clipboard.writeText(text);
      setCopiedField(label);
    } catch {
      setCopyError(true);
    }
  }

  if (compact) {
    return (
      <div
        className="mt-3 flex flex-wrap items-center gap-2 border-t border-white/[0.06] pt-3"
        data-discord-target-id={hasValidSnowflake ? trimmedId : ""}
        onClick={(e) => e.stopPropagation()}
      >
        {discordServerMemberVerified && (
          <span className="inline-flex items-center gap-1 rounded bg-asrt-elevated px-2 py-1 text-xs text-asrt-muted">
            <BadgeCheck className="h-3 w-3 text-asrt-muted" />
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
              className="asrt-button asrt-button--secondary"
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
              className="asrt-button asrt-button--secondary"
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
            className="asrt-button asrt-button--secondary"
          >
            {copiedField === "handle" ? (
              <Check className="h-3 w-3 text-emerald-400" />
            ) : (
              <Copy className="h-3 w-3" />
            )}
            <span>{copiedField === "handle" ? "Handle copied" : "Copy handle: @" + trimmedUsername}</span>
          </button>
        ) : (
          <span className="asrt-meta">
            Discord destination unavailable — use ASRT Friends
          </span>
        )}
        {copyError && <Notice tone="error">Could not copy the Discord handle. Select it and copy it manually.</Notice>}
        {copiedField && <span className="sr-only" role="status">Discord handle copied</span>}
      </div>
    );
  }

  return (
    <div
      className="asrt-panel-subtle mt-5 p-4"
      data-discord-target-id={hasValidSnowflake ? trimmedId : ""}
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-2">
          <span className="asrt-meta">
            Discord Connection (Separate from ASRT Friends &amp; Chat)
          </span>
          {discordServerMemberVerified ? (
            <span className="inline-flex items-center gap-1 rounded bg-asrt-elevated px-2 py-1 text-xs text-asrt-muted">
              <BadgeCheck className="h-4 w-4 text-asrt-muted" />
              Discord Member (ASRT Server Verified)
            </span>
          ) : discordLinked ? (
            <span className="border border-white/15 bg-asrt-bg px-2 py-0.5 tabular-nums text-xs text-asrt-muted">
              Discord Linked · Server Membership Unverified
            </span>
          ) : null}
        </div>
        <button
          type="button"
          onClick={() => setShowFallbackInfo((v) => !v)}
          aria-expanded={showFallbackInfo}
          aria-controls={noteId}
          className="asrt-button asrt-button--quiet"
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
            className="asrt-button asrt-button--secondary"
          >
            <Plus className="h-4 w-4" />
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
            className="asrt-button asrt-button--secondary"
          >
            <MessageCircle className="h-4 w-4" />
            <span>Open Discord Chat ({displayTarget})</span>
            <ExternalLink className="h-3 w-3" />
          </a>
        ) : null}

        {/* Copy verified Discord Username */}
        {trimmedUsername && (
          <button
            type="button"
            onClick={(e) => copyText("username", trimmedUsername, e)}
            className="asrt-button asrt-button--secondary"
          >
            {copiedField === "username" ? (
              <Check className="h-4 w-4 text-emerald-400" />
            ) : (
              <Copy className="h-4 w-4 text-asrt-muted" />
            )}
            <span>{copiedField === "username" ? `Copied @${trimmedUsername}` : `@${trimmedUsername}`}</span>
          </button>
        )}

        {/* Copy verified Discord User ID */}
        {hasValidSnowflake && (
          <button
            type="button"
            onClick={(e) => copyText("uid", trimmedId, e)}
            className="asrt-button asrt-button--secondary"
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
      {copyError && <Notice tone="error" className="mt-3">Could not copy the Discord details. Select the text and copy it manually.</Notice>}
      {copiedField && <span className="sr-only" role="status">Discord details copied</span>}
      {!webProfileUrl && (
        <Notice tone="warning" className="mt-3">
          Direct Discord links require a verified Discord user ID. {trimmedUsername ? "Use the handle above to find this driver in Discord, or use ASRT Friends." : "Use ASRT Friends to connect."}
        </Notice>
      )}

      {showFallbackInfo && (
        <p id={noteId} className="mt-3 border-t border-white/10 pt-3 text-sm leading-relaxed text-asrt-muted">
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
