"use client";

import Link from "next/link";
import React, { useEffect, useState } from "react";
import {
  ArrowRight,
  BadgeCheck,
  Compass,
  ExternalLink,
  Flag,
  Gauge,
  Shield,
  Target,
  User,
  Users,
} from "lucide-react";

import { usePlatformSession } from "@/components/layout/OwnerPreviewContext";
import { DiscordLogo } from "@/components/ui/BrandLogos";
import { Skeleton, StatePanel } from "@/components/ui/Feedback";
import { PUBLIC_API_BASE } from "@/lib/api";
import { resolveApiMediaUrl } from "@/lib/driver-api";
import type { DriverCard, HomePagePayload } from "@/types/platform";

const SIM_FILTERS = [
  { key: "all", label: "All 4 Sim Titles" },
  { key: "acc", label: "Assetto Corsa Competizione" },
  { key: "lmu", label: "Le Mans Ultimate" },
  { key: "iracing", label: "iRacing" },
  { key: "ac", label: "Assetto Corsa" },
];

export function SimShepherdsClient({home}: {home:HomePagePayload}) {
  const copy = home.page.sections.find(s => s.section_key === "sim_shepherds")?.content_json || {};
  const events = home.upcoming_events.filter(e => e.eligibility === "sim_shepherd");
  const articles = home.latest_news.filter(a => a.category.toLowerCase().includes("sim shepherd"));
  const { realSession } = usePlatformSession();
  const [drivers, setDrivers] = useState<DriverCard[]>([]);
  const [sim, setSim] = useState("all");
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState(false);
  const [attempt, setAttempt] = useState(0);

  const discordInviteUrl = home.brand.discord_invite_url?.trim() || realSession?.discord_invite_url?.trim() || "";
  const hasDiscordInvite = /^https:\/\/(discord\.gg|discord\.com\/invite|discordapp\.com\/invite)\//i.test(
    discordInviteUrl
  );

  useEffect(() => {
    let active = true;
    setLoading(true);
    setLoadError(false);
    const qs = sim !== "all" ? `?simulator=${encodeURIComponent(sim)}` : "";
    fetch(`${PUBLIC_API_BASE}/public/sim-shepherds${qs}`, { cache: "no-store" })
      .then((r) => {
        if (!r.ok) throw new Error("Roster request failed.");
        return r.json();
      })
      .then((list) => {
        if (!Array.isArray(list)) throw new Error("Roster response was invalid.");
        if (active) setDrivers(list);
      })
      .catch(() => {
        if (active) setLoadError(true);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [sim, attempt]);

  return (
    <div className="min-h-[70vh] bg-asrt-bg">
      {/* Authoritative Motorsport Division Hero with Endurance Garage Photography */}
      <section className="relative overflow-hidden border-b border-white/10 py-12 sm:py-16">
        <div aria-hidden="true" className="pointer-events-none absolute inset-0">
          <img
            src={resolveApiMediaUrl(String(copy.team_visual_url || "/images/asrt-sim-shepherds.jpg"))}
            alt=""
            className="h-full w-full object-cover object-center opacity-45"
          />
          <div className="absolute inset-0 bg-asrt-bg/60" />
        </div>
        <div className="relative z-10 mx-auto max-w-7xl px-5 sm:px-8">
          <div className="mb-4 inline-flex items-center gap-3 text-xs font-semibold text-asrt-goldLight">
            <span className="h-[1px] w-7 bg-asrt-gold" />
            <span>ASRT&apos;s Official Competitive Division</span>
          </div>

          <div className="flex flex-col gap-8 lg:flex-row lg:items-end lg:justify-between">
            <div>
              <h1 className="asrt-display-section text-5xl sm:text-7xl">
                Sim Shepherds
              </h1>
              <p className="mt-4 max-w-3xl text-base leading-relaxed text-asrt-muted sm:text-lg">
                {String(copy.description || "Sim Shepherds is ASRT’s competitive division for endurance and multi-simulator racing.")}
              </p>
            </div>

            <div className="flex flex-wrap gap-3">
              <Link
                href="/drivers/portal"
                className="asrt-button asrt-button--primary"
              >
                <span>Apply via Driver Portal</span>
                <ArrowRight className="h-4 w-4" />
              </Link>
              {hasDiscordInvite && (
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
              )}
            </div>
          </div>

          {/* Competitive Identity, Activities & Network Relationship */}
          <div className="mt-12 grid gap-5 md:grid-cols-3">
            <div className="asrt-panel asrt-card-hover p-6">
              <div className="flex items-center gap-2 text-xs text-asrt-goldLight">
                <Target className="h-4 w-4 text-asrt-gold" />
                <span>Purpose &amp; Identity</span>
              </div>
              <h2 className="asrt-display-section mt-2 text-2xl">
                Disciplined Motorsport Standards
              </h2>
              <p className="mt-2 text-sm leading-relaxed text-asrt-muted">
                Sim Shepherds represents ASRT on track across endurance classics and seasonal
                championships, prioritising consistent stint pace, racecraft etiquette, and
                transparent team coordination over hype.
              </p>
            </div>

            <div className="asrt-panel p-6">
              <div className="flex items-center gap-2 text-xs text-asrt-muted">
                <Gauge className="h-4 w-4" />
                <span>Activities &amp; Four Simulators</span>
              </div>
              <h2 className="asrt-display-section mt-2 text-2xl">
                Multi-Simulator Operations
              </h2>
              <p className="mt-2 text-sm leading-relaxed text-asrt-muted">
                {String(copy.activities || "Team briefings, telemetry review and endurance entries across ACC, Le Mans Ultimate, iRacing and Assetto Corsa.")}
                {!!copy.divisions && <span className="mt-2 block text-white">{String(copy.divisions)}</span>}
              </p>
            </div>

            <div className="asrt-panel p-6">
              <div className="flex items-center gap-2 text-xs text-asrt-muted">
                <Compass className="h-4 w-4" />
                <span>Pathway In ASRT Driver Network</span>
              </div>
              <h2 className="asrt-display-section mt-2 text-2xl">
                Connected To Verified Drivers
              </h2>
              <p className="mt-2 text-sm leading-relaxed text-asrt-muted">
                {String(copy.eligibility || "Join with Steam, verify ASRT Discord membership and apply in the Driver Portal. Team seats require review.")}
              </p>
            </div>
          </div>
        </div>
      </section>

      {(events.length > 0 || articles.length > 0) && <section className="mx-auto max-w-7xl space-y-3 px-5 pt-10">
        <h2 className="asrt-display-section text-3xl">Division updates</h2>
        {events.map(event => <Link key={event.id} className="block text-asrt-goldLight hover:underline" href={"/racing/" + event.slug}>{event.title} · Race briefing</Link>)}
        {articles.map(article => <Link key={article.id} className="block text-asrt-goldLight hover:underline" href={"/news/" + article.slug}>{article.title}</Link>)}
      </section>}

      {/* Live Approved Team Roster Across All 4 Official Simulators */}
      <section className="py-14 lg:py-16">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="flex flex-wrap items-center justify-between gap-4 border-b border-white/[0.08] pb-6">
            <div>
              <p className="text-xs text-asrt-goldLight">
                Verified Competitive Lineup
              </p>
              <h2 className="asrt-display-section mt-1 text-3xl">
                Approved team roster{!loading && !loadError && " (" + drivers.length + ")"}
              </h2>
            </div>
            <div className="flex flex-wrap gap-1.5">
              {SIM_FILTERS.map((f) => (
                <button
                  key={f.key}
                  type="button"
                  onClick={() => setSim(f.key)}
                  aria-pressed={sim === f.key}
                  className={"asrt-button asrt-button--secondary" + (sim === f.key ? " asrt-current" : "")}
                >
                  {f.label}
                </button>
              ))}
            </div>
          </div>

          {loading ? (
            <Skeleton label="Loading Sim Shepherds roster" className="mt-8" />
          ) : loadError ? (
            <StatePanel title="The roster could not load" tone="error" className="mt-8"
              action={<button type="button" className="asrt-button asrt-button--secondary"
                onClick={() => setAttempt((value) => value + 1)}>Try again</button>}>
              Reload the roster to see the approved drivers for this simulator.
            </StatePanel>
          ) : drivers.length > 0 ? (
            <div className="mt-8 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {drivers.map((d) => (
                <Link
                  key={d.id}
                  href={`/drivers/${d.slug}`}
                  className="asrt-panel group flex flex-col justify-between p-6 hover:border-asrt-accent/60"
                >
                  <div>
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex items-center gap-3.5">
                        {d.approved_image_url ? (
                          <img
                            src={resolveApiMediaUrl(d.approved_image_url)}
                            alt={d.racing_name}
                            className="h-14 w-14 rounded-lg border border-white/15 object-cover"
                          />
                        ) : (
                          <div className="flex h-14 w-14 items-center justify-center rounded-lg border border-white/10 bg-asrt-bg text-asrt-muted">
                            <User className="h-6 w-6" />
                          </div>
                        )}
                        <div>
                          <span className="text-xs text-asrt-muted">
                            {d.sim_shepherd_role || "Sim Shepherds Driver"}
                          </span>
                          <h3 className="asrt-display-section text-2xl group-hover:text-asrt-text">
                            {d.racing_name}
                          </h3>
                        </div>
                      </div>
                      {d.car_number && (
                        <span className="asrt-display-section text-3xl text-asrt-muted">
                          #{d.car_number}
                        </span>
                      )}
                    </div>
                    {d.bio && <p className="mt-4 line-clamp-2 text-sm text-asrt-muted">{d.bio}</p>}
                    <div className="mt-4 flex flex-wrap gap-1.5">
                      {d.steam_verified && (
                        <span className="inline-flex items-center gap-1 border border-emerald-500/35 bg-emerald-500/10 px-2 py-0.5 text-xs text-emerald-300">
                          <BadgeCheck className="h-3 w-3" />
                          Steam Verified
                        </span>
                      )}
                      {d.simulators.map((s) => (
                        <span
                          key={s.simulator}
                          className="border border-white/10 bg-asrt-bg px-2 py-0.5 text-xs text-white"
                        >
                          {s.simulator.toUpperCase()}
                        </span>
                      ))}
                    </div>
                  </div>
                  <div className="mt-5 flex items-center justify-between border-t border-white/[0.06] pt-3 text-xs text-asrt-muted group-hover:text-white">
                    <span>View Driver Profile</span>
                    <ArrowRight className="h-3.5 w-3.5 text-asrt-muted" />
                  </div>
                </Link>
              ))}
            </div>
          ) : (
            <div className="asrt-panel mt-8 p-6 text-center sm:p-10">
              <Users className="mx-auto h-10 w-10 text-asrt-accent/70" />
              <h3 className="asrt-display-section mt-4 text-3xl">
                Sim Shepherds Roster Onboarding Open
              </h3>
              <p className="mx-auto mt-3 max-w-xl text-sm text-asrt-muted">
                ASRT never invents team drivers or racing history. Approved Sim Shepherds drivers
                appear here automatically once their team membership is approved in the Owner Admin
                Control Centre.
              </p>
              <div className="mt-6 flex flex-wrap justify-center gap-3">
                <Link
                  href="/drivers/portal"
                  className="asrt-button asrt-button--primary"
                >
                  <Shield className="h-4 w-4" />
                  <span>Submit Team Application</span>
                </Link>
                <Link
                  href="/contact?type=team"
                  className="asrt-button asrt-button--secondary"
                >
                  Team Enquiries
                </Link>
              </div>
            </div>
          )}
        </div>
      </section>
    </div>
  );
}
