"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import React, { useEffect, useState } from "react";
import {
  AlertTriangle,
  ArrowRight,
  BadgeCheck,
  CheckCircle2,
  Clock,
  ExternalLink,
  FlaskConical,
  Gamepad2,
  Info,
  Lock,
  LogOut,
  Search,
  ShieldCheck,
  User,
} from "lucide-react";

import { DiscordConnectActions } from "@/components/drivers/DiscordConnectActions";
import { usePlatformSession } from "@/components/layout/OwnerPreviewContext";
import { Notice, Skeleton, StatePanel } from "@/components/ui/Feedback";
import { useActionGate } from "@/lib/use-action-gate";
import { DiscordLogo, SteamLogo } from "@/components/ui/BrandLogos";
import {
  driverApi,
  getSteamLoginStartUrl,
  resolveApiMediaUrl,
  type AuthCapabilities,
  type AuthSessionResponse,
  type SimulatorDirectoriesPayload,
} from "@/lib/driver-api";
import type { DriverCard, DriverSimulator } from "@/types/platform";

function formatHours(minutes?: number | null): string | null {
  if (minutes === null || minutes === undefined) return null;
  const hrs = minutes / 60;
  return hrs >= 10 ? `${Math.round(hrs)}h` : `${hrs.toFixed(1)}h`;
}

function formatVerificationLabel(sim: DriverSimulator): string {
  if (sim.verification_status === "provider_verified" || sim.verification_status === "verified") {
    return "Provider Verified";
  }
  if (sim.verification_status === "admin_verified") {
    return "Admin Verified";
  }
  return "Self-Declared";
}

