"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import React, { useEffect, useState } from "react";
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

import {
  driverApi,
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

const DEFAULT_SIMS = [
  { key: "acc", label: "Assetto Corsa Competizione" },
  { key: "lmu", label: "Le Mans Ultimate" },
  { key: "iracing", label: "iRacing" },
];

const RACING_CLASSES = ["GT3", "GT4", "LMGT3", "Hypercar", "LMP2", "Formula", "Touring"];

export function OnboardingWizardClient() {
  const router = useRouter();
  const [loading, setLoading] = useState(true);
  const [authRequired, setAuthRequired] = useState(false);
  const [data, setData] = useState<DriverDashboardPayload | null>(null);

  const [step, setStep] = useState(1);
  const [saving, setSaving] = useState(false);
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
  const [uploading, setUploading] = useState(false);

  // Step 2: Simulators & Experience
  const [selectedSims, setSelectedSims] = useState<
    Record<string, { enabled: boolean; in_game_name: string; primary_class: string }>
  >({
    acc: { enabled: false, in_game_name: "", primary_class: "GT3" },
    lmu: { enabled: false, in_game_name: "", primary_class: "LMGT3" },
    iracing: { enabled: false, in_game_name: "", primary_class: "GT3" },
  });
  const [customSimKey, setCustomSimKey] = useState("");
  const [experienceLevel, setExperienceLevel] = useState("");
  const [preferredClasses, setPreferredClasses] = useState<string[]>([]);

  // Step 3: Discord & Socials
  const [discordUsername, setDiscordUsername] = useState("");
  const [socials, setSocials] = useState<Record<string, string>>({
    youtube: "",
    instagram: "",
    twitch: "",
    x: "",
  });

  // Step 4: Achievements (always self_declared)
  const [achievements, setAchievements] = useState<AchievementEntry[]>([]);
  const [newAchTitle, setNewAchTitle] = useState("");
  const [newAchSim, setNewAchSim] = useState("ACC");
  const [newAchYear, setNewAchYear] = useState("");

  // Step 5: Privacy & Consent
  const [profileDisplayConsent, setProfileDisplayConsent] = useState(false);
  const [statsDisplayConsent, setStatsDisplayConsent] = useState(false);
  const [isPublic, setIsPublic] = useState(false);
  const [showCountryPublicly, setShowCountryPublicly] = useState(false);
  const [showRealNamePublicly, setShowRealNamePublicly] = useState(false);
  const [showStatsPublicly, setShowStatsPublicly] = useState(false);

  useEffect(() => {
    driverApi
      .getDashboard()
      .then((dash) => {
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
        setDiscordUsername(p.discord_username || "");
        setSocials({
          youtube: p.social_links_json?.youtube || "",
          instagram: p.social_links_json?.instagram || "",
          twitch: p.social_links_json?.twitch || "",
          x: p.social_links_json?.x || "",
        });
        setAchievements(p.achievements_json || []);
        setProfileDisplayConsent(p.profile_display_consent);
        setStatsDisplayConsent(p.stats_display_consent);
        setIsPublic(p.is_public);
        setShowCountryPublicly(p.show_country_publicly);
        setShowRealNamePublicly(p.show_real_name_publicly);
        setShowStatsPublicly(p.show_stats_publicly);

        const simMap: Record<string, { enabled: boolean; in_game_name: string; primary_class: string }> = {
          acc: { enabled: false, in_game_name: "", primary_class: "GT3" },
          lmu: { enabled: false, in_game_name: "", primary_class: "LMGT3" },
          iracing: { enabled: false, in_game_name: "", primary_class: "GT3" },
        };
        for (const s of dash.simulators) {
          simMap[s.simulator.toLowerCase()] = {
            enabled: true,
            in_game_name: s.in_game_name || "",
            primary_class: s.primary_class || "",
          };
        }
        setSelectedSims(simMap);
      })
      .catch(() => setAuthRequired(true))
      .finally(() => setLoading(false));
  }, []);

  function buildPayload(nextStep: number, complete: boolean) {
    const activeSims = Object.entries(selectedSims)
      .filter(([, cfg]) => cfg.enabled)
      .map(([key, cfg]) => ({
        simulator: key,
        in_game_name: cfg.in_game_name || null,
        primary_class: cfg.primary_class || null,
      }));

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
      simulators: activeSims,
      discord_username: discordUsername,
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

  async function handleSave(nextStep: number, complete = false, exitToPortal = false) {
    setSaving(true);
    setStatusMsg(null);
    try {
      await driverApi.saveOnboarding(buildPayload(nextStep, complete));
      if (complete || exitToPortal) {
        router.push("/drivers/portal");
        return;
      }
      setStep(nextStep);
      setStatusMsg({ type: "success", text: "Progress saved securely to your ASRT driver profile." });
    } catch (err) {
      setStatusMsg({
        type: "error",
        text: err instanceof Error ? err.message : "Could not save onboarding progress.",
      });
    } finally {
      setSaving(false);
    }
  }

  async function handleAvatarUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    setStatusMsg(null);
    try {
      const res = await driverApi.uploadAvatar(file);
      setAvatarUrl(res.avatar_url);
      setStatusMsg({
        type: "success",
        text: "Profile image uploaded and original file preserved safely.",
      });
    } catch (err) {
      setStatusMsg({
        type: "error",
        text: err instanceof Error ? err.message : "Image upload failed.",
      });
    } finally {
      setUploading(false);
    }
  }

  function addCustomSimulator() {
    const key = customSimKey.trim().toLowerCase().replace(/[^a-z0-9_-]/g, "");
    if (!key || key.length < 2) return;
    setSelectedSims((prev) => ({
      ...prev,
      [key]: { enabled: true, in_game_name: "", primary_class: "" },
    }));
    setCustomSimKey("");
  }

  function addAchievement() {
    if (newAchTitle.trim().length < 2) return;
    setAchievements((prev) => [
      ...prev,
      {
        title: newAchTitle.trim(),
        simulator: newAchSim.trim(),
        year: newAchYear ? Number(newAchYear) : null,
        notes: "",
        verification_status: "self_declared",
      },
    ]);
    setNewAchTitle("");
    setNewAchYear("");
  }

  if (loading) {
    return (
      <div className="flex min-h-[70vh] items-center justify-center bg-asrt-bg font-mono text-xs uppercase tracking-widest text-asrt-muted">
        Loading Driver Onboarding...
      </div>
    );
  }

  if (authRequired || !data) {
    return (
      <section className="flex min-h-[70vh] items-center justify-center bg-asrt-bg px-4 py-20">
        <div className="asrt-panel asrt-panel-chamfer max-w-lg p-8 text-center">
          <h1 className="font-display text-4xl font-bold uppercase text-white">
            Sign In Required
          </h1>
          <p className="mt-3 text-sm text-asrt-muted">
            Sign in with Steam on the Drivers page to start or resume your ASRT driver onboarding.
          </p>
          <Link
            href="/drivers#steam-login"
            className="asrt-panel-chamfer mt-6 inline-flex items-center gap-2 bg-asrt-accent px-6 py-3 font-mono text-xs font-semibold uppercase tracking-wider text-white"
          >
            <span>Go to Steam Sign-In</span>
            <ArrowRight className="h-4 w-4" />
          </Link>
        </div>
      </section>
    );
  }

  return (
    <section className="min-h-screen bg-asrt-bg py-12 lg:py-16">
      <div className="mx-auto max-w-4xl px-4 sm:px-6 lg:px-8">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <p className="font-mono text-xs uppercase tracking-[0.22em] text-asrt-accent">
              ASRT Driver Onboarding · Step {step} of 5
            </p>
            <h1 className="mt-1 font-display text-4xl font-extrabold uppercase text-white sm:text-5xl">
              Build Your Driver Profile
            </h1>
          </div>
          <button
            type="button"
            disabled={saving}
            onClick={() => handleSave(step, false, true)}
            className="inline-flex items-center gap-2 border border-white/15 bg-asrt-surface px-4 py-2.5 font-mono text-xs uppercase tracking-wider text-white hover:border-white/35"
          >
            <Save className="h-3.5 w-3.5 text-asrt-accent" />
            <span>Save &amp; Finish Later</span>
          </button>
        </div>

        {/* Provenance Legend */}
        <div className="mt-6 flex flex-wrap gap-2.5 border border-white/[0.08] bg-asrt-surface p-3.5 font-mono text-[10px] uppercase tracking-wider">
          <span className="inline-flex items-center gap-1.5 border border-emerald-500/35 bg-emerald-500/10 px-2.5 py-1 text-emerald-300">
            <BadgeCheck className="h-3.5 w-3.5" />
            Steam Verified: Ownership &amp; SteamID64
          </span>
          <span className="inline-flex items-center gap-1.5 border border-sky-500/35 bg-sky-500/10 px-2.5 py-1 text-sky-300">
            <ShieldCheck className="h-3.5 w-3.5" />
            Admin Approved: Roster &amp; Official Results
          </span>
          <span className="inline-flex items-center gap-1.5 border border-white/15 bg-black/40 px-2.5 py-1 text-asrt-muted">
            Self-Declared: Simulators, Experience &amp; Achievements
          </span>
        </div>

        {/* Step Indicator Bar */}
        <div className="mt-6 grid grid-cols-5 gap-2">
          {STEPS.map((s) => (
            <button
              key={s.num}
              type="button"
              onClick={() => setStep(s.num)}
              className={`border px-2 py-2.5 text-left transition-colors ${
                step === s.num
                  ? "border-asrt-accent bg-asrt-accent/15 text-white"
                  : step > s.num
                  ? "border-emerald-500/30 bg-emerald-500/10 text-emerald-300"
                  : "border-white/10 bg-asrt-surface text-asrt-muted"
              }`}
            >
              <p className="font-mono text-[10px] uppercase">0{s.num}</p>
              <p className="mt-0.5 truncate text-xs font-semibold">{s.title}</p>
            </button>
          ))}
        </div>

        {/* Main Step Panel */}
        <div className="asrt-panel asrt-panel-chamfer mt-6 p-6 sm:p-8">
          {statusMsg && (
            <div
              role="status"
              className={`mb-6 flex items-center gap-2 border px-4 py-3 text-xs ${
                statusMsg.type === "success"
                  ? "border-emerald-500/35 bg-emerald-500/10 text-emerald-300"
                  : "border-red-500/35 bg-red-500/10 text-red-300"
              }`}
            >
              {statusMsg.type === "success" && <CheckCircle2 className="h-4 w-4 shrink-0" />}
              <span>{statusMsg.text}</span>
            </div>
          )}

          {step === 1 && (
            <div className="space-y-5">
              <div className="border border-emerald-500/25 bg-emerald-500/5 p-4 text-xs">
                <p className="font-mono uppercase tracking-wider text-emerald-300">
                  Imported Steam Identity ({data.profile.steam_import_source || "steam_openid"})
                </p>
                <p className="mt-1 text-asrt-muted">
                  SteamID64: <code className="text-white">{data.profile.steam_id_64}</code>
                  {data.profile.steam_display_name && (
                    <> · Imported Display Name: <strong className="text-white">{data.profile.steam_display_name}</strong></>
                  )}
                </p>
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label className="block font-mono text-xs uppercase text-asrt-muted">
                    Racing Name * (Self-Declared)
                  </label>
                  <input
                    type="text"
                    value={racingName}
                    onChange={(e) => setRacingName(e.target.value)}
                    className="mt-1.5 w-full border border-white/15 bg-black/50 px-3.5 py-2.5 text-sm text-white"
                  />
                </div>
                <div>
                  <label className="block font-mono text-xs uppercase text-asrt-muted">
                    Real Name (Optional · Private by Default)
                  </label>
                  <input
                    type="text"
                    value={realName}
                    onChange={(e) => setRealName(e.target.value)}
                    className="mt-1.5 w-full border border-white/15 bg-black/50 px-3.5 py-2.5 text-sm text-white"
                  />
                </div>
                <div>
                  <label className="block font-mono text-xs uppercase text-asrt-muted">
                    Country Code (Optional, e.g. IN, GB)
                  </label>
                  <input
                    type="text"
                    maxLength={8}
                    value={countryCode}
                    onChange={(e) => setCountryCode(e.target.value.toUpperCase())}
                    className="mt-1.5 w-full border border-white/15 bg-black/50 px-3.5 py-2.5 text-sm text-white"
                  />
                </div>
                <div>
                  <label className="block font-mono text-xs uppercase text-asrt-muted">
                    Preferred Racing Number (Optional)
                  </label>
                  <input
                    type="text"
                    maxLength={16}
                    value={carNumber}
                    onChange={(e) => setCarNumber(e.target.value)}
                    placeholder="e.g. 47"
                    className="mt-1.5 w-full border border-white/15 bg-black/50 px-3.5 py-2.5 text-sm text-white"
                  />
                </div>
              </div>

              <div>
                <label className="block font-mono text-xs uppercase text-asrt-muted">
                  Driver Biography
                </label>
                <textarea
                  rows={3}
                  value={bio}
                  onChange={(e) => setBio(e.target.value)}
                  placeholder="Share your sim-racing background, favourite tracks, or endurance goals..."
                  className="mt-1.5 w-full border border-white/15 bg-black/50 px-3.5 py-2.5 text-sm text-white"
                />
              </div>

              <div className="flex flex-wrap items-center gap-4 border border-white/10 bg-black/35 p-4">
                {avatarUrl ? (
                  <img
                    src={resolveApiMediaUrl(avatarUrl)}
                    alt="Driver Profile Preview"
                    className="h-16 w-16 rounded-sm border border-white/20 object-cover"
                  />
                ) : (
                  <div className="flex h-16 w-16 items-center justify-center border border-white/15 bg-black/50 font-mono text-[10px] text-asrt-muted">
                    NO IMG
                  </div>
                )}
                <div>
                  <p className="font-mono text-xs uppercase text-white">Profile Image (Original Preserved)</p>
                  <p className="mt-0.5 text-xs text-asrt-muted">PNG, JPEG, or WebP up to 8 MB.</p>
                  <label className="mt-2 inline-flex cursor-pointer items-center gap-2 border border-white/20 bg-white/5 px-3 py-1.5 font-mono text-[11px] uppercase text-white hover:border-asrt-accent">
                    <Upload className="h-3.5 w-3.5 text-asrt-accent" />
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
              <div>
                <p className="font-mono text-xs uppercase tracking-wider text-white">
                  Select Your Simulators (Self-Declared)
                </p>
                <div className="mt-3 space-y-3">
                  {Object.entries(selectedSims).map(([key, cfg]) => {
                    const known = DEFAULT_SIMS.find((d) => d.key === key);
                    return (
                      <div key={key} className="border border-white/10 bg-black/40 p-4">
                        <label className="flex items-center gap-3">
                          <input
                            type="checkbox"
                            checked={cfg.enabled}
                            onChange={(e) =>
                              setSelectedSims((prev) => ({
                                ...prev,
                                [key]: { ...cfg, enabled: e.target.checked },
                              }))
                            }
                            className="h-4 w-4 accent-[#E10600]"
                          />
                          <span className="font-display text-xl font-bold uppercase text-white">
                            {known ? known.label : key.toUpperCase()}
                          </span>
                          <span className="font-mono text-[10px] uppercase text-asrt-muted">
                            Self-Declared
                          </span>
                        </label>
                        {cfg.enabled && (
                          <div className="mt-3 grid gap-3 sm:grid-cols-2">
                            <input
                              type="text"
                              value={cfg.in_game_name}
                              onChange={(e) =>
                                setSelectedSims((prev) => ({
                                  ...prev,
                                  [key]: { ...cfg, in_game_name: e.target.value },
                                }))
                              }
                              placeholder="In-game Driver Name"
                              className="border border-white/15 bg-black/50 px-3 py-2 text-xs text-white"
                            />
                            <input
                              type="text"
                              value={cfg.primary_class}
                              onChange={(e) =>
                                setSelectedSims((prev) => ({
                                  ...prev,
                                  [key]: { ...cfg, primary_class: e.target.value },
                                }))
                              }
                              placeholder="Primary Class (e.g. GT3, Hypercar)"
                              className="border border-white/15 bg-black/50 px-3 py-2 text-xs text-white"
                            />
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>

                {/* Future / Additional Simulator Entry */}
                <div className="mt-3 flex gap-2">
                  <input
                    type="text"
                    value={customSimKey}
                    onChange={(e) => setCustomSimKey(e.target.value)}
                    placeholder="Add another simulator code (e.g. rfactor2, ams2)"
                    className="flex-1 border border-white/15 bg-black/50 px-3 py-2 text-xs text-white"
                  />
                  <button
                    type="button"
                    onClick={addCustomSimulator}
                    className="inline-flex items-center gap-1 border border-white/20 px-3 py-2 font-mono text-xs uppercase text-white hover:border-asrt-accent"
                  >
                    <Plus className="h-3.5 w-3.5" />
                    <span>Add Sim</span>
                  </button>
                </div>
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label className="block font-mono text-xs uppercase text-asrt-muted">
                    Racing Experience
                  </label>
                  <select
                    value={experienceLevel}
                    onChange={(e) => setExperienceLevel(e.target.value)}
                    className="mt-1.5 w-full border border-white/15 bg-black/60 px-3.5 py-2.5 text-sm text-white"
                  >
                    <option value="">Select experience level</option>
                    <option value="rookie">Rookie / New to League Racing</option>
                    <option value="intermediate">Intermediate League Racer</option>
                    <option value="experienced">Experienced Endurance / Sprint</option>
                    <option value="competitive">Competitive Esports / Top Split</option>
                  </select>
                </div>

                <div>
                  <label className="block font-mono text-xs uppercase text-asrt-muted">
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
                          className={`border px-2.5 py-1 font-mono text-[11px] uppercase ${
                            active
                              ? "border-asrt-accent bg-asrt-accent/20 text-white"
                              : "border-white/15 bg-black/40 text-asrt-muted"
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
              <div>
                <label className="block font-mono text-xs uppercase text-asrt-muted">
                  Discord Handle (Optional · Self-Declared Until Discord OAuth2 Linked)
                </label>
                <input
                  type="text"
                  value={discordUsername}
                  onChange={(e) => setDiscordUsername(e.target.value)}
                  placeholder="your_discord_handle"
                  className="mt-1.5 w-full border border-white/15 bg-black/50 px-3.5 py-2.5 text-sm text-white"
                />
                <p className="mt-1.5 text-xs text-asrt-muted">
                  Official Discord OAuth2 verification activates once DISCORD_CLIENT_ID &amp; SECRET are configured.
                </p>
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                {["youtube", "instagram", "twitch", "x"].map((platform) => (
                  <div key={platform}>
                    <label className="block font-mono text-xs uppercase text-asrt-muted">
                      {platform} URL (Optional)
                    </label>
                    <input
                      type="url"
                      value={socials[platform] || ""}
                      onChange={(e) =>
                        setSocials((prev) => ({ ...prev, [platform]: e.target.value }))
                      }
                      placeholder={`https://${platform}.com/...`}
                      className="mt-1.5 w-full border border-white/15 bg-black/50 px-3.5 py-2.5 text-sm text-white"
                    />
                  </div>
                ))}
              </div>
            </div>
          )}

          {step === 4 && (
            <div className="space-y-5">
              <p className="text-sm text-asrt-muted">
                Optionally record notable racing history or endurance finishes. All driver-entered
                items are transparently tagged <strong className="text-white">Self-Declared</strong>.
              </p>

              <div className="grid gap-3 sm:grid-cols-12">
                <input
                  type="text"
                  value={newAchTitle}
                  onChange={(e) => setNewAchTitle(e.target.value)}
                  placeholder="Achievement or event (e.g. Spa 24H Finisher)"
                  className="border border-white/15 bg-black/50 px-3 py-2 text-xs text-white sm:col-span-6"
                />
                <input
                  type="text"
                  value={newAchSim}
                  onChange={(e) => setNewAchSim(e.target.value)}
                  placeholder="Sim (ACC)"
                  className="border border-white/15 bg-black/50 px-3 py-2 text-xs text-white sm:col-span-2"
                />
                <input
                  type="number"
                  value={newAchYear}
                  onChange={(e) => setNewAchYear(e.target.value)}
                  placeholder="Year"
                  className="border border-white/15 bg-black/50 px-3 py-2 text-xs text-white sm:col-span-2"
                />
                <button
                  type="button"
                  onClick={addAchievement}
                  className="inline-flex items-center justify-center gap-1 bg-asrt-accent px-3 py-2 font-mono text-xs font-semibold uppercase text-white sm:col-span-2"
                >
                  <Plus className="h-3.5 w-3.5" />
                  <span>Add</span>
                </button>
              </div>

              {achievements.length > 0 ? (
                <ul className="space-y-2.5">
                  {achievements.map((a, idx) => (
                    <li
                      key={`${a.title}-${idx}`}
                      className="flex items-center justify-between border border-white/10 bg-black/40 px-4 py-3 text-sm"
                    >
                      <div>
                        <p className="font-semibold text-white">{a.title}</p>
                        <p className="font-mono text-[10px] uppercase text-asrt-muted">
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
                  className="mt-1 h-4 w-4 accent-[#E10600]"
                />
                <span>
                  <strong className="text-white">Profile Display Consent:</strong> I consent to ASRT displaying my approved public racing profile on the website.
                </span>
              </label>

              <label className="flex cursor-pointer items-start gap-3 border border-white/10 bg-black/35 p-4 text-sm">
                <input
                  type="checkbox"
                  checked={statsDisplayConsent}
                  onChange={(e) => {
                    setStatsDisplayConsent(e.target.checked);
                    if (!e.target.checked) setShowStatsPublicly(false);
                  }}
                  className="mt-1 h-4 w-4 accent-[#E10600]"
                />
                <span>
                  <strong className="text-white">Statistics Display Consent:</strong> I consent to displaying my authorised race results and simulator stats when available.
                </span>
              </label>

              <div className="grid gap-3 pt-2 sm:grid-cols-2">
                <label className="flex items-center gap-3 border border-white/10 bg-black/35 p-3.5 text-xs text-white">
                  <input
                    type="checkbox"
                    disabled={!profileDisplayConsent}
                    checked={isPublic}
                    onChange={(e) => setIsPublic(e.target.checked)}
                    className="h-4 w-4 accent-[#E10600]"
                  />
                  <span>List my profile in the Public Drivers Directory</span>
                </label>

                <label className="flex items-center gap-3 border border-white/10 bg-black/35 p-3.5 text-xs text-white">
                  <input
                    type="checkbox"
                    checked={showCountryPublicly}
                    onChange={(e) => setShowCountryPublicly(e.target.checked)}
                    className="h-4 w-4 accent-[#E10600]"
                  />
                  <span>Show Country Code publicly</span>
                </label>

                <label className="flex items-center gap-3 border border-white/10 bg-black/35 p-3.5 text-xs text-white">
                  <input
                    type="checkbox"
                    checked={showRealNamePublicly}
                    onChange={(e) => setShowRealNamePublicly(e.target.checked)}
                    className="h-4 w-4 accent-[#E10600]"
                  />
                  <span>Show Real Name publicly (off by default)</span>
                </label>

                <label className="flex items-center gap-3 border border-white/10 bg-black/35 p-3.5 text-xs text-white">
                  <input
                    type="checkbox"
                    disabled={!statsDisplayConsent}
                    checked={showStatsPublicly}
                    onChange={(e) => setShowStatsPublicly(e.target.checked)}
                    className="h-4 w-4 accent-[#E10600]"
                  />
                  <span>Show Verified Stats publicly</span>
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
              className="inline-flex items-center gap-2 border border-white/15 px-4 py-2.5 font-mono text-xs uppercase tracking-wider text-asrt-text disabled:opacity-40"
            >
              <ArrowLeft className="h-4 w-4" />
              <span>Previous</span>
            </button>

            {step < 5 ? (
              <button
                type="button"
                disabled={saving}
                onClick={() => handleSave(step + 1, false, false)}
                className="asrt-panel-chamfer inline-flex items-center gap-2 bg-asrt-accent px-6 py-3 font-mono text-xs font-semibold uppercase tracking-[0.16em] text-white hover:bg-asrt-accentHover disabled:opacity-50"
              >
                <span>{saving ? "Saving..." : "Save & Continue"}</span>
                <ArrowRight className="h-4 w-4" />
              </button>
            ) : (
              <button
                type="button"
                disabled={saving}
                onClick={() => handleSave(5, true, true)}
                className="asrt-panel-chamfer inline-flex items-center gap-2 bg-asrt-accent px-6 py-3 font-mono text-xs font-semibold uppercase tracking-[0.16em] text-white hover:bg-asrt-accentHover disabled:opacity-50"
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
