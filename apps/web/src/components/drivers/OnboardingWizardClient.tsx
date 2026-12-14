"use client";

import { useRouter, useSearchParams } from "next/navigation";
import React, { useCallback, useEffect, useRef, useState } from "react";
import {
  ArrowLeft,
  ArrowRight,
  BadgeCheck,
  CheckCircle2,
  Plus,
  Save,
  ShieldCheck,
  Trash2,
  Upload,
} from "lucide-react";

import { InstagramLogo, YouTubeLogo } from "@/components/ui/BrandLogos";
import { ConfirmationDialog } from "@/components/ui/ConfirmationDialog";
import { FieldError, Notice, Skeleton, StatePanel } from "@/components/ui/Feedback";
import { useActionGate } from "@/lib/use-action-gate";
import {
  driverApi,
  getDriverPortalEventUrl,
  getSteamLoginStartUrl,
  parseRaceEventId,
  resolveApiMediaUrl,
  type AchievementEntry,
  type DriverDashboardPayload,
} from "@/lib/driver-api";

const STEPS = [
  { num: 1, title: "Identity & Photo" },
  { num: 2, title: "Simulators & Classes" },
  { num: 3, title: "Accounts & Socials" },
  { num: 4, title: "History & Achievements" },
  { num: 5, title: "Privacy & Consent" },
];

const RACING_CLASSES = ["GT3", "GT4", "LMGT3", "Hypercar", "LMP2", "Formula", "Touring"];

