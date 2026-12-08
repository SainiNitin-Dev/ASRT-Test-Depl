"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import React, { useEffect, useState } from "react";
import {
  AlertTriangle,
  ArrowRight,
  BadgeCheck,
  CheckCircle2,
  FlaskConical,
  LogOut,
  Search,
  ShieldCheck,
  User,
} from "lucide-react";

import {
  driverApi,
  getSteamLoginStartUrl,
  resolveApiMediaUrl,
  type AuthCapabilities,
  type AuthSessionResponse,
} from "@/lib/driver-api";
import type { DriverCard } from "@/types/platform";

const SIM_FILTERS = [
  { key: "all", label: "All Simulators" },
  { key: "acc", label: "ACC" },
  { key: "lmu", label: "Le Mans Ultimate" },
  { key: "iracing", label: "iRacing" },
];

export function DriversHubClient() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const authStatus = searchParams.get("auth_status");
  const authReason = searchParams.get("reason");

  const [session, setSession] = useState<AuthSessionResponse | null>(null);
  const [caps, setCaps] = useState<AuthCapabilities | null>(null);
  const [drivers, setDrivers] = useState<DriverCard[]>([]);
  const [loadingDrivers, setLoadingDrivers] = useState(true);
  const [searchQuery, setSearchQuery] = useState("");
  const [simFilter, setSimFilter] = useState("all");

  // Local QA simulated login state (clearly labelled — never real Steam)
  const [showLocalQa, setShowLocalQa] = useState(false);
  const [qaName, setQaName] = useState("Local QA Racer");
  const [qaBusy, setQaBusy] = useState(false);
  const [qaError, setQaError] = useState<string | null>(null);

  useEffect(() => {
    driverApi.getSession().then(setSession).catch(() => setSession({ authenticated: false, user: null, driver: null }));
    driverApi.getCapabilities().then(setCaps).catch(() => null);
  }, []);

  useEffect(() => {
    let active = true;
    setLoadingDrivers(true);
    driverApi
      .listPublicDrivers(searchQuery.trim() || undefined, simFilter)
      .then((list) => {
        if (active) setDrivers(list);
      })
      .catch(() => {
        if (active) setDrivers([]);
      })
      .finally(() => {
        if (active) setLoadingDrivers(false);
      });
    return () => {
      active = false;
    };
  }, [searchQuery, simFilter]);

  async function handleLogout() {
    await driverApi.logout();
    setSession({ authenticated: false, user: null, driver: null });
    router.refresh();
  }

  async function handleSimulatedLocalQaLogin(e: React.FormEvent) {
    e.preventDefault();
    setQaBusy(true);
    setQaError(null);
    try {
      const res = await driverApi.createSimulatedLocalSession(qaName.trim() || "Local QA Racer");
      if (res.onboarding_status !== "completed") {
        router.push("/drivers/onboarding?welcome=1");
      } else {
        router.push("/drivers/portal");
      }
    } catch (err) {
      setQaError(err instanceof Error ? err.message : "Local QA session unavailable.");
    } finally {
      setQaBusy(false);
    }
  }

  return (
    <div className="min-h-screen bg-asrt-bg">
      {/* Steam Sign-In & Driver Portal Entry Hero */}
      <section
        id="steam-login"
        className="relative border-b border-white/[0.08] bg-asrt-bg py-16 lg:py-20"
      >
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-telemetry-grid opacity-25"
        />
        <div className="relative z-10 mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          {/* Graceful Steam Auth Feedback Banner */}
          {authStatus === "cancelled" && (
            <div
              role="status"
              className="mb-8 flex items-start gap-3 border border-amber-500/40 bg-amber-500/10 px-5 py-4 text-sm text-amber-200"
            >
              <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-amber-400" />
              <div>
                <p className="font-semibold text-white">Steam Sign-In Cancelled</p>
                <p className="mt-1 text-xs text-amber-200/90">
                  You cancelled authentication on Steam. No ASRT account was created or modified. You can try again anytime below.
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
                <p className="font-semibold text-white">Steam Authentication Could Not Be Completed</p>
                <p className="mt-1 text-xs text-red-200/90">
                  Reason: <code className="font-mono">{authReason || "verification_failed"}</code>. Please retry signing in with Steam; if Steam services are temporarily unreachable, try again in a moment.
                </p>
              </div>
            </div>
          )}

          <div className="grid items-start gap-10 lg:grid-cols-12">
            <div className="lg:col-span-7">
              <div className="mb-4 inline-flex items-center gap-3 font-mono text-xs uppercase tracking-[0.22em] text-asrt-muted">
                <span className="text-asrt-accent">SEC 03</span>
                <span className="h-px w-6 bg-white/15" />
                <span>ASRT DRIVERS &amp; STEAM IDENTITY</span>
              </div>
              <h1 className="font-display text-5xl font-extrabold uppercase leading-[0.94] tracking-tight text-white sm:text-6xl">
                ASRT Drivers Portal
              </h1>
              <p className="mt-5 max-w-2xl text-base leading-relaxed text-asrt-muted sm:text-lg">
                Sign in with your official Steam account to create your verified ASRT Driver Profile,
                configure your simulators across ACC, Le Mans Ultimate, and iRacing, apply for Sim
                Shepherds, and register for championships.
              </p>

              <div className="mt-8 grid gap-4 sm:grid-cols-2">
                <div className="border border-white/[0.08] bg-asrt-surface p-4">
                  <div className="flex items-center gap-2 font-mono text-[11px] uppercase tracking-wider text-emerald-400">
                    <BadgeCheck className="h-4 w-4" />
                    <span>Steam-Verified Ownership</span>
                  </div>
                  <p className="mt-2 text-xs leading-relaxed text-asrt-muted">
                    Uses official Steam OpenID 2.0 server-side verification. ASRT never sees or stores your Steam password.
                  </p>
                </div>
                <div className="border border-white/[0.08] bg-asrt-surface p-4">
                  <div className="flex items-center gap-2 font-mono text-[11px] uppercase tracking-wider text-asrt-accent">
                    <ShieldCheck className="h-4 w-4" />
                    <span>Transparent Data Provenance</span>
                  </div>
                  <p className="mt-2 text-xs leading-relaxed text-asrt-muted">
                    Steam login verifies SteamID ownership only — self-declared simulators, achievements, and admin approvals are always clearly labelled.
                  </p>
                </div>
              </div>
            </div>

            {/* Sign In / Active Session Card */}
            <div className="lg:col-span-5">
              <div className="asrt-panel asrt-panel-chamfer p-7">
                {session?.authenticated && session.driver ? (
                  <div>
                    <div className="flex items-center justify-between border-b border-white/[0.08] pb-4">
                      <span className="inline-flex items-center gap-2 font-mono text-xs uppercase tracking-wider text-emerald-400">
                        <CheckCircle2 className="h-4 w-4" />
                        <span>Signed In</span>
                      </span>
                      {session.driver.steam_import_source === "simulated_local_test" && (
                        <span className="border border-amber-500/40 bg-amber-500/15 px-2 py-0.5 font-mono text-[10px] uppercase text-amber-300">
                          Simulated Local Test
                        </span>
                      )}
                    </div>

                    <h2 className="mt-4 font-display text-3xl font-bold uppercase text-white">
                      {session.driver.racing_name}
                    </h2>
                    <p className="mt-1 font-mono text-xs uppercase tracking-wider text-asrt-muted">
                      Onboarding: {session.driver.onboarding_status.replace("_", " ")} · Review:{" "}
                      {session.driver.approval_status.replace("_", " ")}
                    </p>

                    <div className="mt-6 flex flex-col gap-3">
                      <Link
                        href="/drivers/portal"
                        className="asrt-panel-chamfer inline-flex items-center justify-center gap-2 bg-asrt-accent px-5 py-3.5 font-mono text-xs font-semibold uppercase tracking-[0.16em] text-white hover:bg-asrt-accentHover"
                      >
                        <span>Open Driver Portal</span>
                        <ArrowRight className="h-4 w-4" />
                      </Link>
                      {session.driver.onboarding_status !== "completed" && (
                        <Link
                          href="/drivers/onboarding"
                          className="inline-flex items-center justify-center gap-2 border border-white/15 bg-white/[0.03] px-5 py-3 font-mono text-xs uppercase tracking-[0.14em] text-white hover:border-white/35"
                        >
                          <span>Resume Onboarding Wizard</span>
                        </Link>
                      )}
                      <button
                        type="button"
                        onClick={handleLogout}
                        className="inline-flex items-center justify-center gap-2 border border-white/10 py-2.5 font-mono text-xs uppercase tracking-wider text-asrt-muted hover:text-white"
                      >
                        <LogOut className="h-3.5 w-3.5" />
                        <span>Sign Out</span>
                      </button>
                    </div>
                  </div>
                ) : (
                  <div>
                    <p className="font-mono text-xs uppercase tracking-[0.2em] text-asrt-accent">
                      Driver Account Access
                    </p>
                    <h2 className="mt-2 font-display text-3xl font-bold uppercase text-white">
                      Sign In With Steam
                    </h2>
                    <p className="mt-2 text-sm leading-relaxed text-asrt-muted">
                      First-time login automatically creates your ASRT driver account and launches the onboarding wizard. Returning drivers go directly to their portal.
                    </p>

                    <a
                      href={getSteamLoginStartUrl()}
                      className="asrt-panel-chamfer mt-6 flex w-full items-center justify-center gap-3 bg-[#171a21] border border-asrt-accent/60 px-6 py-4 font-mono text-xs font-bold uppercase tracking-[0.16em] text-white shadow-[0_0_24px_rgba(225,6,0,0.25)] transition-all hover:bg-asrt-accent"
                    >
                      <span>Sign in with Steam (Official OpenID)</span>
                      <ArrowRight className="h-4 w-4" />
                    </a>

                    {caps && (
                      <div className="mt-5 border-t border-white/[0.08] pt-4 text-xs text-asrt-muted space-y-1.5">
                        <p className="font-mono text-[10px] uppercase tracking-wider text-white">
                          Steam Integration Status
                        </p>
                        <p>
                          OpenID 2.0 Verification:{" "}
                          <strong className="text-emerald-400">Active (Server-Side)</strong>
                        </p>
                        <p>
                          Steam Web API Profile Import:{" "}
                          <strong className={caps.steam_web_api_configured ? "text-emerald-400" : "text-amber-300"}>
                            {caps.steam_web_api_configured
                              ? "Configured (Display Name & Avatar)"
                              : "Optional Key Not Set (Verifies SteamID64; add STEAM_WEB_API_KEY in .env for auto avatar/name)"}
                          </strong>
                        </p>
                      </div>
                    )}

                    {/* Clearly Labelled Local Development Testing Option */}
                    <div className="mt-5 border-t border-white/[0.08] pt-4">
                      <button
                        type="button"
                        onClick={() => setShowLocalQa((v) => !v)}
                        className="inline-flex items-center gap-2 font-mono text-[11px] uppercase tracking-wider text-asrt-muted hover:text-white"
                      >
                        <FlaskConical className="h-3.5 w-3.5 text-amber-400" />
                        <span>
                          {showLocalQa ? "Hide" : "Local Dev Testing:"} Simulated Test Driver Session
                        </span>
                      </button>

                      {showLocalQa && (
                        <form
                          onSubmit={handleSimulatedLocalQaLogin}
                          className="mt-3 space-y-3 border border-amber-500/30 bg-amber-500/5 p-4"
                        >
                          <p className="font-mono text-[10px] uppercase tracking-wider text-amber-300">
                            SIMULATED LOCAL TEST ACCOUNT — NOT REAL STEAM AUTH (Disabled in Production)
                          </p>
                          <input
                            type="text"
                            value={qaName}
                            onChange={(e) => setQaName(e.target.value)}
                            placeholder="Test Driver Racing Name"
                            className="w-full border border-white/15 bg-black/50 px-3 py-2 text-xs text-white"
                          />
                          <button
                            type="submit"
                            disabled={qaBusy}
                            className="w-full border border-amber-400/50 bg-amber-500/20 px-3 py-2 font-mono text-[11px] font-semibold uppercase tracking-wider text-amber-200 hover:bg-amber-500/30 disabled:opacity-50"
                          >
                            {qaBusy ? "Starting Local Test Session..." : "Start Simulated Local QA Session"}
                          </button>
                          {qaError && <p className="text-xs text-red-400">{qaError}</p>}
                        </form>
                      )}
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Public Drivers Directory */}
      <section className="py-16 lg:py-20">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col gap-5 border-b border-white/[0.08] pb-8 md:flex-row md:items-end md:justify-between">
            <div>
              <p className="font-mono text-xs uppercase tracking-[0.2em] text-asrt-accent">
                Public Grid Directory
              </p>
              <h2 className="mt-2 font-display text-4xl font-bold uppercase text-white">
                Published ASRT Drivers
              </h2>
            </div>

            <div className="flex flex-wrap items-center gap-3">
              <div className="relative">
                <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-asrt-muted" />
                <input
                  type="search"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search racing name..."
                  aria-label="Search drivers by racing name"
                  className="border border-white/15 bg-asrt-surface py-2 pl-9 pr-3 text-sm text-white placeholder:text-asrt-muted"
                />
              </div>
              <div className="flex flex-wrap gap-1.5">
                {SIM_FILTERS.map((sf) => (
                  <button
                    key={sf.key}
                    type="button"
                    onClick={() => setSimFilter(sf.key)}
                    className={`border px-3 py-2 font-mono text-[11px] uppercase tracking-wider transition-colors ${
                      simFilter === sf.key
                        ? "border-asrt-accent bg-asrt-accent/20 text-white"
                        : "border-white/10 bg-asrt-surface text-asrt-muted hover:text-white"
                    }`}
                  >
                    {sf.label}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {loadingDrivers ? (
            <p className="mt-10 font-mono text-xs uppercase tracking-widest text-asrt-muted">
              Loading published driver profiles...
            </p>
          ) : drivers.length > 0 ? (
            <div className="mt-8 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {drivers.map((driver) => (
                <article
                  key={driver.id}
                  className="asrt-panel asrt-panel-chamfer flex flex-col justify-between p-6"
                >
                  <div>
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex items-center gap-3.5">
                        {driver.approved_image_url ? (
                          <img
                            src={resolveApiMediaUrl(driver.approved_image_url)}
                            alt={driver.racing_name}
                            loading="lazy"
                            className="h-14 w-14 rounded-sm border border-white/15 object-cover"
                          />
                        ) : (
                          <div className="flex h-14 w-14 items-center justify-center rounded-sm border border-white/10 bg-black/50 text-asrt-muted">
                            <User className="h-6 w-6" />
                          </div>
                        )}
                        <div>
                          <span className="font-mono text-[10px] uppercase tracking-widest text-asrt-muted">
                            {driver.country_code || "ASRT DRIVER"}
                            {driver.is_sim_shepherd ? " · SIM SHEPHERDS" : ""}
                          </span>
                          <h3 className="font-display text-2xl font-bold uppercase text-white">
                            {driver.racing_name}
                          </h3>
                        </div>
                      </div>
                      {driver.car_number && (
                        <span className="font-display text-3xl font-extrabold text-asrt-accent">
                          #{driver.car_number}
                        </span>
                      )}
                    </div>

                    {driver.bio && (
                      <p className="mt-4 line-clamp-3 text-sm text-asrt-muted">{driver.bio}</p>
                    )}

                    <div className="mt-5 flex flex-wrap gap-2">
                      {driver.steam_verified && (
                        <span className="inline-flex items-center gap-1 border border-emerald-500/30 bg-emerald-500/10 px-2.5 py-1 font-mono text-[10px] uppercase text-emerald-300">
                          <BadgeCheck className="h-3 w-3" />
                          Steam Verified
                        </span>
                      )}
                      {driver.simulators.map((sim) => (
                        <span
                          key={sim.simulator}
                          className="border border-white/10 bg-black/40 px-2.5 py-1 font-mono text-[10px] uppercase text-asrt-text"
                        >
                          {sim.simulator.toUpperCase()} ·{" "}
                          {sim.verification_status === "verified" ? "Verified" : "Self-Declared"}
                        </span>
                      ))}
                    </div>
                  </div>
                </article>
              ))}
            </div>
          ) : (
            <div className="asrt-panel mt-10 p-10 text-center">
              <p className="font-display text-3xl font-bold uppercase text-white">
                No Published Driver Profiles Match Yet
              </p>
              <p className="mx-auto mt-3 max-w-xl text-sm text-asrt-muted">
                ASRT never invents drivers or statistics. Drivers appear here only after signing in,
                completing onboarding, granting public display consent, and enabling public profile visibility.
              </p>
            </div>
          )}
        </div>
      </section>
    </div>
  );
}
