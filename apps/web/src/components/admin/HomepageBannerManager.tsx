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
  Upload,
} from "lucide-react";

import { adminApi, type HomepageBannerState } from "@/lib/admin-api";
import { resolveMediaUrl } from "@/lib/api";

interface HomepageBannerManagerProps {
  onNotify: (type: "ok" | "err", text: string) => void;
}

type PreviewViewport = "desktop" | "tablet" | "mobile";

export function HomepageBannerManager({ onNotify }: HomepageBannerManagerProps) {
  const [state, setState] = useState<HomepageBannerState | null>(null);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [viewport, setViewport] = useState<PreviewViewport>("desktop");

  // Local editable draft crop controls
  const [focalX, setFocalX] = useState(50);
  const [focalY, setFocalY] = useState(50);
  const [zoom, setZoom] = useState(1);
  const [overlayOpacity, setOverlayOpacity] = useState(0.6);
  const [altText, setAltText] = useState("ASRT Official Homepage Banner");

  const syncFromState = useCallback((next: HomepageBannerState) => {
    setState(next);
    const active = next.draft || next.published;
    if (active) {
      setFocalX(typeof active.focal_x === "number" ? active.focal_x : 50);
      setFocalY(typeof active.focal_y === "number" ? active.focal_y : 50);
      setZoom(typeof active.zoom === "number" ? active.zoom : 1);
      setOverlayOpacity(
        typeof active.overlay_opacity === "number" ? active.overlay_opacity : 0.6
      );
      setAltText(active.alt_text || "ASRT Official Homepage Banner");
    }
  }, []);

  const loadBannerState = useCallback(async () => {
    try {
      const data = await adminApi.getHomepageBanner();
      syncFromState(data);
    } catch (err) {
      onNotify("err", err instanceof Error ? err.message : "Could not load banner studio.");
    } finally {
      setLoading(false);
    }
  }, [onNotify, syncFromState]);

  useEffect(() => {
    loadBannerState();
  }, [loadBannerState]);

  async function handleUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    setBusy(true);
    try {
      const updated = await adminApi.uploadHomepageBanner(file);
      syncFromState(updated);
      onNotify(
        "ok",
        `Uploaded "${file.name}" as Draft (${updated.draft?.width}×${updated.draft?.height}). Preview & crop before publishing.`
      );
    } catch (err) {
      onNotify("err", err instanceof Error ? err.message : "Banner upload rejected.");
    } finally {
      setBusy(false);
    }
  }

  async function handleSaveDraft() {
    setBusy(true);
    try {
      const updated = await adminApi.updateHomepageBannerDraft({
        focal_x: Math.round(focalX),
        focal_y: Math.round(focalY),
        zoom: Number(zoom.toFixed(2)),
        overlay_opacity: Number(overlayOpacity.toFixed(2)),
        alt_text: altText.trim() || "ASRT Official Homepage Banner",
      });
      syncFromState(updated);
      onNotify("ok", "Draft banner framing & scrim saved (not published yet).");
    } catch (err) {
      onNotify("err", err instanceof Error ? err.message : "Could not save draft crop.");
    } finally {
      setBusy(false);
    }
  }

  async function handlePublish() {
    setBusy(true);
    try {
      // Persist latest slider adjustments to draft first, then publish atomically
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
      onNotify(
        "ok",
        "Homepage banner published live! Previous version retained for safe rollback."
      );
    } catch (err) {
      onNotify("err", err instanceof Error ? err.message : "Publish failed.");
    } finally {
      setBusy(false);
    }
  }

  async function handleUnpublish() {
    setBusy(true);
    try {
      const updated = await adminApi.unpublishHomepageBanner();
      syncFromState(updated);
      onNotify(
        "ok",
        "Homepage banner unpublished. Public homepage reverted cleanly to telemetry stage."
      );
    } catch (err) {
      onNotify("err", err instanceof Error ? err.message : "Unpublish failed.");
    } finally {
      setBusy(false);
    }
  }

  async function handleRollback() {
    setBusy(true);
    try {
      const updated = await adminApi.rollbackHomepageBanner();
      syncFromState(updated);
      onNotify("ok", "Rolled back to previous published homepage banner.");
    } catch (err) {
      onNotify("err", err instanceof Error ? err.message : "Rollback failed.");
    } finally {
      setBusy(false);
    }
  }

  function handleCanvasClick(e: React.MouseEvent<HTMLDivElement>) {
    const rect = e.currentTarget.getBoundingClientRect();
    const xPct = Math.max(0, Math.min(100, ((e.clientX - rect.left) / rect.width) * 100));
    const yPct = Math.max(0, Math.min(100, ((e.clientY - rect.top) / rect.height) * 100));
    setFocalX(Math.round(xPct));
    setFocalY(Math.round(yPct));
  }

  const activePreviewBanner = state?.draft || state?.published || null;

  const viewportFrameClass =
    viewport === "desktop"
      ? "aspect-[16/9] w-full"
      : viewport === "tablet"
        ? "aspect-[4/3] mx-auto max-w-lg w-full"
        : "aspect-[9/16] mx-auto max-w-[270px] w-full";

  if (loading) {
    return (
      <div className="border border-white/10 bg-black/40 p-6 font-mono text-xs uppercase text-asrt-muted">
        Loading Homepage Banner Studio...
      </div>
    );
  }

  return (
    <section
      aria-label="Owner Homepage Banner Studio"
      className="asrt-panel space-y-6 p-6"
    >
      <div className="flex flex-wrap items-start justify-between gap-4 border-b border-white/10 pb-5">
        <div>
          <p className="inline-flex items-center gap-2 font-mono text-[10px] uppercase tracking-[0.24em] text-asrt-goldLight">
            <ImageIcon className="h-3.5 w-3.5 text-asrt-gold" />
            <span>Owner Banner Studio</span>
          </p>
          <h3 className="mt-1.5 font-display text-3xl font-bold uppercase text-white">
            Homepage Hero Banner Manager
          </h3>
          <p className="mt-1 max-w-2xl text-xs leading-relaxed text-asrt-muted">
            Upload a validated banner (PNG, JPEG, or WebP · min 640×240 · max 8 MB), crop &amp;
            position focal framing, preview across Desktop / Tablet / Mobile, then publish or
            rollback safely. Drafts are never shown publicly.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <label className="asrt-panel-chamfer inline-flex cursor-pointer items-center gap-2 bg-asrt-accent px-4 py-2.5 font-mono text-[11px] font-semibold uppercase tracking-wider text-white transition-colors hover:bg-asrt-accentHover">
            <Upload className="h-3.5 w-3.5" />
            <span>{busy ? "Working..." : activePreviewBanner ? "Upload Replacement" : "Upload Banner"}</span>
            <input
              type="file"
              accept="image/png,image/jpeg,image/webp"
              disabled={busy}
              onChange={handleUpload}
              className="sr-only"
              aria-label="Upload homepage banner image"
            />
          </label>
          <button
            type="button"
            onClick={loadBannerState}
            disabled={busy}
            className="inline-flex items-center gap-1.5 border border-white/15 px-3 py-2.5 font-mono text-[10px] uppercase text-asrt-muted hover:border-asrt-gold/50 hover:text-white"
          >
            <RefreshCw className="h-3.5 w-3.5" />
            <span>Refresh</span>
          </button>
        </div>
      </div>

      {/* Live Status Strip */}
      <div className="grid gap-3 sm:grid-cols-3">
        <div className="border border-white/10 bg-black/45 p-3.5">
          <p className="font-mono text-[10px] uppercase tracking-wider text-asrt-muted">
            Public Live Banner
          </p>
          <p className="mt-1 font-mono text-xs font-semibold text-white">
            {state?.published ? (
              <span className="text-emerald-300">
                Published · {state.published.width}×{state.published.height}
              </span>
            ) : (
              <span className="text-asrt-muted">None (Telemetry Canvas Active)</span>
            )}
          </p>
        </div>
        <div className="border border-white/10 bg-black/45 p-3.5">
          <p className="font-mono text-[10px] uppercase tracking-wider text-asrt-muted">
            Draft Staging
          </p>
          <p className="mt-1 font-mono text-xs font-semibold text-white">
            {state?.draft ? (
              <span className="text-asrt-goldLight">
                {state.has_unpublished_changes ? "Unpublished Draft Ready" : "Synced With Live"}
              </span>
            ) : (
              <span className="text-asrt-muted">No Draft Uploaded</span>
            )}
          </p>
        </div>
        <div className="border border-white/10 bg-black/45 p-3.5">
          <p className="font-mono text-[10px] uppercase tracking-wider text-asrt-muted">
            Safe Rollback Snapshot
          </p>
          <p className="mt-1 font-mono text-xs font-semibold text-white">
            {state?.can_rollback && state.previous_published ? (
              <span className="text-asrt-goldLight">
                Available ({state.previous_published.original_filename})
              </span>
            ) : (
              <span className="text-asrt-muted">Not Yet Created</span>
            )}
          </p>
        </div>
      </div>

      {activePreviewBanner ? (
        <div className="grid gap-6 lg:grid-cols-12">
          {/* Interactive Responsive Preview Stage */}
          <div className="space-y-3 lg:col-span-8">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="inline-flex items-center gap-1.5 font-mono text-[10px] uppercase tracking-wider text-asrt-goldLight">
                <Crosshair className="h-3.5 w-3.5" />
                <span>Click preview to reposition focal point ({focalX}%, {focalY}%)</span>
              </div>
              <div
                role="tablist"
                aria-label="Banner preview viewport"
                className="inline-flex border border-white/12 bg-black/60 p-0.5"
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
                      role="tab"
                      aria-selected={active}
                      onClick={() => setViewport(vp.key)}
                      className={`inline-flex items-center gap-1.5 px-3 py-1.5 font-mono text-[10px] uppercase transition-colors ${
                        active
                          ? "bg-asrt-gold/20 text-asrt-goldLight"
                          : "text-asrt-muted hover:text-white"
                      }`}
                    >
                      <Icon className="h-3 w-3" />
                      <span>{vp.label}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="border border-white/12 bg-[#050608] p-4">
              <div
                onClick={handleCanvasClick}
                className={`relative cursor-crosshair overflow-hidden border border-white/15 bg-black ${viewportFrameClass}`}
              >
                <img
                  src={resolveMediaUrl(activePreviewBanner.image_url)}
                  alt={altText}
                  style={{
                    objectPosition: `${focalX}% ${focalY}%`,
                    transform: `scale(${zoom})`,
                  }}
                  className="h-full w-full object-cover"
                />
                <div
                  className="pointer-events-none absolute inset-0 bg-[#07080A]"
                  style={{ opacity: overlayOpacity }}
                />

                {/* Focal Reticle */}
                <span
                  aria-hidden="true"
                  style={{ left: `${focalX}%`, top: `${focalY}%` }}
                  className="pointer-events-none absolute h-5 w-5 -translate-x-1/2 -translate-y-1/2 rounded-full border border-asrt-gold bg-asrt-gold/20 shadow"
                />

                {/* Exact Centered Headline Overlay Simulation */}
                <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center px-4 text-center">
                  <span className="font-mono text-[8px] uppercase tracking-[0.26em] text-asrt-goldLight">
                    ASRT.co · PREVIEW ({viewport.toUpperCase()})
                  </span>
                  <p
                    className={`mt-1.5 font-display font-extrabold uppercase leading-[0.94] text-white ${
                      viewport === "mobile" ? "text-2xl" : "text-3xl sm:text-4xl"
                    }`}
                  >
                    ONE TEAM, ONE TERRITORY
                  </p>
                  <p className="mt-1.5 text-[11px] text-asrt-text/85">
                    Engineered for the grid. Built for the racers.
                  </p>
                </div>
              </div>
            </div>
          </div>

          {/* Crop, Scrim & Publishing Controls */}
          <div className="flex flex-col justify-between space-y-4 border border-white/10 bg-black/45 p-5 lg:col-span-4">
            <div className="space-y-4">
              <p className="font-mono text-[10px] uppercase tracking-[0.2em] text-asrt-goldLight">
                Crop &amp; Presentation Controls
              </p>

              <div>
                <div className="flex justify-between font-mono text-[10px] uppercase text-asrt-muted">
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
                  className="mt-1.5 w-full accent-[#C9A45C]"
                />
              </div>

              <div>
                <div className="flex justify-between font-mono text-[10px] uppercase text-asrt-muted">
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
                  className="mt-1.5 w-full accent-[#C9A45C]"
                />
              </div>

              <div>
                <div className="flex justify-between font-mono text-[10px] uppercase text-asrt-muted">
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
                  className="mt-1.5 w-full accent-[#C9A45C]"
                />
              </div>

              <div>
                <div className="flex justify-between font-mono text-[10px] uppercase text-asrt-muted">
                  <span>Readability Scrim</span>
                  <span className="text-white">{Math.round(overlayOpacity * 100)}%</span>
                </div>
                <input
                  type="range"
                  min={0.25}
                  max={0.85}
                  step={0.05}
                  value={overlayOpacity}
                  onChange={(e) => setOverlayOpacity(Number(e.target.value))}
                  aria-label="Banner dark overlay scrim"
                  className="mt-1.5 w-full accent-[#C9A45C]"
                />
              </div>

              <div>
                <label className="block font-mono text-[10px] uppercase text-asrt-muted">
                  Banner Alt Text
                </label>
                <input
                  type="text"
                  value={altText}
                  onChange={(e) => setAltText(e.target.value)}
                  className="asrt-input mt-1.5 text-xs"
                  placeholder="Describe the motorsport banner image"
                />
              </div>
            </div>

            <div className="space-y-2 border-t border-white/10 pt-4">
              {state?.draft && (
                <>
                  <button
                    type="button"
                    disabled={busy}
                    onClick={handleSaveDraft}
                    className="flex w-full items-center justify-center gap-2 border border-asrt-gold/50 bg-asrt-gold/12 px-4 py-2.5 font-mono text-[11px] font-semibold uppercase tracking-wider text-asrt-goldLight transition-colors hover:bg-asrt-gold/22 disabled:opacity-50"
                  >
                    <Save className="h-3.5 w-3.5" />
                    <span>Save Draft Crop</span>
                  </button>

                  <button
                    type="button"
                    disabled={busy}
                    onClick={handlePublish}
                    className="asrt-panel-chamfer flex w-full items-center justify-center gap-2 bg-asrt-accent px-4 py-2.5 font-mono text-[11px] font-semibold uppercase tracking-wider text-white transition-colors hover:bg-asrt-accentHover disabled:opacity-50"
                  >
                    <CheckCircle2 className="h-3.5 w-3.5" />
                    <span>Publish Banner Live</span>
                  </button>
                </>
              )}

              {state?.published && (
                <button
                  type="button"
                  disabled={busy}
                  onClick={handleUnpublish}
                  className="flex w-full items-center justify-center gap-2 border border-white/15 bg-black/50 px-4 py-2 font-mono text-[10px] uppercase tracking-wider text-asrt-muted transition-colors hover:border-red-400/50 hover:text-red-300 disabled:opacity-50"
                >
                  <EyeOff className="h-3.5 w-3.5" />
                  <span>Unpublish Live Banner</span>
                </button>
              )}

              {state?.can_rollback && (
                <button
                  type="button"
                  disabled={busy}
                  onClick={handleRollback}
                  className="flex w-full items-center justify-center gap-2 border border-amber-400/40 bg-amber-500/10 px-4 py-2 font-mono text-[10px] uppercase tracking-wider text-amber-200 transition-colors hover:bg-amber-500/20 disabled:opacity-50"
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                  <span>Rollback Previous Banner</span>
                </button>
              )}
            </div>
          </div>
        </div>
      ) : (
        <div className="border border-dashed border-white/15 bg-black/40 p-10 text-center">
          <ImageIcon className="mx-auto h-9 w-9 text-asrt-gold" />
          <p className="mt-3 font-display text-2xl font-bold uppercase text-white">
            No Custom Homepage Banner Uploaded Yet
          </p>
          <p className="mx-auto mt-1.5 max-w-lg text-xs text-asrt-muted">
            The public homepage currently displays the default obsidian motorsport telemetry stage.
            Upload a high-resolution PNG, JPEG, or WebP image (min 640×240) to stage, crop, preview
            across devices, and publish when ready.
          </p>
        </div>
      )}
    </section>
  );
}