export function OnboardingWizardClient() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const selectedRaceId = parseRaceEventId(searchParams.get("event"));
  const [loading, setLoading] = useState(true);
  const [authRequired, setAuthRequired] = useState(false);
  const [loadError, setLoadError] = useState(false);
  const [loadAttempt, setLoadAttempt] = useState(0);
  const [data, setData] = useState<DriverDashboardPayload | null>(null);
  const { run, isPending } = useActionGate();

  const [step, setStep] = useState(1);
  const saving = isPending("save");
  const uploading = isPending("avatar");
  const [identityError, setIdentityError] = useState("");
  const stepHeading = useRef<HTMLHeadingElement>(null);
  const [statusMsg, setStatusMsg] = useState<{ type: "success" | "error"; text: string } | null>(
    null
  );

  // Step 1: Identity
  const [racingName, setRacingName] = useState("");
  const [realName, setRealName] = useState("");
  const [countryCode, setCountryCode] = useState("");
  const [carNumber, setCarNumber] = useState("");
  const [bio, setBio] = useState("");
  const [avatarUrl, setAvatarUrl] = useState("");

  // Step 2: Simulators & Experience
  const checkedProfile = useRef("");
  const libraryInFlight = useRef(false);
  const [checkingLibrary, setCheckingLibrary] = useState(false);
  const [libraryNote, setLibraryNote] = useState("");
  const [experienceLevel, setExperienceLevel] = useState("");
  const [preferredClasses, setPreferredClasses] = useState<string[]>([]);

  // Step 3: Discord & Socials
  const [socials, setSocials] = useState<Record<string, string>>({
    youtube: "",
    instagram: "",
  });

  // Step 4: Achievements (always self_declared)
  const [achievements, setAchievements] = useState<AchievementEntry[]>([]);
  const [newAchTitle, setNewAchTitle] = useState("");
  const [newAchSim, setNewAchSim] = useState("ACC");
  const [newAchYear, setNewAchYear] = useState("");
  const [achievementError, setAchievementError] = useState<{ field: "title" | "year"; message: string } | null>(null);
  const [removingAchievement, setRemovingAchievement] = useState<number | null>(null);

  // Step 5: Privacy & Consent
  const [profileDisplayConsent, setProfileDisplayConsent] = useState(false);
  const [statsDisplayConsent, setStatsDisplayConsent] = useState(false);
  const [isPublic, setIsPublic] = useState(false);
  const [showCountryPublicly, setShowCountryPublicly] = useState(false);
  const [showRealNamePublicly, setShowRealNamePublicly] = useState(false);
  const [showStatsPublicly, setShowStatsPublicly] = useState(false);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setLoadError(false);
    setAuthRequired(false);
    driverApi
      .getDashboard(selectedRaceId)
      .then((dash) => {
        if (!active) return;
        setData(dash);
        const p = dash.profile;
        setStep(Math.min(5, Math.max(1, p.onboarding_step || 1)));
        setRacingName(p.racing_name || "");
        setRealName(p.real_name || "");
        setCountryCode(p.country_code || "");
        setCarNumber(p.car_number || "");
        setBio(p.bio || "");
        setAvatarUrl(p.avatar_url || p.steam_avatar_url || "");
        setExperienceLevel(p.experience_level || "");
        setPreferredClasses(p.preferred_classes_json || []);
        setSocials({
          youtube: p.social_links_json?.youtube || "",
          instagram: p.social_links_json?.instagram || "",
        });
        setAchievements(p.achievements_json || []);
        setProfileDisplayConsent(p.profile_display_consent);
        setStatsDisplayConsent(p.stats_display_consent);
        setIsPublic(p.is_public);
        setShowCountryPublicly(p.show_country_publicly);
        setShowRealNamePublicly(p.show_real_name_publicly);
        setShowStatsPublicly(p.show_stats_publicly);

      })
      .catch((error: { status?: number } | null) => {
        if (!active) return;
        setAuthRequired(error?.status === 401 || error?.status === 404);
        setLoadError(error?.status !== 401 && error?.status !== 404);
      })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [loadAttempt, selectedRaceId]);

  const checkLibrary = useCallback(async () => {
    if (libraryInFlight.current) return;
    libraryInFlight.current = true;
    setCheckingLibrary(true);
    setLibraryNote("");
    try {
      const { job, simulators } = await driverApi.syncSteamSimulators();
      setData((previous) => previous ? { ...previous, simulators } : previous);
      setLibraryNote(job.status === "synced"
        ? job.games_detected ? "Steam library checked." : "Steam found no supported games in this library."
        : job.error_message || "Steam library details are unavailable.");
    } catch (error) {
      setLibraryNote(error instanceof Error ? error.message : "Steam is temporarily unavailable.");
    } finally {
      libraryInFlight.current = false;
      setCheckingLibrary(false);
    }
  }, []);

  const steam = data?.connected_accounts.steam;
  const canCheckLibrary = Boolean(steam?.verified_ownership && steam.steam_web_api_configured);
  useEffect(() => {
    if (!canCheckLibrary || step !== 2 || !data || checkedProfile.current === data.profile.id) return;
    checkedProfile.current = data.profile.id;
    const last = data.sync_jobs?.find((job) => job.provider === "steam_library");
    if (last && Date.now() - Date.parse(last.created_at) < 300_000) {
      setLibraryNote(last.error_message || (last.games_detected ? "Steam library checked recently." : "No supported Steam games detected."));
      return;
    }
    void checkLibrary();
  }, [canCheckLibrary, checkLibrary, data, step]);

  function buildPayload(nextStep: number, complete: boolean) {
    return {
      step: nextStep,
      complete,
      racing_name: racingName.trim() || undefined,
      real_name: realName,
      country_code: countryCode,
      car_number: carNumber,
      bio,
      experience_level: experienceLevel,
      preferred_classes: preferredClasses,
      social_links: socials,
      achievements,
      profile_display_consent: profileDisplayConsent,
      stats_display_consent: statsDisplayConsent,
      is_public: isPublic,
      show_country_publicly: showCountryPublicly,
      show_real_name_publicly: showRealNamePublicly,
      show_stats_publicly: showStatsPublicly,
    };
  }

  function goToStep(nextStep: number) {
    setStep(nextStep);
    window.requestAnimationFrame(() => stepHeading.current?.focus());
  }

  function handleSave(nextStep: number, complete = false, exitToPortal = false) {
    void run("save", async () => {
      const nameLength = Array.from(racingName.trim()).length;
      if ((complete || nameLength > 0) && nameLength < 2) {
        setIdentityError("Enter a racing name with at least 2 characters.");
        goToStep(1);
        return;
      }
      setStatusMsg(null);
      try {
        await driverApi.saveOnboarding(buildPayload(nextStep, complete));
        if (complete || exitToPortal) {
          router.push(getDriverPortalEventUrl(selectedRaceId));
          return;
        }
        goToStep(nextStep);
        setStatusMsg({ type: "success", text: "Onboarding progress saved." });
      } catch (err) {
        setStatusMsg({
          type: "error",
          text: err instanceof Error ? err.message : "Could not save onboarding progress.",
        });
      }
    });
  }

  function handleAvatarUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    e.target.value = "";
    void run("avatar", async () => {
      setStatusMsg(null);
      try {
        const res = await driverApi.uploadAvatar(file);
        setAvatarUrl(res.avatar_url);
        setStatusMsg({ type: "success", text: "Profile photo uploaded." });
      } catch (err) {
        setStatusMsg({ type: "error", text: err instanceof Error ? err.message : "Image upload failed." });
      }
    });
  }

  function addAchievement() {
    const year = newAchYear ? Number(newAchYear) : null;
    if (newAchTitle.trim().length < 2) {
      setAchievementError({ field: "title", message: "Enter at least 2 characters for the achievement." });
      return;
    }
    if (year !== null && (!Number.isInteger(year) || year < 1990 || year > 2100)) {
      setAchievementError({ field: "year", message: "Enter a year from 1990 to 2100, or leave the year blank." });
      return;
    }
    setAchievements((prev) => [
      ...prev,
      {
        title: newAchTitle.trim(),
        simulator: newAchSim.trim(),
        year,
        notes: "",
        verification_status: "self_declared",
      },
    ]);
    setNewAchTitle("");
    setNewAchYear("");
    setAchievementError(null);
  }

  if (loading) {
    return (
      <div className="mx-auto min-h-[70vh] max-w-4xl px-4 pb-16 pt-28 sm:px-8">
        <Skeleton label="Loading driver onboarding" />
      </div>
    );
  }

  if (loadError || authRequired || !data) {
    return (
      <section className="grid min-h-[70vh] place-items-center px-4 pb-16 pt-28">
        <StatePanel
          heading="h1"
          title={loadError ? "Driver onboarding didn’t load" : "Sign in to set up your driver profile"}
          tone={loadError ? "error" : "neutral"}
          className="w-full max-w-lg"
          action={loadError ? (
            <button type="button" className="asrt-button asrt-button--primary" onClick={() => {
              setLoading(true);
              setLoadAttempt(attempt => attempt + 1);
            }}>Try again</button>
          ) : (
            <a href={getSteamLoginStartUrl(selectedRaceId)} className="asrt-button asrt-button--primary">
              Sign in with Steam <ArrowRight aria-hidden="true" className="size-4" />
            </a>
          )}
        >
          {loadError ? "Check your connection and try again." : "Use your Steam account to start or resume ASRT driver onboarding."}
        </StatePanel>
      </section>
    );
  }

  return (
    <section className="min-h-screen bg-asrt-bg pb-16 pt-28 lg:pb-24 lg:pt-32">
      <div className="mx-auto max-w-4xl px-4 sm:px-6 lg:px-8">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <p className="asrt-meta tabular-nums">
              Driver onboarding · Step {step} of {STEPS.length}
            </p>
            <h1 className="mt-1 font-display text-4xl font-semibold text-asrt-text sm:text-5xl">
              Build your driver profile
            </h1>
            {data.selected_event && (
              <p className="mt-2 text-sm text-asrt-muted">After setup, you’ll return to {data.selected_event.title}.</p>
            )}
          </div>
          <button
            type="button"
            disabled={saving || uploading}
            onClick={() => handleSave(step, false, true)}
            className="asrt-button asrt-button--secondary"
          >
            <Save className="size-4" aria-hidden="true" />
            <span>{saving ? "Saving…" : selectedRaceId ? "Save and continue to race" : "Save and finish later"}</span>
          </button>
        </div>

        {/* Provenance Legend */}
        <div className="asrt-panel mt-6 flex flex-wrap gap-x-4 gap-y-2 p-4 text-sm text-asrt-muted">
          <span className="inline-flex items-center gap-2">
            <BadgeCheck className="h-4 w-4" />
            {steam?.verified_ownership ? "Steam identity verified" : "Steam identity unverified"}
          </span>
          <span className="inline-flex items-center gap-2">
            <ShieldCheck className="h-4 w-4" />
            ASRT verifies team membership and results
          </span>
          <span>
            Member provided · experience and achievements
          </span>
        </div>

        {/* Step Indicator Bar */}
        <nav aria-label="Onboarding steps" className="mt-6 grid grid-cols-2 gap-2 sm:grid-cols-5">
          {STEPS.map((s) => (
            <button
              key={s.num}
              type="button"
              onClick={() => goToStep(s.num)}
              aria-current={step === s.num ? "step" : undefined}
              disabled={saving || uploading}
              className={`rounded-lg border border-white/10 p-3 text-left text-asrt-muted transition-colors hover:bg-asrt-elevated ${step === s.num ? "asrt-current" : "bg-asrt-surface"}`}
            >
              <span className="asrt-meta block tabular-nums">{s.num}</span>
              <span className="mt-1 block text-sm font-semibold">{s.title}</span>
            </button>
          ))}
        </nav>

        {/* Main Step Panel */}
        <div className="asrt-panel mt-6 p-5 sm:p-8">
          <h2 ref={stepHeading} tabIndex={-1} className="mb-5 font-display text-3xl font-semibold">{STEPS[step - 1].title}</h2>
          {statusMsg && <Notice tone={statusMsg.type} className="mb-5">{statusMsg.text}</Notice>}

          {step === 1 && (
            <div className="space-y-5">
              <div className="border border-emerald-500/25 bg-emerald-500/5 p-4 text-xs">
                <p className="tabular-nums text-emerald-300">
                  Imported Steam Identity ({data.profile.steam_import_source || "steam_openid"})
                </p>
                <p className="mt-1 text-asrt-muted">
                  SteamID64: <code className="text-asrt-text">{data.profile.steam_id_64}</code>
                  {data.profile.steam_display_name && (
                    <> · Imported Display Name: <strong className="text-asrt-text">{data.profile.steam_display_name}</strong></>
                  )}
                </p>
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label className="block tabular-nums text-xs text-asrt-muted">
                    Racing Name * (Self-Declared)
                  </label>
                  <input
                    type="text"
                    value={racingName}
                    onChange={(e) => setRacingName(e.target.value)}
                    className="asrt-input mt-2"
                  />
                </div>
                <div>
                  <label className="block tabular-nums text-xs text-asrt-muted">
                    Real Name (Optional · Private by Default)
                  </label>
                  <input
                    type="text"
                    value={realName}
                    onChange={(e) => setRealName(e.target.value)}
                    className="asrt-input mt-2"
                  />
                </div>
                <div>
                  <label className="block tabular-nums text-xs text-asrt-muted">
                    Country Code (Optional, e.g. IN, GB)
                  </label>
                  <input
                    type="text"
                    maxLength={8}
                    value={countryCode}
                    onChange={(e) => setCountryCode(e.target.value.toUpperCase())}
                    className="asrt-input mt-2"
                  />
                </div>
                <div>
                  <label className="block tabular-nums text-xs text-asrt-muted">
                    Preferred Racing Number (Optional)
                  </label>
                  <input
                    type="text"
                    maxLength={16}
                    value={carNumber}
                    onChange={(e) => setCarNumber(e.target.value)}
                    placeholder="e.g. 47"
                    className="asrt-input mt-2"
                  />
                </div>
              </div>

              <div>
                <label className="block tabular-nums text-xs text-asrt-muted">
                  Driver Biography
                </label>
                <textarea
                  rows={3}
                  value={bio}
                  onChange={(e) => setBio(e.target.value)}
                  placeholder="Share your sim-racing background, favourite tracks, or endurance goals..."
                  className="asrt-input mt-2"
                />
              </div>

              <div className="flex flex-wrap items-center gap-4 border border-white/10 bg-asrt-bg p-4">
                {avatarUrl ? (
                  <img
                    src={resolveApiMediaUrl(avatarUrl)}
                    alt="Driver Profile Preview"
                    className="h-16 w-16 rounded-sm border border-white/20 object-cover"
                  />
                ) : (
                  <div className="flex h-16 w-16 items-center justify-center border border-white/15 bg-asrt-bg tabular-nums text-xs text-asrt-muted">
                    NO IMG
                  </div>
                )}
                <div>
                  <p className="tabular-nums text-xs text-asrt-text">Profile Image (Original Preserved)</p>
                  <p className="mt-0.5 text-xs text-asrt-muted">PNG, JPEG, or WebP up to 8 MB.</p>
                  <label className="mt-2 inline-flex cursor-pointer items-center gap-2 border border-white/20 bg-white/5 px-3 py-2 tabular-nums text-xs text-asrt-text hover:border-asrt-accent">
                    <Upload className="h-4 w-4 text-asrt-accent" />
                    <span>{uploading ? "Uploading..." : "Upload Image"}</span>
                    <input
                      type="file"
                      accept="image/png,image/jpeg,image/webp"
                      onChange={handleAvatarUpload}
                      className="sr-only"
                    />
                  </label>
                </div>
              </div>
            </div>
          )}

          {step === 2 && (
            <div className="space-y-6">
              <div className="border border-emerald-500/30 bg-emerald-500/[0.06] p-5">
                <h2 className="font-display text-2xl font-semibold text-asrt-text">Your Steam library</h2>
                <p className="mt-2 text-sm leading-relaxed text-asrt-muted">
                  ASRT checks public Steam game details for ACC, Le Mans Ultimate, iRacing and Assetto Corsa.
                  You can finish setup even when your library is private or unavailable.
                </p>
                <p role="status" className="mt-3 text-sm text-asrt-text">
                  {!canCheckLibrary
                    ? "Library checks are unavailable. You can refresh later in the Driver Portal."
                    : checkingLibrary ? "Checking your games…" : libraryNote}
                </p>
                <div className="mt-3 flex flex-wrap items-center gap-2">
                  {data.simulators.map((item) => (
                    <span key={item.simulator} className="border border-emerald-500/40 px-3 py-2 text-xs text-emerald-200">
                      {item.simulator} · {item.verification_source || "Verified"}
                    </span>
                  ))}
                  {canCheckLibrary && !checkingLibrary && (
                    <button type="button" onClick={checkLibrary}
                      className="border border-white/25 px-4 py-2 text-sm text-asrt-text hover:border-asrt-accent">
                      Refresh library
                    </button>
                  )}
                </div>
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label className="block tabular-nums text-xs text-asrt-muted">
                    Racing Experience
                  </label>
                  <select
                    value={experienceLevel}
                    onChange={(e) => setExperienceLevel(e.target.value)}
                    className="asrt-input mt-2"
                  >
                    <option value="">Select experience level</option>
                    <option value="rookie">Rookie / New to League Racing</option>
                    <option value="intermediate">Intermediate League Racer</option>
                    <option value="experienced">Experienced Endurance / Sprint</option>
                    <option value="competitive">Competitive Esports / Top Split</option>
                  </select>
                </div>

                <div>
                  <label className="block tabular-nums text-xs text-asrt-muted">
                    Preferred Racing Classes
                  </label>
                  <div className="mt-2 flex flex-wrap gap-2">
                    {RACING_CLASSES.map((cls) => {
                      const active = preferredClasses.includes(cls);
                      return (
                        <button
                          key={cls}
                          type="button"
                          onClick={() =>
                            setPreferredClasses((prev) =>
                              active ? prev.filter((c) => c !== cls) : [...prev, cls]
                            )
                          }
                          className={`border px-2 py-1 tabular-nums text-xs  ${
                            active
                              ? "border-asrt-accent bg-asrt-accent/20 text-asrt-text"
                              : "border-white/15 bg-asrt-bg text-asrt-muted"
                          }`}
                        >
                          {cls}
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>
            </div>
          )}

          {step === 3 && (
            <div className="space-y-5">
              <div className="border border-white/10 p-4 text-sm text-asrt-muted">
                <h2 className="mb-2 font-display text-xl font-semibold text-asrt-text">Discord</h2>
                {data.connected_accounts.discord.connected
                  ? "Discord is linked. Check your ASRT membership in Connected Accounts."
                  : "After setup, open Connected Accounts in the Driver Portal to link Discord and verify ASRT server membership."}
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label className="flex items-center gap-2 tabular-nums text-xs text-asrt-muted">
                    <InstagramLogo className="h-4 w-4 text-pink-300" />
                    <span>Instagram (Optional)</span>
                  </label>
                  <input
                    type="text"
                    value={socials.instagram || ""}
                    onChange={(e) =>
                      setSocials((prev) => ({ ...prev, instagram: e.target.value }))
                    }
                    placeholder="@handle or https://instagram.com/..."
                    className="asrt-input mt-2"
                  />
                </div>
                <div>
                  <label className="flex items-center gap-2 tabular-nums text-xs text-asrt-muted">
                    <YouTubeLogo className="h-4 w-4 text-red-400" />
                    <span>YouTube (Optional)</span>
                  </label>
                  <input
                    type="text"
                    value={socials.youtube || ""}
                    onChange={(e) =>
                      setSocials((prev) => ({ ...prev, youtube: e.target.value }))
                    }
                    placeholder="@channel or https://youtube.com/@..."
                    className="asrt-input mt-2"
                  />
                </div>
              </div>
            </div>
          )}

          {step === 4 && (
            <div className="space-y-5">
              <p className="text-sm text-asrt-muted">
                Optionally record notable racing history or endurance finishes. All driver-entered
                items are transparently tagged <strong className="text-asrt-text">Self-Declared</strong>.
              </p>

              <div className="grid gap-3 sm:grid-cols-12">
                <input
                  type="text"
                  value={newAchTitle}
                  onChange={(e) => setNewAchTitle(e.target.value)}
                  placeholder="Achievement or event (e.g. Spa 24H Finisher)"
                  className="border border-white/15 bg-asrt-bg px-3 py-2 text-xs text-asrt-text sm:col-span-6"
                />
                <input
                  type="text"
                  value={newAchSim}
                  onChange={(e) => setNewAchSim(e.target.value)}
                  placeholder="Sim (ACC)"
                  className="border border-white/15 bg-asrt-bg px-3 py-2 text-xs text-asrt-text sm:col-span-2"
                />
                <input
                  type="number"
                  value={newAchYear}
                  onChange={(e) => setNewAchYear(e.target.value)}
                  placeholder="Year"
                  className="border border-white/15 bg-asrt-bg px-3 py-2 text-xs text-asrt-text sm:col-span-2"
                />
                <button
                  type="button"
                  onClick={addAchievement}
                  className="inline-flex items-center justify-center gap-1 bg-asrt-accent px-3 py-2 tabular-nums text-xs font-semibold text-asrt-text sm:col-span-2"
                >
                  <Plus className="h-4 w-4" />
                  <span>Add</span>
                </button>
              </div>

              {achievements.length > 0 ? (
                <ul className="space-y-2.5">
                  {achievements.map((a, idx) => (
                    <li
                      key={`${a.title}-${idx}`}
                      className="flex items-center justify-between border border-white/10 bg-asrt-bg px-4 py-3 text-sm"
                    >
                      <div>
                        <p className="font-semibold text-asrt-text">{a.title}</p>
                        <p className="asrt-meta">
                          {a.simulator || "Sim Racing"} {a.year ? `· ${a.year}` : ""} · Self-Declared
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() =>
                          setAchievements((prev) => prev.filter((_, i) => i !== idx))
                        }
                        aria-label="Remove achievement"
                        className="text-asrt-muted hover:text-red-400"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="border border-dashed border-white/15 p-5 text-center text-xs text-asrt-muted">
                  No achievements added yet — you can skip this step and add them anytime in your Driver Portal.
                </p>
              )}
            </div>
          )}

          {step === 5 && (
            <div className="space-y-4">
              <p className="text-sm text-asrt-muted">
                You control what is visible publicly on ASRT. Private by default until you grant explicit display consent.
              </p>

              <label className="flex cursor-pointer items-start gap-3 border border-asrt-accent/35 bg-asrt-accent/5 p-4 text-sm">
                <input
                  type="checkbox"
                  checked={profileDisplayConsent}
                  onChange={(e) => {
                    setProfileDisplayConsent(e.target.checked);
                    if (!e.target.checked) setIsPublic(false);
                  }}
                  className="mt-1 h-4 w-4"
                />
                <span>
                  <strong className="text-asrt-text">Profile Display Consent:</strong> I consent to ASRT displaying my approved public racing profile on the website.
                </span>
              </label>

              <label className="flex cursor-pointer items-start gap-3 border border-white/10 bg-asrt-bg p-4 text-sm">
                <input
                  type="checkbox"
                  checked={statsDisplayConsent}
                  onChange={(e) => {
                    setStatsDisplayConsent(e.target.checked);
                    if (!e.target.checked) setShowStatsPublicly(false);
                  }}
                  className="mt-1 h-4 w-4"
                />
                <span>
                  <strong className="text-asrt-text">Statistics Display Consent:</strong> I consent to displaying my authorised race results and simulator stats when available.
                </span>
              </label>

              <div className="grid gap-3 pt-2 sm:grid-cols-2">
                <label className="flex items-center gap-3 border border-white/10 bg-asrt-bg p-4 text-xs text-asrt-text">
                  <input
                    type="checkbox"
                    disabled={!profileDisplayConsent}
                    checked={isPublic}
                    onChange={(e) => setIsPublic(e.target.checked)}
                    className="h-4 w-4"
                  />
                  <span>List my profile in the Public Drivers Directory</span>
                </label>

                <label className="flex items-center gap-3 border border-white/10 bg-asrt-bg p-4 text-xs text-asrt-text">
                  <input
                    type="checkbox"
                    checked={showCountryPublicly}
                    onChange={(e) => setShowCountryPublicly(e.target.checked)}
                    className="h-4 w-4"
                  />
                  <span>Show Country Code publicly</span>
                </label>

                <label className="flex items-center gap-3 border border-white/10 bg-asrt-bg p-4 text-xs text-asrt-text">
                  <input
                    type="checkbox"
                    checked={showRealNamePublicly}
                    onChange={(e) => setShowRealNamePublicly(e.target.checked)}
                    className="h-4 w-4"
                  />
                  <span>Show Real Name publicly (off by default)</span>
                </label>

                <label className="flex items-center gap-3 border border-white/10 bg-asrt-bg p-4 text-xs text-asrt-text">
                  <input
                    type="checkbox"
                    disabled={!statsDisplayConsent}
                    checked={showStatsPublicly}
                    onChange={(e) => setShowStatsPublicly(e.target.checked)}
                    className="h-4 w-4"
                  />
                  <span>Share simulator statistics with verified members and show my name in public race results</span>
                </label>
              </div>
            </div>
          )}

          {/* Wizard Navigation Footer */}
          <div className="mt-8 flex flex-wrap items-center justify-between gap-4 border-t border-white/[0.08] pt-6">
            <button
              type="button"
              disabled={step === 1 || saving}
              onClick={() => setStep((s) => Math.max(1, s - 1))}
              className="inline-flex items-center gap-2 border border-white/15 px-4 py-2 tabular-nums text-xs text-asrt-text disabled:opacity-40"
            >
              <ArrowLeft className="h-4 w-4" />
              <span>Previous</span>
            </button>

            {step < 5 ? (
              <button
                type="button"
                disabled={saving}
                onClick={() => handleSave(step + 1, false, false)}
                className="asrt-button asrt-button--primary"
              >
                <span>{saving ? "Saving..." : "Save & Continue"}</span>
                <ArrowRight className="h-4 w-4" />
              </button>
            ) : (
              <button
                type="button"
                disabled={saving}
                onClick={() => handleSave(5, true, true)}
                className="asrt-button asrt-button--primary"
              >
                <CheckCircle2 className="h-4 w-4" />
                <span>{saving ? "Completing..." : "Complete Onboarding & Enter Portal"}</span>
              </button>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
