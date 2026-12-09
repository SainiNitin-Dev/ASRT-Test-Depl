"use client";

import React, { useCallback, useEffect, useState } from "react";
import { CheckCircle2, Lock, RefreshCw, ShieldAlert } from "lucide-react";

import { DiscordLogo } from "@/components/ui/BrandLogos";
import { adminApi } from "@/lib/admin-api";

interface RoleMappingRow {
  id: string;
  role_key: string;
  display_name: string;
  discord_role_id: string;
  assignment_mode: "automatic" | "approval_required" | "staff_only";
  auto_assign_on_verify: boolean;
  description: string;
  is_active: boolean;
}

interface DiscordStatusData {
  application_id_configured: boolean;
  oauth_configured: boolean;
  bot_token_configured: boolean;
  guild_id_configured: boolean;
  guild_id: string;
  bot_ready_for_live_verification: boolean;
  canonical_invite_url: string;
  state: {
    status: string;
    guild_name: string;
    bot_username: string;
    bot_top_role_position: number;
    last_verified_at: string | null;
    last_sync_at: string | null;
    last_error: string;
    consecutive_failures: number;
  };
  role_mappings: RoleMappingRow[];
}

export function DiscordIntegrationPanel({
  onNotify,
}: {
  onNotify: (type: "ok" | "err", text: string) => void;
}) {
  const [data, setData] = useState<DiscordStatusData | null>(null);
  const [draftIds, setDraftIds] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    try {
      const res = await adminApi.getDiscordIntegrationStatus();
      setData(res);
      const idMap: Record<string, string> = {};
      for (const r of res.role_mappings) {
        idMap[r.id] = r.discord_role_id || "";
      }
      setDraftIds(idMap);
    } catch (err) {
      onNotify("err", err instanceof Error ? err.message : "Failed to load Discord integration.");
    }
  }, [onNotify]);

  useEffect(() => {
    load();
  }, [load]);

  if (!data) {
    return (
      <div className="border border-white/10 bg-black/40 p-4 font-mono text-xs text-asrt-muted">
        Loading Discord Bot &amp; Role Mappings...
      </div>
    );
  }

  return (
    <div className="space-y-5 border-t border-white/10 pt-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h3 className="flex items-center gap-2 font-display text-2xl font-bold uppercase text-white">
          <DiscordLogo className="h-5 w-5 text-[#5865F2]" />
          <span>Official ASRT Discord Bot, Guild &amp; Role Mappings</span>
        </h3>
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            disabled={busy}
            onClick={async () => {
              setBusy(true);
              try {
                const r = await adminApi.testDiscordConnection();
                await load();
                onNotify(
                  r.status === "healthy" ? "ok" : "err",
                  r.status === "healthy"
                    ? `Connected to Discord guild '${String(r.guild_name)}' as @${String(r.bot_username)}.`
                    : String(r.message || "Discord bot connection failed.")
                );
              } finally {
                setBusy(false);
              }
            }}
            className="inline-flex items-center gap-1.5 border border-[#5865F2]/60 bg-[#5865F2]/20 px-3 py-2 font-mono text-[11px] font-semibold uppercase text-white hover:bg-[#5865F2]/35 disabled:opacity-50"
          >
            <CheckCircle2 className="h-3.5 w-3.5" />
            <span>Test Guild Connection</span>
          </button>
          <button
            type="button"
            disabled={busy}
            onClick={async () => {
              setBusy(true);
              try {
                const r = await adminApi.resyncAllDiscordMembers();
                await load();
                onNotify("ok", `Discord membership re-sync processed ${r.processed} linked driver(s).`);
              } catch (err) {
                onNotify("err", err instanceof Error ? err.message : "Re-sync failed.");
              } finally {
                setBusy(false);
              }
            }}
            className="inline-flex items-center gap-1.5 border border-white/15 px-3 py-2 font-mono text-[11px] uppercase text-white hover:border-asrt-gold disabled:opacity-50"
          >
            <RefreshCw className="h-3.5 w-3.5" />
            <span>Re-Sync Linked Members</span>
          </button>
          <button
            type="button"
            disabled={busy}
            onClick={async () => {
              setBusy(true);
              try {
                const r = await adminApi.syncSimShepherdsFromDiscord();
                await load();
                onNotify(r.status === "synced" ? "ok" : "err", r.message);
              } catch (err) {
                onNotify("err", err instanceof Error ? err.message : "Sim Shepherds sync failed.");
              } finally {
                setBusy(false);
              }
            }}
            className="inline-flex items-center gap-1.5 border border-asrt-gold/50 bg-asrt-gold/12 px-3 py-2 font-mono text-[11px] font-semibold uppercase text-asrt-goldLight hover:bg-asrt-gold/20 disabled:opacity-50"
          >
            <RefreshCw className="h-3.5 w-3.5" />
            <span>Sync Sim Shepherds Roster</span>
          </button>
        </div>
      </div>

      {/* Truthful Credential & Health Grid */}
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <div className="border border-white/10 bg-black/40 p-3.5">
          <p className="font-mono text-[10px] uppercase text-asrt-muted">Bot Health Status</p>
          <p
            className={`mt-1 font-mono text-sm font-bold uppercase ${
              data.state.status === "healthy"
                ? "text-emerald-400"
                : data.state.status === "unconfigured"
                  ? "text-amber-300"
                  : "text-red-400"
            }`}
          >
            {data.state.status}
          </p>
          <p className="mt-1 text-[11px] text-asrt-muted">
            {data.state.guild_name || (data.guild_id ? `Guild ${data.guild_id}` : "Set DISCORD_GUILD_ID in .env")}
          </p>
        </div>

        <div className="border border-white/10 bg-black/40 p-3.5">
          <p className="font-mono text-[10px] uppercase text-asrt-muted">Bot Token &amp; OAuth</p>
          <p className="mt-1 text-xs text-white">
            Bot Token: <strong>{data.bot_token_configured ? "Set" : "Missing"}</strong>
          </p>
          <p className="mt-0.5 text-xs text-white">
            OAuth2 Keys: <strong>{data.oauth_configured ? "Set" : "Missing"}</strong>
          </p>
        </div>

        <div className="border border-white/10 bg-black/40 p-3.5">
          <p className="font-mono text-[10px] uppercase text-asrt-muted">Hierarchy &amp; Sync</p>
          <p className="mt-1 text-xs text-white">
            Bot Role Pos: <strong>{data.state.bot_top_role_position}</strong>
          </p>
          <p className="mt-0.5 text-[11px] text-asrt-muted">
            Failures: {data.state.consecutive_failures}
          </p>
        </div>

        <div className="border border-white/10 bg-black/40 p-3.5">
          <p className="font-mono text-[10px] uppercase text-asrt-muted">Last Verified</p>
          <p className="mt-1 font-mono text-[11px] text-white">
            {data.state.last_verified_at
              ? data.state.last_verified_at.replace("T", " ").slice(0, 19) + " UTC"
              : "Never verified"}
          </p>
        </div>
      </div>

      {data.state.last_error && (
        <div className="flex items-start gap-2 border border-amber-500/35 bg-amber-500/10 p-3 text-xs text-amber-200">
          <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0 text-amber-400" />
          <span>{data.state.last_error}</span>
        </div>
      )}

      {/* Centrally Managed Role Mappings Table */}
      <div className="space-y-2">
        <p className="font-mono text-[11px] uppercase tracking-wider text-asrt-muted">
          Centrally Managed Role Mappings — Automatic vs Approval-Required vs Staff-Only (Never Auto-Assigned)
        </p>
        <div className="space-y-2">
          {data.role_mappings.map((role) => {
            const isStaffOnly = role.assignment_mode === "staff_only";
            return (
              <div
                key={role.id}
                className="flex flex-wrap items-center justify-between gap-3 border border-white/10 bg-black/45 p-3.5"
              >
                <div className="min-w-[220px] flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-semibold text-white">{role.display_name}</span>
                    <span
                      className={`border px-2 py-0.5 font-mono text-[9px] uppercase ${
                        role.assignment_mode === "automatic"
                          ? "border-emerald-500/40 bg-emerald-500/15 text-emerald-300"
                          : isStaffOnly
                            ? "border-red-500/40 bg-red-500/15 text-red-300"
                            : "border-amber-400/40 bg-amber-500/15 text-amber-200"
                      }`}
                    >
                      {role.assignment_mode.replace("_", " ")}
                    </span>
                    {isStaffOnly && (
                      <span className="inline-flex items-center gap-1 font-mono text-[9px] uppercase text-red-300">
                        <Lock className="h-3 w-3" />
                        Auto-Assign Blocked
                      </span>
                    )}
                  </div>
                  <p className="mt-1 text-[11px] text-asrt-muted">{role.description}</p>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <input
                    type="text"
                    value={draftIds[role.id] ?? ""}
                    onChange={(e) =>
                      setDraftIds((prev) => ({ ...prev, [role.id]: e.target.value }))
                    }
                    placeholder="Discord Role ID (17-20 digits)"
                    aria-label={`${role.display_name} Discord Role ID`}
                    className="w-52 border border-white/15 bg-black/60 px-2.5 py-1.5 font-mono text-[11px] text-white"
                  />
                  <button
                    type="button"
                    disabled={busy}
                    onClick={async () => {
                      setBusy(true);
                      try {
                        await adminApi.updateDiscordRoleMapping(role.id, {
                          discord_role_id: (draftIds[role.id] || "").trim(),
                        });
                        await load();
                        onNotify("ok", `Saved Discord Role ID for ${role.display_name}.`);
                      } catch (err) {
                        onNotify("err", err instanceof Error ? err.message : "Invalid Role ID.");
                      } finally {
                        setBusy(false);
                      }
                    }}
                    className="bg-asrt-accent px-3 py-1.5 font-mono text-[10px] font-semibold uppercase text-white hover:bg-asrt-accentHover disabled:opacity-50"
                  >
                    Save ID
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
