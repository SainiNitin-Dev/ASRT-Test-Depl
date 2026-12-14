"use client";

import React, { useCallback, useEffect, useState } from "react";
import {
  CheckCircle2,
  Crosshair,
  EyeOff,
  Image as ImageIcon,
  Monitor,
  RefreshCw,
  RotateCcw,
  Save,
  Smartphone,
  Tablet,
  Trash2,
  Upload,
} from "lucide-react";

import { ConfirmationDialog } from "@/components/ui/ConfirmationDialog";
import { Notice, Skeleton, StatePanel } from "@/components/ui/Feedback";
import { useActionGate } from "@/lib/use-action-gate";
import { HeroSection } from "@/components/home/HeroSection";
import { adminApi, type HomepageBannerState } from "@/lib/admin-api";

interface HomepageBannerManagerProps {
  onNotify: (type: "ok" | "err", text: string) => void;
}

type PreviewViewport = "desktop" | "tablet" | "mobile";

async function readHomepageHero() {
  const page = await adminApi.getHomepageEditorData();
  const hero = page.sections.find((section) => section.section_type === "cinematic_hero");
  if (!hero) throw new Error("Homepage hero section was not found.");
  return hero;
}

export function HomepageBannerManager({ onNotify }: HomepageBannerManagerProps) {
  const [state, setState] = useState<HomepageBannerState | null>(null);
  const [heroContentJson, setHeroContentJson] = useState<Record<string, unknown> | null>(null);
  const [loading, setLoading] = useState(true);
  const { run, isPending } = useActionGate();
  const busy = isPending("banner");
  const [loadError, setLoadError] = useState("");
  const [confirmClear, setConfirmClear] = useState(false);
  const [removeError, setRemoveError] = useState("");
  const [viewport, setViewport] = useState<PreviewViewport>("desktop");

  // Local editable draft crop controls
  const [focalX, setFocalX] = useState(65);
  const [focalY, setFocalY] = useState(54);
  const [zoom, setZoom] = useState(1);
  const [overlayOpacity, setOverlayOpacity] = useState(0.45);
  const [altText, setAltText] = useState("ASRT Official Homepage Banner");

  const syncFromState = useCallback((next: HomepageBannerState) => {
    setState(next);
    const active = next.draft || next.published;
    if (active) {
      setFocalX(typeof active.focal_x === "number" ? active.focal_x : 50);
      setFocalY(typeof active.focal_y === "number" ? active.focal_y : 50);
      setZoom(typeof active.zoom === "number" ? active.zoom : 1);
      setOverlayOpacity(
        typeof active.overlay_opacity === "number" ? active.overlay_opacity : 0.45
      );
      setAltText(active.alt_text || "ASRT Official Homepage Banner");
    }
  }, []);

  const loadBannerState = useCallback(async () => {
    setLoadError("");
    try {
      const [data, hero] = await Promise.all([
        adminApi.getHomepageBanner(),
        readHomepageHero(),
      ]);
      syncFromState(data);
      setHeroContentJson(hero.content_json);
    } catch (err) {
      setLoadError(err instanceof Error ? err.message : "Could not load Banner Studio.");
    } finally {
      setLoading(false);
    }
  }, [syncFromState]);

  useEffect(() => {
    loadBannerState();
  }, [loadBannerState]);

  async function handleDesktopUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    await run("banner", async () => {
      try {
        const updated = await adminApi.uploadHomepageBanner(file);
        syncFromState(updated);
        onNotify(
          "ok",
          `Uploaded desktop hero "${file.name}" as Draft (${updated.draft?.width}×${updated.draft?.height}). Preview & crop before publishing.`
        );
      } catch (err) {
      onNotify("err", err instanceof Error ? err.message : "Hero image upload rejected.");
      }
    });
  }

  async function saveMobileImage(imageUrl: string) {
    const hero = await readHomepageHero();
    const content = { ...hero.content_json, hero_mobile_image_url: imageUrl };
    await adminApi.updateCmsSection(hero.id, { content_json: content });
    setHeroContentJson(content);
  }

  async function handleMobileUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file || !heroContentJson) return;
    await run("banner", async () => {
      try {
        const uploaded = await adminApi.uploadMedia(file, "banners", "ASRT Mobile Hero Banner");
        await saveMobileImage(uploaded.public_url);
        setViewport("mobile");
        onNotify("ok", `Uploaded dedicated mobile hero image "${file.name}".`);
      } catch (err) {
      onNotify("err", err instanceof Error ? err.message : "Mobile hero upload failed.");
      }
    });
  }

  async function handleClearMobileImage() {
    if (!heroContentJson) return;
    await run("banner", async () => {
      setRemoveError("");
      try {
        await saveMobileImage("");
        setConfirmClear(false);
        onNotify("ok", "Cleared custom mobile hero image (mobile now uses desktop image).");
      } catch (err) {
        setRemoveError(err instanceof Error ? err.message : "Could not clear mobile image.");
      }
    });
  }

  async function handleSaveDraft() {
    await run("banner", async () => {
      try {
        const updated = await adminApi.updateHomepageBannerDraft({
          focal_x: Math.round(focalX),
          focal_y: Math.round(focalY),
          zoom: Number(zoom.toFixed(2)),
          overlay_opacity: Number(overlayOpacity.toFixed(2)),
          alt_text: altText.trim() || "ASRT Official Homepage Banner",
        });
        syncFromState(updated);
        onNotify("ok", "Draft hero framing & overlay saved (not published yet).");
      } catch (err) {
      onNotify("err", err instanceof Error ? err.message : "Could not save draft crop.");
      }
    });
  }

  async function handlePublish() {
    await run("banner", async () => {
      try {
        if (state?.draft) {
          await adminApi.updateHomepageBannerDraft({
            focal_x: Math.round(focalX),
            focal_y: Math.round(focalY),
            zoom: Number(zoom.toFixed(2)),
            overlay_opacity: Number(overlayOpacity.toFixed(2)),
            alt_text: altText.trim() || "ASRT Official Homepage Banner",
          });
        }
        const updated = await adminApi.publishHomepageBanner();
        syncFromState(updated);
        await loadBannerState();
        onNotify("ok", "Hero background published live! Previous version retained for safe rollback.");
      } catch (err) {
      onNotify("err", err instanceof Error ? err.message : "Publish failed.");
      }
    });
  }

  async function handleUnpublish() {
    await run("banner", async () => {
      try {
        const updated = await adminApi.unpublishHomepageBanner();
        syncFromState(updated);
        await loadBannerState();
        onNotify("ok", "Custom hero unpublished. Public homepage restored to built-in GT3 hero.");
      } catch (err) {
      onNotify("err", err instanceof Error ? err.message : "Unpublish failed.");
      }
    });
  }

  async function handleRollback() {
    await run("banner", async () => {
      try {
        const updated = await adminApi.rollbackHomepageBanner();
        syncFromState(updated);
        await loadBannerState();
        onNotify("ok", "Restored previous published hero background.");
      } catch (err) {
      onNotify("err", err instanceof Error ? err.message : "Rollback failed.");
      }
    });
  }

  const activeBanner = state?.draft || state?.published || null;
  const canRollback = Boolean(state?.can_rollback || state?.previous_published?.image_url);
  const mobileOverrideUrl =
    typeof heroContentJson?.hero_mobile_image_url === "string" ? heroContentJson.hero_mobile_image_url : "";
  const previewMobileOverride =
    mobileOverrideUrl !== state?.published?.image_url ? mobileOverrideUrl : "";

  const viewportFrameClass =
    viewport === "desktop"
      ? "aspect-[16/9] w-full"
      : viewport === "tablet"
        ? "aspect-[4/3] mx-auto max-w-lg w-full"
        : "aspect-[9/16] mx-auto max-w-[270px] w-full";

  if (loading) return <Skeleton label="Loading Banner Studio" rows={2} />;
  if (!state && loadError) return (
    <StatePanel title="Could not load Banner Studio" tone="error"
      action={<button type="button" className="asrt-button asrt-button--secondary"
        onClick={() => { setLoading(true); void loadBannerState(); }}>Try again</button>}>
      {loadError}
    </StatePanel>
  );

  return (
    <section
      aria-label="Owner Hero Visual Studio"
      className="asrt-panel space-y-6 p-6"
    >
      <div className="flex flex-wrap items-start justify-between gap-4 border-b border-white/10 pb-5">
        <div>
          <p className="inline-flex items-center gap-2 text-xs text-asrt-goldLight">
            <ImageIcon className="h-3.5 w-3.5 text-asrt-gold" />
            <span>Homepage appearance</span>
          </p>
          <h3 className="mt-1.5 font-display text-3xl font-semibold text-white">
            Banner Studio
          </h3>
          <p className="mt-1 max-w-2xl text-xs leading-relaxed text-asrt-muted">
            Upload a validated desktop hero photo (PNG/JPEG/WebP · min 640×240) and an optional
            separate mobile crop image, click to reposition focal point, adjust dark overlay
            strength, preview across devices, and publish or restore previous versions safely.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <label className="asrt-button asrt-button--primary cursor-pointer focus-within:outline focus-within:outline-2 focus-within:outline-offset-2 focus-within:outline-white">
            <Upload className="h-3.5 w-3.5" />
            <span>{busy ? "Working…" : "Upload Desktop Hero"}</span>
            <input
              type="file"
              accept="image/png,image/jpeg,image/webp"
              disabled={busy}
              onChange={handleDesktopUpload}
              className="sr-only"
              aria-label="Upload homepage banner image"
            />
          </label>

          <label className="asrt-button asrt-button--secondary cursor-pointer focus-within:outline focus-within:outline-2 focus-within:outline-offset-2 focus-within:outline-white">
            <Smartphone className="h-3.5 w-3.5" />
            <span>{previewMobileOverride ? "Replace Mobile Hero" : "Upload Mobile Hero"}</span>
            <input
              type="file"
              accept="image/png,image/jpeg,image/webp"
              disabled={busy || !heroContentJson}
              onChange={handleMobileUpload}
              className="sr-only"
              aria-label="Upload optional separate mobile hero image"
            />
          </label>

          {previewMobileOverride && (
            <button
              type="button"
              disabled={busy}
              onClick={() => { setRemoveError(""); setConfirmClear(true); }}
              title="Remove custom mobile hero image"
              className="asrt-button asrt-button--secondary"
            >
              <Trash2 className="h-3.5 w-3.5" />
              <span>Clear Mobile</span>
            </button>
          )}

          <button
            type="button"
            onClick={() => void run("banner", loadBannerState)}
            disabled={busy}
            aria-label="Reload Banner Studio"
            className="asrt-button asrt-button--secondary"
          >
            <RefreshCw className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>

      {loadError && <StatePanel title="Banner status is unavailable" tone="error"
        action={<button type="button" disabled={busy} className="asrt-button asrt-button--secondary"
          onClick={() => void run("banner", loadBannerState)}>{busy ? "Reloading…" : "Try again"}</button>}>
        {loadError}
      </StatePanel>}
      <ConfirmationDialog open={confirmClear} title="Remove the mobile banner?" confirmLabel="Remove mobile banner"
        onClose={() => setConfirmClear(false)} onConfirm={handleClearMobileImage} busy={busy}>
        The homepage will show the desktop image on mobile after you remove this override.
        {removeError && <Notice tone="error" className="mt-3">{removeError}</Notice>}
      </ConfirmationDialog>
      <div className="grid gap-3 sm:grid-cols-3">
        <div className="border border-white/10 bg-asrt-bg p-3.5 rounded-xl">
          <p className="text-xs text-asrt-muted">
            Public Live Hero
          </p>
          <p className="mt-1 text-xs font-semibold text-white">
            {state?.published ? (
              <span className="text-emerald-300">
                Custom Published · {state.published.width}×{state.published.height}
              </span>
            ) : (
              <span className="text-asrt-goldLight">Built-In GT3 + Driver Hero Active</span>
            )}
          </p>
        </div>
        <div className="border border-white/10 bg-asrt-bg p-3.5 rounded-xl">
          <p className="text-xs text-asrt-muted">
            Draft &amp; Mobile Override
          </p>
          <p className="mt-1 text-xs font-semibold text-white">
            {state?.draft ? (
              <span className="text-asrt-goldLight">Draft Staged</span>
            ) : (
              <span className="text-asrt-muted">No Custom Draft</span>
            )}
            {" · "}
            <span className={previewMobileOverride ? "text-emerald-300" : "text-asrt-muted"}>
              {previewMobileOverride ? "Mobile Image Set" : "Mobile Uses Desktop"}
            </span>
          </p>
        </div>
        <div className="border border-white/10 bg-asrt-bg p-3.5 rounded-xl">
          <p className="text-xs text-asrt-muted">
            Safe Rollback Snapshot
          </p>
          <p className="mt-1 text-xs font-semibold text-white">
            {canRollback && state?.previous_published ? (
              <span className="text-asrt-goldLight">
                Available ({state.previous_published.original_filename})
              </span>
            ) : (
              <span className="text-asrt-muted">Not Yet Created</span>
            )}
          </p>
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-12">
        {/* Interactive Responsive Preview Stage */}
        <div className="space-y-3 lg:col-span-8">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="inline-flex items-center gap-1.5 text-xs text-asrt-goldLight">
              <Crosshair className="h-3.5 w-3.5" />
              <span>Set the focal point on the image or with the sliders ({focalX}%, {focalY}%)</span>
            </div>
            <div
              role="group"
              aria-label="Banner preview viewport"
              className="inline-flex flex-wrap gap-1 rounded-xl border border-white/10 bg-asrt-bg p-1"
            >
              {(
                [
                  { key: "desktop", label: "Desktop", icon: Monitor },
                  { key: "tablet", label: "Tablet", icon: Tablet },
                  { key: "mobile", label: "Mobile", icon: Smartphone },
                ] as const
              ).map((vp) => {
                const Icon = vp.icon;
                const active = viewport === vp.key;
                return (
                  <button
                    key={vp.key}
                    type="button"
                    aria-pressed={active}
                    aria-controls="homepage-hero-device-preview"
                    onClick={() => setViewport(vp.key)}
                    className={"asrt-button asrt-button--quiet" + (active ? " asrt-current" : "")}
                  >
                    <Icon className="h-3 w-3" />
                    <span>{vp.label}</span>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="border border-white/12 bg-asrt-bg p-4 rounded-xl">
            <div
              id="homepage-hero-device-preview"
              role="region"
              aria-label={`${viewport} homepage hero preview`}
              className={`relative overflow-hidden border border-white/15 bg-black ${viewportFrameClass}`}
            >
              <div className="absolute inset-0 [container-type:inline-size]">
                <HeroSection
                  section={{
                    content_json: {
                      ...heroContentJson,
                      hero_mobile_image_url: previewMobileOverride,
                    },
                  }}
                  preview={{
                    viewport,
                    onSetFocalPoint: (x, y) => { setFocalX(x); setFocalY(y); },
                    banner: {
                      image_url: activeBanner?.image_url,
                      focal_x: focalX,
                      focal_y: focalY,
                      zoom,
                      overlay_opacity: overlayOpacity,
                      alt_text: altText,
                    },
                  }}
                />
              </div>
            </div>
          </div>
        </div>

        {/* Framing, Overlay & Publish Controls */}
        <div className="flex flex-col justify-between space-y-4 border border-white/10 bg-asrt-bg p-5 lg:col-span-4 rounded-xl">
          <div className="space-y-4">
            <p className="text-xs text-asrt-goldLight">
              Position, Crop &amp; Overlay Controls
            </p>

            <div>
              <div className="flex justify-between text-xs text-asrt-muted">
                <span>Horizontal Focus</span>
                <span className="text-white">{focalX}%</span>
              </div>
              <input
                type="range"
                min={0}
                max={100}
                value={focalX}
                onChange={(e) => setFocalX(Number(e.target.value))}
                aria-label="Banner horizontal focal point"
                className="mt-1.5 w-full accent-asrt-text"
              />
            </div>

            <div>
              <div className="flex justify-between text-xs text-asrt-muted">
                <span>Vertical Focus</span>
                <span className="text-white">{focalY}%</span>
              </div>
              <input
                type="range"
                min={0}
                max={100}
                value={focalY}
                onChange={(e) => setFocalY(Number(e.target.value))}
                aria-label="Banner vertical focal point"
                className="mt-1.5 w-full accent-asrt-text"
              />
            </div>

            <div>
              <div className="flex justify-between text-xs text-asrt-muted">
                <span>Crop Zoom</span>
                <span className="text-white">{zoom.toFixed(2)}×</span>
              </div>
              <input
                type="range"
                min={1}
                max={2}
                step={0.05}
                value={zoom}
                onChange={(e) => setZoom(Number(e.target.value))}
                aria-label="Banner crop zoom"
                className="mt-1.5 w-full accent-asrt-text"
              />
            </div>

            <div>
              <div className="flex justify-between text-xs text-asrt-muted">
                <span>Dark Overlay Strength</span>
                <span className="text-white">{Math.round(overlayOpacity * 100)}%</span>
              </div>
              <input
                type="range"
                min={0.2}
                max={0.85}
                step={0.05}
                value={overlayOpacity}
                onChange={(e) => setOverlayOpacity(Number(e.target.value))}
                aria-label="Banner dark overlay scrim"
                className="mt-1.5 w-full accent-asrt-text"
              />
            </div>

            <div>
              <label className="block text-xs text-asrt-muted">
                Image Alt Text
              </label>
              <input
                type="text"
                value={altText}
                onChange={(e) => setAltText(e.target.value)}
                className="asrt-input mt-1.5"
                placeholder="Describe the motorsport hero image"
              />
            </div>
          </div>

          <div className="space-y-2 border-t border-white/10 pt-4">
            {state?.draft ? (
              <>
                <button
                  type="button"
                  disabled={busy}
                  onClick={handleSaveDraft}
                  className="asrt-button asrt-button--secondary w-full"
                >
                  <Save className="h-3.5 w-3.5" />
                  <span>Save Draft</span>
                </button>

                <button
                  type="button"
                  disabled={busy}
                  onClick={handlePublish}
                  className="asrt-button asrt-button--primary w-full"
                >
                  <CheckCircle2 className="h-3.5 w-3.5" />
                  <span>Publish Hero Live</span>
                </button>
              </>
            ) : (
              <p className="text-xs leading-relaxed text-asrt-muted">
                Upload a desktop image above to stage a custom draft, adjust focal framing, and
                publish live.
              </p>
            )}

            {state?.published && (
              <button
                type="button"
                disabled={busy}
                onClick={handleUnpublish}
                className="asrt-button asrt-button--secondary w-full"
              >
                <EyeOff className="h-3.5 w-3.5" />
                <span>Unpublish Custom Hero</span>
              </button>
            )}

            {canRollback && (
              <button
                type="button"
                disabled={busy}
                onClick={handleRollback}
                className="asrt-button asrt-button--secondary w-full"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                <span>Restore Previous Version</span>
              </button>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
