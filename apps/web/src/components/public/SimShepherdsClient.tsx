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
import { PUBLIC_API_BASE } from "@/lib/api";
import { resolveApiMediaUrl } from "@/lib/driver-api";
import type { DriverCard } from "@/types/platform";

const SIM_FILTERS = [
  { key: "all", label: "All 4 Simulators" },
  { key: "acc", label: "Assetto Corsa Competizione" },
  { key: "lmu", label: "Le Mans Ultimate" },
  { key: "iracing", label: "iRacing" },
  { key: "ac", label: "Original Assetto Corsa" },
];

export function SimShepherdsClient() {
  const { realSession } = usePlatformSession();
  const [drivers, setDrivers] = useState<DriverCard[]>([]);
  const [sim, setSim] = useState("all");
  const [loading, setLoading] = useState(true);

  const discordInviteUrl = realSession?.discord_invite_url?.trim() || "";
  const hasDiscordInvite = /^https:\/\/(discord\.gg|discord\.com\/invite|discordapp\.com\/invite)\//i.test(
    discordInviteUrl
  );

  useEffect(() => {
    let active = true;
    setLoading(true);
    const qs = sim !== "all" ? `?simulator=${encodeURIComponent(sim)}` : "";
    fetch(`${PUBLIC_API_BASE}/public/sim-shepherds${qs}`, { cache: "no-store" })
      .then((r) => (r.ok ? r.json() : []))
      .then((list) => {
        if (active) setDrivers(Array.isArray(list) ? list : []);
      })
      .catch(() => {
        if (active) setDrivers([]);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [sim]);

  return (
    <div className="min-h-screen bg-asrt-bg">
      {/* Authoritative Motorsport Division Hero with Endurance Garage Photography */}
      <section className="relative overflow-hidden border-b border-white/[0.08] py-20 lg:py-24">
        <div aria-hidden="true" className="pointer-events-none absolute inset-0">
          <img
            src="/images/asrt-sim-shepherds.jpg"
            alt=""
            className="h-full w-full object-cover object-center opacity-45"
          />
          <div className="absolute inset-0 bg-gradient-to-r from-[#07080A] via-[#07080A]/82 to-[#07080A]/55" />
          <div className="absolute inset-0 bg-gradient-to-t from-[#07080A] via-transparent to-[#07080A]/60" />
        </div>
        <div className="relative z-10 mx-auto max-w-7xl px-5 sm:px-8">
          <div className="mb-4 inline-flex items-center gap-3 text-[11px] font-semibold uppercase tracking-[0.26em] text-asrt-goldLight">
            <span className="h-[1px] w-7 bg-asrt-gold" />
            <span>ASRT&apos;s Official Competitive Division</span>
          </div>

          <div className="flex flex-col gap-8 lg:flex-row lg:items-end lg:justify-between">
            <div>
              <h1 className="font-display text-5xl font-extrabold uppercase leading-[0.94] text-white sm:text-7xl">
                Sim Shepherds
              </h1>
              <p className="mt-4 max-w-3xl text-base leading-relaxed text-asrt-muted sm:text-lg">
                Sim Shepherds is <strong className="text-white">ASRT&apos;s Official Competitive Division</strong>{" "}
                — the structured racing wing of the ASRT.co Driver Network built for endurance
                engineering, clean wheel-to-wheel stewarding standards, and international
                multi-simulator competition.
              </p>
            </div>

            <div className="flex flex-wrap gap-3">
              <Link
                href="/drivers/portal"
                className="asrt-panel-chamfer inline-flex items-center gap-2 bg-asrt-accent px-5 py-3 font-mono text-xs font-semibold uppercase tracking-wider text-white hover:bg-asrt-accentHover"
              >
                <span>Apply via Driver Portal</span>
                <ArrowRight className="h-4 w-4" />
              </Link>
              {hasDiscordInvite && (
                <a
                  href={discordInviteUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-2 border border-[#5865F2]/60 bg-[#5865F2]/20 px-4 py-3 font-mono text-xs font-semibold uppercase tracking-wider text-white hover:bg-[#5865F2]/40"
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
              <div className="flex items-center gap-2 font-mono text-[11px] uppercase tracking-[0.18em] text-asrt-goldLight">
                <Target className="h-4 w-4 text-asrt-gold" />
                <span>Purpose &amp; Identity</span>
              </div>
              <h2 className="mt-2 font-display text-2xl font-bold uppercase text-white">
                Disciplined Motorsport Standards
              </h2>
              <p className="mt-2 text-sm leading-relaxed text-asrt-muted">
                Sim Shepherds represents ASRT on track across endurance classics and seasonal
                championships, prioritising consistent stint pace, racecraft etiquette, and
                transparent team coordination over hype.
              </p>
            </div>

            <div className="asrt-panel p-6">
              <div className="flex items-center gap-2 font-mono text-[11px] uppercase tracking-[0.18em] text-asrt-accent">
                <Gauge className="h-4 w-4" />
                <span>Activities &amp; Four Simulators</span>
              </div>
              <h2 className="mt-2 font-display text-2xl font-bold uppercase text-white">
                Multi-Simulator Operations
              </h2>
              <p className="mt-2 text-sm leading-relaxed text-asrt-muted">
                Structured practice briefings, shared telemetry review, and endurance team entries
                across <strong>Assetto Corsa Competizione</strong>, <strong>Le Mans Ultimate</strong>,{" "}
                <strong>iRacing</strong>, and <strong>Original Assetto Corsa</strong> (including
                organised community sessions).
              </p>
            </div>

            <div className="asrt-panel p-6">
              <div className="flex items-center gap-2 font-mono text-[11px] uppercase tracking-[0.18em] text-asrt-accent">
                <Compass className="h-4 w-4" />
                <span>Pathway In ASRT Driver Network</span>
              </div>
              <h2 className="mt-2 font-display text-2xl font-bold uppercase text-white">
                Connected To Verified Drivers
              </h2>
              <p className="mt-2 text-sm leading-relaxed text-asrt-muted">
                Every Sim Shepherds driver begins as a verified member of the ASRT.co Driver Network
                (Steam OpenID + official ASRT Discord server). Team seats and the Discord Sim
                Shepherd role are granted strictly after Owner/Team review.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Live Approved Team Roster Across All 4 Official Simulators */}
      <section className="py-14 lg:py-16">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="flex flex-wrap items-center justify-between gap-4 border-b border-white/[0.08] pb-6">
            <div>
              <p className="font-mono text-[11px] uppercase tracking-[0.2em] text-asrt-accent">
                Verified Competitive Lineup
              </p>
              <h2 className="mt-1 font-display text-3xl font-bold uppercase text-white">
                Approved Team Roster ({drivers.length})
              </h2>
            </div>
            <div className="flex flex-wrap gap-1.5">
              {SIM_FILTERS.map((f) => (
                <button
                  key={f.key}
                  type="button"
                  onClick={() => setSim(f.key)}
                  className={`border px-3 py-1.5 font-mono text-[11px] uppercase tracking-wider ${
                    sim === f.key
                      ? "border-asrt-accent bg-asrt-accent/20 text-white"
                      : "border-white/10 bg-asrt-surface text-asrt-muted hover:text-white"
                  }`}
                >
                  {f.label}
                </button>
              ))}
            </div>
          </div>

          {loading ? (
            <p className="mt-10 font-mono text-xs uppercase tracking-widest text-asrt-muted">
              Loading Sim Shepherds roster...
            </p>
          ) : drivers.length > 0 ? (
            <div className="mt-8 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {drivers.map((d) => (
                <Link
                  key={d.id}
                  href={`/drivers/${d.slug}`}
                  className="asrt-panel asrt-panel-chamfer group flex flex-col justify-between p-6 hover:border-asrt-accent/60"
                >
                  <div>
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex items-center gap-3.5">
                        {d.approved_image_url ? (
                          <img
                            src={resolveApiMediaUrl(d.approved_image_url)}
                            alt={d.racing_name}
                            className="h-14 w-14 rounded-sm border border-white/15 object-cover"
                          />
                        ) : (
                          <div className="flex h-14 w-14 items-center justify-center rounded-sm border border-white/10 bg-black/50 text-asrt-muted">
                            <User className="h-6 w-6" />
                          </div>
                        )}
                        <div>
                          <span className="font-mono text-[10px] uppercase tracking-wider text-asrt-accent">
                            {d.sim_shepherd_role || "Sim Shepherds Driver"}
                          </span>
                          <h3 className="font-display text-2xl font-bold uppercase text-white group-hover:text-asrt-accent">
                            {d.racing_name}
                          </h3>
                        </div>
                      </div>
                      {d.car_number && (
                        <span className="font-display text-3xl font-extrabold text-asrt-accent">
                          #{d.car_number}
                        </span>
                      )}
                    </div>
                    {d.bio && <p className="mt-4 line-clamp-2 text-sm text-asrt-muted">{d.bio}</p>}
                    <div className="mt-4 flex flex-wrap gap-1.5">
                      {d.steam_verified && (
                        <span className="inline-flex items-center gap-1 border border-emerald-500/35 bg-emerald-500/10 px-2 py-0.5 font-mono text-[10px] uppercase text-emerald-300">
                          <BadgeCheck className="h-3 w-3" />
                          Steam Verified
                        </span>
                      )}
                      {d.simulators.map((s) => (
                        <span
                          key={s.simulator}
                          className="border border-white/10 bg-black/40 px-2 py-0.5 font-mono text-[10px] uppercase text-white"
                        >
                          {s.simulator.toUpperCase()}
                        </span>
                      ))}
                    </div>
                  </div>
                  <div className="mt-5 flex items-center justify-between border-t border-white/[0.06] pt-3 font-mono text-[11px] uppercase text-asrt-muted group-hover:text-white">
                    <span>View Driver Profile</span>
                    <ArrowRight className="h-3.5 w-3.5 text-asrt-accent" />
                  </div>
                </Link>
              ))}
            </div>
          ) : (
            <div className="asrt-panel mt-10 p-10 text-center">
              <Users className="mx-auto h-10 w-10 text-asrt-accent/70" />
              <h3 className="mt-4 font-display text-3xl font-bold uppercase text-white">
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
                  className="asrt-panel-chamfer inline-flex items-center gap-2 bg-asrt-accent px-5 py-2.5 font-mono text-xs font-semibold uppercase text-white"
                >
                  <Shield className="h-4 w-4" />
                  <span>Submit Team Application</span>
                </Link>
                <Link
                  href="/contact?type=team"
                  className="border border-white/15 px-5 py-2.5 font-mono text-xs uppercase text-white hover:border-asrt-accent"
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