export function DriversHubClient() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const authStatus = searchParams.get("auth_status");
  const authReason = searchParams.get("reason");
  const initialSim = searchParams.get("sim") || "all";

  const { effectiveAccessState, isSimulatingPreview, refreshSession } = usePlatformSession();
  const [session, setSession] = useState<AuthSessionResponse | null>(null);
  const [sessionPending, setSessionPending] = useState(true);
  const [sessionError, setSessionError] = useState(false);
  const [sessionAttempt, setSessionAttempt] = useState(0);
  const [caps, setCaps] = useState<AuthCapabilities | null>(null);
  const [directories, setDirectories] = useState<SimulatorDirectoriesPayload | null>(null);
  const [drivers, setDrivers] = useState<DriverCard[]>([]);
  const [loadingDrivers, setLoadingDrivers] = useState(true);
  const [searchQuery, setSearchQuery] = useState("");
  const [simFilter, setSimFilter] = useState(initialSim);
  const [simShepherdsOnly, setSimShepherdsOnly] = useState(false);
  const [page, setPage] = useState(0);
  const [hasNext, setHasNext] = useState(false);
  const [directoryError, setDirectoryError] = useState(false);
  const [directoryAttempt, setDirectoryAttempt] = useState(0);
  const [accountFeedback, setAccountFeedback] = useState<string | null>(null);
  const { run, isPending } = useActionGate();
  const verifyBusy = isPending("verify");
  const logoutBusy = isPending("logout");
  const [verifyFeedback, setVerifyFeedback] = useState<string | null>(null);

  // Local QA simulated login state (clearly labelled — never real Steam)
  const [showLocalQa, setShowLocalQa] = useState(false);
  const [qaName, setQaName] = useState("Local QA Racer");
  const [qaSuffix, setQaSuffix] = useState("990001");
  const qaBusy = isPending("local-sign-in");
  const [qaError, setQaError] = useState<string | null>(null);

  const realAccessState = session?.access_state || (session?.authenticated ? "steam_only" : "guest");
  const accessState = isSimulatingPreview ? effectiveAccessState : realAccessState;
  const canViewDirectory = (realAccessState === "verified_member" || !!session?.can_preview_directory)
    && (!isSimulatingPreview || accessState === "verified_member");
  const discordInviteUrl = session?.discord_invite_url?.trim() || "";
  const hasDiscordInvite = /^https:\/\/(discord\.gg|discord\.com\/invite|discordapp\.com\/invite)\//i.test(
    discordInviteUrl
  );

  useEffect(() => {
    const paramSim = searchParams.get("sim") || "all";
    setSimFilter(paramSim);
  }, [searchParams]);

  useEffect(() => {
    let active = true;
    let generation = 0;
    let expiryTimer: number | undefined;
    setSessionPending(true);
    setSessionError(false);
    const clearDirectory = () => {
      generation++;
      window.clearTimeout(expiryTimer);
      setSession(null);
      setDirectories(null);
      setDrivers([]);
    };
    const refresh = async () => {
      if (document.visibilityState !== "visible") return;
      const request = ++generation;
      try {
        const current = await driverApi.getSession();
        if (!active || request !== generation) return;
        window.clearTimeout(expiryTimer);
        if (current.access_state === "verified_member" && current.membership_expires_at) {
          const delay = Date.parse(current.membership_expires_at) - Date.now();
          if (!(delay > 0)) {
            clearDirectory();
            setSessionPending(false);
            return;
          }
          expiryTimer = window.setTimeout(() => {
            clearDirectory();
            void refresh();
          }, delay);
        }
        setSession(current);
        if (current.access_state === "verified_member" || current.can_preview_directory) {
          const counts = await driverApi.getSimulatorDirectories();
          if (active && request === generation) setDirectories(counts);
        } else {
          setDirectories(null);
        }
        if (active && request === generation) setSessionError(false);
      } catch {
        if (!active || request !== generation) return;
        setDirectories(null);
        setSession({ authenticated: false, access_state: "guest", user: null, driver: null });
        setSessionError(true);
      } finally {
        if (active && request === generation) setSessionPending(false);
      }
    };
    void refresh();
    driverApi.getCapabilities().then(setCaps).catch(() => null);
    const interval = window.setInterval(refresh, 30_000);
    document.addEventListener("visibilitychange", refresh);
    window.addEventListener("pagehide", clearDirectory);
    window.addEventListener("pageshow", refresh);
    return () => {
      active = false;
      window.clearTimeout(expiryTimer);
      window.clearInterval(interval);
      window.removeEventListener("pagehide", clearDirectory);
      document.removeEventListener("visibilitychange", refresh);
      window.removeEventListener("pageshow", refresh);
    };
  }, [sessionAttempt]);

  useEffect(() => {
    setPage(0);
  }, [searchQuery, simFilter, simShepherdsOnly]);

  useEffect(() => {
    if (!canViewDirectory) {
      setDrivers([]);
      setLoadingDrivers(false);
      return;
    }
    let active = true;
    const load = async () => {
      if (document.visibilityState !== "visible") return;
      try {
        const rows = await driverApi.listPublicDrivers(searchQuery.trim() || undefined, simFilter, simShepherdsOnly, page * 24);
        if (!active) return;
        setDrivers(rows.slice(0, 24));
        setHasNext(rows.length > 24);
        setDirectoryError(false);
      } catch {
        if (!active) return;
        setDrivers([]);
        setHasNext(false);
        setDirectoryError(true);
      } finally {
        if (active) setLoadingDrivers(false);
      }
    };
    setLoadingDrivers(true);
    const debounce = window.setTimeout(load, 200);
    const interval = window.setInterval(load, 30_000);
    document.addEventListener("visibilitychange", load);
    window.addEventListener("pageshow", load);
    return () => {
      active = false;
      window.clearTimeout(debounce);
      window.clearInterval(interval);
      document.removeEventListener("visibilitychange", load);
      window.removeEventListener("pageshow", load);
    };
  }, [searchQuery, simFilter, simShepherdsOnly, page, canViewDirectory, realAccessState, session?.user?.id, directoryAttempt]);

  function handleLogout() {
    void run("logout", async () => {
      setAccountFeedback(null);
      try {
        await driverApi.logout();
        setSession({ authenticated: false, user: null, driver: null });
        await refreshSession();
        router.refresh();
      } catch (err) {
        setAccountFeedback(err instanceof Error ? err.message : "Could not sign out. Try again.");
      }
    });
  }

  function handleCheckDiscordMembership() {
    void run("verify", async () => {
      setVerifyFeedback(null);
      try {
        const res = await driverApi.verifyOwnDiscordMembership();
        setVerifyFeedback(res.message);
        if (res.is_server_member) {
          const updated = await driverApi.getSession();
          setSession(updated);
          await refreshSession();
          if (updated.access_state === "verified_member") {
            driverApi.getSimulatorDirectories().then(setDirectories).catch(() => null);
          }
        }
      } catch (err) {
        setVerifyFeedback(err instanceof Error ? err.message : "Could not verify Discord server membership.");
      }
    });
  }

  function handleSimulatedLocalQaLogin(e: React.FormEvent) {
    e.preventDefault();
    void run("local-sign-in", async () => {
      setQaError(null);
      try {
        const cleanSuffix = qaSuffix.replace(/\D/g, "").padStart(6, "0").slice(0, 6);
        const res = await driverApi.createSimulatedLocalSession(qaName.trim() || "Local QA Racer", cleanSuffix);
        await refreshSession();
        if (res.onboarding_status !== "completed") {
          router.push("/drivers/onboarding?welcome=1");
        } else {
          router.push("/drivers/portal");
        }
      } catch (err) {
        setQaError(err instanceof Error ? err.message : "Local QA session unavailable.");
      }
    });
  }

  const activeDirMeta = directories?.directories.find((d) => d.key === simFilter) || null;

  return (
    <div className="min-h-[70vh] bg-asrt-bg">
      {/* Steam Sign-In & Driver Portal Entry Hero with Pit-Wall Photography */}
      <section
        id="steam-login"
        className="relative overflow-hidden border-b border-white/[0.08] bg-asrt-bg py-16 lg:py-20"
      >
        <div aria-hidden="true" className="pointer-events-none absolute inset-0">
          <img
            src="/images/asrt-network-esports.jpg"
            alt=""
            className="h-full w-full object-cover object-[50%_75%] opacity-42"
          />
          <div className="absolute inset-0 bg-asrt-bg/65" />
        </div>
        <div className="relative z-10 mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          {accountFeedback && <Notice tone="error" className="mb-4">{accountFeedback}</Notice>}
          {authStatus === "cancelled" && (
            <div
              role="status"
              className="mb-8 flex items-start gap-3 border border-amber-500/40 bg-amber-500/10 px-5 py-4 text-sm text-amber-200"
            >
              <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-amber-400" />
              <div>
                <p className="font-semibold text-white">Steam Sign-In Cancelled</p>
                <p className="mt-1 text-xs text-amber-200/90">
                  You cancelled authentication on Steam. No ASRT account was created or modified.
                </p>
              </div>
            </div>
          )}

          {authStatus === "error" && (
            <div
              role="alert"
              className="mb-8 flex items-start gap-3 border border-red-500/40 bg-red-500/10 px-5 py-4 text-sm text-red-200"
            >
              <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-red-400" />
              <div>
                <p className="font-semibold text-white">
                  Steam Authentication Could Not Be Completed
                </p>
                <p className="mt-1 text-xs text-red-200/90">
                  Reason:{" "}
                  <code className="">{authReason || "verification_failed"}</code>. Please
                  retry signing in with Steam.
                </p>
              </div>
            </div>
          )}

          <div className="grid items-start gap-10 lg:grid-cols-12">
            <div className="lg:col-span-7">
              <p className="asrt-eyebrow">ASRT Drivers &amp; Sim Racing Titles</p>
              <h1 className="asrt-display-section mt-4 text-5xl sm:text-6xl">
                ASRT Drivers Network
              </h1>
              <p className="asrt-lead mt-5">
                One central ASRT driver profile reflected across ACC, Le Mans Ultimate, iRacing,
                and Assetto Corsa (including No Hesi). Connect with verified community members
                through ASRT Friends &amp; Private Messaging.
              </p>

              <div className="mt-8 grid gap-4 sm:grid-cols-2">
                <div className="asrt-panel p-5">
                  <div className="flex items-center gap-2 text-xs text-emerald-400">
                    <BadgeCheck className="h-4 w-4" />
                    <span>Authorised Simulator Reflection</span>
                  </div>
                  <p className="mt-2 text-xs leading-relaxed text-white/65">
                    Uses official Steam OpenID 2.0 &amp; Steam Web API where your Steam Game
                    Details are public. Never scrapes private pages or invents hours.
                  </p>
                </div>
                <div className="asrt-panel p-5">
                  <div className="flex items-center gap-2 text-xs text-asrt-goldLight">
                    <ShieldCheck className="h-4 w-4 text-asrt-gold" />
                    <span>Independent Per-Title Records</span>
                  </div>
                  <p className="mt-2 text-xs leading-relaxed text-white/65">
                    Each simulator maintains independent verified hours &amp; provenance. No Hesi
                    is organised as a community activity under Assetto Corsa (AC).
                  </p>
                </div>
              </div>
            </div>

            {/* Sign In / Active Session Card */}
            <div className="lg:col-span-5">
              <div className="asrt-panel p-7">
                {sessionPending ? (
                  <Skeleton label="Checking driver account" rows={2} />
                ) : sessionError ? (
                  <StatePanel title="Could not check your account" tone="error"
                    action={<button type="button" className="asrt-button asrt-button--secondary"
                      onClick={() => setSessionAttempt((attempt) => attempt + 1)}>Try again</button>}>
                    Check your connection, then retry to load your account and directory access.
                  </StatePanel>
                ) : session?.authenticated && session.driver ? (
                  <div>
                    <div className="flex items-center justify-between border-b border-white/[0.08] pb-4">
                      <span className="inline-flex items-center gap-2 text-xs text-emerald-400">
                        <CheckCircle2 className="h-4 w-4" />
                        <span>Signed In</span>
                      </span>
                      {session.driver.steam_import_source === "simulated_local_test" && (
                        <span className="border border-amber-500/40 bg-amber-500/15 px-2 py-0.5 text-xs text-amber-300">
                          Simulated Local Test
                        </span>
                      )}
                    </div>

                    <h2 className="asrt-display-section mt-4 text-3xl">
                      {session.driver.racing_name}
                    </h2>
                    <p className="mt-1 text-xs text-asrt-muted">
                      Onboarding: {session.driver.onboarding_status.replace("_", " ")} · Review:{" "}
                      {session.driver.approval_status.replace("_", " ")}
                    </p>

                    <div className="mt-6 flex flex-col gap-3">
                      <Link
                        href="/drivers/portal"
                        className="asrt-button asrt-button--primary"
                      >
                        <span>Open Driver Portal</span>
                        <ArrowRight className="h-4 w-4" />
                      </Link>
                      {session.driver.slug && (
                        <Link
                          href={`/drivers/${session.driver.slug}`}
                          className="asrt-button asrt-button--secondary"
                        >
                          <span>View My Profile</span>
                        </Link>
                      )}
                      {session.driver.onboarding_status !== "completed" && (
                        <Link
                          href="/drivers/onboarding"
                          className="asrt-button asrt-button--secondary"
                        >
                          <span>Resume Onboarding Wizard</span>
                        </Link>
                      )}
                      <button
                        type="button"
                        onClick={handleLogout}
                        disabled={logoutBusy}
                        aria-busy={logoutBusy}
                        className="asrt-button asrt-button--secondary"
                      >
                        <LogOut className="h-3.5 w-3.5" />
                        <span>{logoutBusy ? "Signing out…" : "Sign out on all devices"}</span>
                      </button>
                    </div>
                  </div>
                ) : (
                  <div>
                    <p className="text-xs text-asrt-muted">
                      Driver Account Access
                    </p>
                    <h2 className="asrt-display-section mt-2 text-3xl">
                      Sign In With Steam
                    </h2>
                    <p className="mt-2 text-sm leading-relaxed text-asrt-muted">
                      First-time login creates your central ASRT Driver Profile and launches
                      onboarding. Returning drivers go directly to their portal.
                    </p>

                    <a
                      href={getSteamLoginStartUrl()}
                      className="asrt-button asrt-button--primary mt-6 w-full"
                    >
                      <SteamLogo className="h-5 w-5 shrink-0 text-white" />
                      <span>Sign in with Steam (Official OpenID)</span>
                      <ArrowRight className="h-4 w-4" />
                    </a>

                    {caps && (
                      <div className="mt-5 space-y-1.5 border-t border-white/[0.08] pt-4 text-xs text-asrt-muted">
                        <p className="text-xs text-white">
                          Provider Status
                        </p>
                        <p>
                          Steam OpenID 2.0:{" "}
                          <strong>{caps.steam_openid_configured ? "Configured" : "Unavailable"}</strong>
                        </p>
                        <p>
                          Steam Library Sync:{" "}
                          <strong
                            className={
                              caps.steam_web_api_configured ? "text-emerald-400" : "text-amber-300"
                            }
                          >
                            {caps.steam_web_api_configured
                              ? "Configured · Public game details required"
                              : "Currently unavailable"}
                          </strong>
                        </p>
                      </div>
                    )}

                    {/* Clearly Labelled Local Development Testing Option (ONLY when explicitly enabled on loopback) */}
                    {caps?.local_dev_auth_helpers_enabled && (
                      <div className="mt-5 border-t border-white/[0.08] pt-4">
                        <button
                          type="button"
                          onClick={() => setShowLocalQa((v) => !v)}
                          aria-expanded={showLocalQa}
                          className="inline-flex items-center gap-2 text-xs text-asrt-muted hover:text-white"
                        >
                          <FlaskConical className="h-3.5 w-3.5 text-amber-400" />
                          <span>
                            {showLocalQa ? "Hide" : "Local Dev Testing:"} Simulated Test Driver
                            Session
                          </span>
                        </button>

                        {showLocalQa && (
                          <form
                            onSubmit={handleSimulatedLocalQaLogin}
                            className="mt-3 space-y-3 border border-amber-500/30 bg-amber-500/5 p-4"
                          >
                            <p className="text-xs text-amber-300">
                              SIMULATED LOCAL TEST ACCOUNT — NOT REAL STEAM AUTH (Disabled in
                              Production)
                            </p>
                            <div className="grid gap-2 sm:grid-cols-3">
                              <input
                                type="text"
                                value={qaName}
                                onChange={(e) => setQaName(e.target.value)}
                                aria-label="Racing name"
                                placeholder="Racing name"
                                className="asrt-input sm:col-span-2"
                              />
                              <input
                                type="text"
                                value={qaSuffix}
                                onChange={(e) => setQaSuffix(e.target.value)}
                                aria-label="6-digit test ID"
                                inputMode="numeric"
                                placeholder="6-digit ID"
                                maxLength={6}
                                className="asrt-input"
                              />
                            </div>
                            <button
                              type="submit"
                              disabled={qaBusy}
                              aria-busy={qaBusy}
                              className="asrt-button asrt-button--secondary w-full"
                            >
                              {qaBusy
                                ? "Starting Local Test Session..."
                                : "Start Simulated Local QA Session"}
                            </button>
                            {qaError && <Notice tone="error">{qaError}</Notice>}
                          </form>
                        )}
                      </div>
                    )}
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Three-State Access Gate: Simulator Directories & Member Driver Discovery */}
      {sessionPending || sessionError ? null : !canViewDirectory ? (
        <section id="membership-access" className="scroll-mt-24 py-16 lg:py-20">
          <div className="mx-auto max-w-4xl px-4 sm:px-6 lg:px-8">
            <div className="asrt-panel p-5 sm:p-8 lg:p-10">
              <div className="asrt-meta inline-flex items-center gap-2">
                <Lock className="h-3.5 w-3.5" />
                <span>
                  {accessState === "steam_only"
                    ? "Steam connected"
                    : "Verified ASRT members only"}
                </span>
              </div>

              <h2 className="asrt-display-section mt-4 text-4xl">
                {accessState === "steam_only"
                  ? "Verify Your ASRT Discord Server Membership"
                  : "Member-Only Simulator Directories"}
              </h2>

              <p className="mt-3 text-sm leading-relaxed text-asrt-muted sm:text-base">
                {accessState === "steam_only"
                  ? "Your Steam account is signed in and your Driver Portal is ready, but access to the ACC, Le Mans Ultimate, iRacing, Assetto Corsa, and No Hesi driver directories requires verified membership in the official ASRT Discord server. Steam login or Discord OAuth account linking alone does not grant directory access."
                  : "Sign in with Steam and verify membership in ASRT Discord to browse the four simulator directories, including No Hesi under Assetto Corsa."}
              </p>

              {accessState === "steam_only" && session?.driver && (
                <div className="mt-5 grid gap-3 border border-white/10 bg-asrt-bg p-4 text-xs sm:grid-cols-3">
                  <div>
                    <p className="text-xs text-asrt-muted">Steam Sign-In</p>
                    <p className="mt-1 font-semibold text-white">{session.driver.steam_verified ? "Verified" : "Unverified"}</p>
                  </div>
                  <div>
                    <p className="text-xs text-asrt-muted">
                      Discord OAuth Link
                    </p>
                    <p className="mt-1 font-semibold text-white">
                      {session.driver.discord_linked ? "Linked (Insufficient Alone)" : "Not Linked"}
                    </p>
                  </div>
                  <div>
                    <p className="text-xs text-asrt-muted">
                      ASRT Discord Server Member
                    </p>
                    <p className="mt-1 font-semibold text-amber-300">
                      {session.discord_verification_stale
                        ? "Verification Expired — Re-Verify Required"
                        : "Not Verified Yet"}
                    </p>
                  </div>
                </div>
              )}

              <div className="mt-7 flex flex-wrap items-center gap-3">
                {accessState === "guest" && (
                  <a
                    href={getSteamLoginStartUrl()}
                    className="asrt-button asrt-button--primary"
                  >
                    <SteamLogo className="h-4 w-4" />
                    <span>Sign in with Steam</span>
                    <ArrowRight className="h-4 w-4" />
                  </a>
                )}

                {hasDiscordInvite ? (
                  <a
                    href={discordInviteUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="asrt-button asrt-button--secondary"
                  >
                    <DiscordLogo className="h-4 w-4" />
                    <span>Join ASRT Discord</span>
                    <ExternalLink className="h-3.5 w-3.5" />
                  </a>
                ) : (
                  <span className="border border-amber-400/35 bg-amber-500/10 px-4 py-3 text-xs text-amber-200">
                    ASRT Discord invite URL not configured yet in Owner Admin
                  </span>
                )}

                {accessState === "steam_only" && !session?.driver?.discord_linked && (
                  <Link href="/drivers/portal?tab=accounts" className="asrt-button asrt-button--primary">
                    Connect Discord
                  </Link>
                )}
                {accessState === "steam_only" && !isSimulatingPreview && session?.driver?.discord_linked && (
                  <button
                    type="button"
                    disabled={verifyBusy}
                    aria-busy={verifyBusy}
                    onClick={handleCheckDiscordMembership}
                    className="asrt-button asrt-button--primary"
                  >
                    {verifyBusy ? "Checking Discord Server..." : "Verify My Discord Membership"}
                  </button>
                )}

                {accessState === "steam_only" && (
                  <Link
                    href="/drivers/portal"
                    className="asrt-button asrt-button--secondary"
                  >
                    Open My Driver Portal
                  </Link>
                )}
              </div>
              {verifyFeedback && (
                <p
                  role="status"
                  className="mt-4 border border-white/10 bg-asrt-bg px-4 py-3 text-xs text-amber-200"
                >
                  {verifyFeedback}
                </p>
              )}
            </div>
          </div>
        </section>
      ) : (
        <>
          {/* Simulator Directories Grid (STATE C Verified Members Only) */}
          <section className="border-b border-white/[0.08] bg-asrt-surface/40 py-12">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
            <div>
              <p className="text-xs text-asrt-muted">
                Verified Simulator Directories
              </p>
              <h2 className="asrt-display-section mt-1 text-3xl">
                Browse By Simulator
              </h2>
            </div>
            <p className="max-w-lg text-xs text-asrt-muted">
              Directory counts reflect unique public ASRT drivers with provider-detected ownership
              or admin verification — self-declared entries never inflate verified directory counts.
            </p>
          </div>

          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-6">
            <button
              type="button"
              onClick={() => setSimFilter("all")}
              aria-pressed={simFilter === "all"}
              className={`asrt-panel asrt-card-hover flex flex-col justify-between p-4 text-left ${
                simFilter === "all"
                  ? "asrt-current"
                  : "border-white/10 bg-asrt-surface text-asrt-muted hover:border-white/25 hover:text-white"
              }`}
            >
              <div className="flex items-center justify-between">
                <Gamepad2 className="h-4 w-4 text-asrt-muted" />
                <span className="asrt-display-section text-2xl">
                  {directories?.total_public_drivers ?? "—"}
                </span>
              </div>
              <div className="mt-3">
                <p className="font-display text-lg font-semibold text-white">All Drivers</p>
                <p className="text-xs text-asrt-muted">
                  Published ASRT Grid
                </p>
              </div>
            </button>

            {(directories?.directories || []).map((dir) => (
              <button
                key={dir.key}
                type="button"
                onClick={() => setSimFilter(dir.key)}
                aria-pressed={simFilter === dir.key}
                className={`asrt-panel asrt-card-hover flex flex-col justify-between p-4 text-left ${
                  simFilter === dir.key
                    ? "asrt-current"
                    : "border-white/10 bg-asrt-surface text-asrt-muted hover:border-white/25 hover:text-white"
                }`}
              >
                <div className="flex items-center justify-between">
                  <span className="text-xs text-asrt-muted">
                    {dir.is_community_activity ? "AC Activity" : `App ${dir.steam_appid ?? "API"}`}
                  </span>
                  <span className="asrt-display-section text-2xl">
                    {dir.eligible_driver_count}
                  </span>
                </div>
                <div className="mt-3">
                  <p className="font-display text-lg font-semibold text-white">
                    {dir.short_name}
                  </p>
                  <p className="line-clamp-1 text-xs text-asrt-muted">
                    {dir.name}
                  </p>
                </div>
              </button>
            ))}
          </div>

          {activeDirMeta && (
            <div className="mt-4 flex items-start gap-3 border border-white/10 bg-asrt-bg px-4 py-3 text-xs text-asrt-muted">
              <Info className="mt-0.5 h-4 w-4 shrink-0 text-asrt-muted" />
              <div>
                <span className="font-semibold text-white">{activeDirMeta.name}: </span>
                {activeDirMeta.detection_note}
                {simFilter === "iracing" && directories?.iracing_provider_status && (
                  <p className="mt-1 text-amber-300">
                    {directories.iracing_provider_status.message}
                  </p>
                )}
              </div>
            </div>
          )}
        </div>
      </section>

      {/* Public Drivers Grid */}
      <section className="py-14 lg:py-16">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col gap-4 border-b border-white/[0.08] pb-6 md:flex-row md:items-center md:justify-between">
            <div>
              <h2 className="asrt-display-section text-3xl">
                {activeDirMeta ? `${activeDirMeta.name} Drivers` : "Published ASRT Drivers"}
              </h2>
              <p className="mt-1 text-xs text-asrt-muted">
                Open a profile to see shared stats or send a friend request.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-3">
              <label className="inline-flex cursor-pointer items-center gap-2 border border-white/10 bg-asrt-surface px-3 py-2 text-xs text-asrt-muted">
                  <input
                    type="checkbox"
                    checked={simShepherdsOnly}
                    onChange={(e) => setSimShepherdsOnly(e.target.checked)}
                    className="accent-asrt-accent"
                  />
                  <span>Sim Shepherds only</span>
                </label>
              <div className="relative">
                <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-asrt-muted" />
                <input
                  type="search" maxLength={80}
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search racing name..."
                  aria-label="Search drivers by racing name"
                  className="asrt-input !pl-9"
                />
              </div>
            </div>
          </div>

          {loadingDrivers ? (
            <Skeleton label="Loading driver profiles" className="mt-8" />
          ) : directoryError ? (
            <StatePanel tone="error" title="Driver search is unavailable" className="mt-8"
              action={<button type="button" className="asrt-button asrt-button--secondary"
                onClick={() => setDirectoryAttempt((attempt) => attempt + 1)}>Try again</button>}>
              Check your connection or membership status, then retry.
            </StatePanel>
          ) : drivers.length > 0 ? (
            <div className="mt-8 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {drivers.map((driver) => (
                <article
                  key={driver.id}
                  className="asrt-panel group flex min-w-0 flex-col justify-between p-6 [overflow-wrap:anywhere] transition-colors hover:border-asrt-accent/60"
                >
                  <div>
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex items-center gap-3.5">
                        {driver.approved_image_url ? (
                          <img
                            src={resolveApiMediaUrl(driver.approved_image_url)}
                            alt={driver.racing_name}
                            loading="lazy"
                            className="h-14 w-14 rounded-lg border border-white/15 object-cover"
                          />
                        ) : (
                          <div className="flex h-14 w-14 items-center justify-center rounded-lg border border-white/10 bg-asrt-bg text-asrt-muted">
                            <User className="h-6 w-6" />
                          </div>
                        )}
                        <div>
                          <span className="text-xs text-asrt-muted">
                            {driver.country_code || "ASRT DRIVER"}
                            {driver.is_sim_shepherd ? " · SIM SHEPHERDS" : ""}
                          </span>
                          <h3 className="asrt-display-section text-2xl group-hover:text-asrt-text">
                            <Link href={`/drivers/${driver.slug}`}>{driver.racing_name}</Link>
                          </h3>
                        </div>
                      </div>
                      {driver.car_number && (
                        <span className="asrt-display-section text-3xl text-asrt-muted">
                          #{driver.car_number}
                        </span>
                      )}
                    </div>

                    {driver.bio && (
                      <p className="mt-4 line-clamp-2 text-sm text-asrt-muted">{driver.bio}</p>
                    )}

                    <div className="mt-4 flex flex-wrap gap-1.5">
                      {driver.steam_verified && (
                        <span className="inline-flex items-center gap-1 border border-emerald-500/30 bg-emerald-500/10 px-2 py-0.5 text-xs text-emerald-300">
                          <BadgeCheck className="h-3 w-3" />
                          Steam Verified
                        </span>
                      )}
                      {driver.simulators.map((sim) => {
                        const hrs = formatHours(sim.lifetime_minutes);
                        const hasNoHesi =
                          sim.simulator === "ac" &&
                          (sim.activity_tags_json || []).includes("no_hesi");
                        return (
                          <span
                            key={sim.simulator}
                            className="inline-flex items-center gap-1 border border-white/10 bg-asrt-bg px-2 py-0.5 text-xs text-asrt-text"
                          >
                            <span>{sim.simulator.toUpperCase()}</span>
                            {hrs ? (
                              <span className="inline-flex items-center gap-0.5 text-emerald-300">
                                <Clock className="h-2.5 w-2.5" />
                                {hrs}
                              </span>
                            ) : sim.sync_status === "private_or_unavailable" ? (
                              <span className="text-amber-300">Private</span>
                            ) : (
                              <span className="text-asrt-muted">
                                {formatVerificationLabel(sim)}
                              </span>
                            )}
                            {hasNoHesi && (
                              <span className="ml-0.5 text-asrt-muted">+NoHesi</span>
                            )}
                          </span>
                        );
                      })}
                    </div>

                    <DiscordConnectActions
                      compact
                      discordUserId={driver.discord_user_id}
                      discordUsername={driver.discord_username}
                      discordLinked={driver.discord_linked}
                      discordServerMemberVerified={driver.discord_server_member_verified}
                    />
                  </div>

                  <Link href={`/drivers/${driver.slug}`} className="mt-5 flex items-center justify-between border-t border-white/[0.06] pt-3 text-xs text-asrt-muted group-hover:text-white">
                    <span>Open Driver Profile</span>
                    <ArrowRight className="h-3.5 w-3.5 text-asrt-muted" />
                  </Link>
                </article>
              ))}
            </div>
          ) : (
            <div className="asrt-panel mt-8 p-6 text-center sm:p-10">
              <p className="asrt-display-section text-3xl">
                No Published Driver Profiles Match Yet
              </p>
              <p className="mx-auto mt-3 max-w-xl text-sm text-asrt-muted">
                ASRT never invents drivers, game hours, or simulator memberships. Drivers appear
                here only after signing in, completing onboarding, and enabling public profile
                visibility (plus verified simulator ownership for simulator directories).
              </p>
            </div>
          )}
          {(page > 0 || hasNext) && (
            <nav aria-label="Driver directory pages" className="mt-6 flex items-center justify-center gap-4">
              <button type="button" disabled={page === 0 || loadingDrivers} onClick={() => setPage(page - 1)}
                className="asrt-button asrt-button--secondary">Previous</button>
              <span className="text-sm text-asrt-muted">Page {page + 1}</span>
              <button type="button" disabled={!hasNext || loadingDrivers} onClick={() => setPage(page + 1)}
                className="asrt-button asrt-button--secondary">Next</button>
            </nav>
          )}
        </div>
      </section>
        </>
      )}
    </div>
  );
}
