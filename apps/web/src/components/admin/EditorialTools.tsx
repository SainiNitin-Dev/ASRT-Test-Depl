"use client";

import { useEffect, useState, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { adminApi, adminRequest } from "@/lib/admin-api";
import { resolveMediaUrl } from "@/lib/api";
import { Notice, Skeleton } from "@/components/ui/Feedback";
import { useActionGate } from "@/lib/use-action-gate";

export type Notify = (type: "ok" | "err", text: string) => void;
export const button = "asrt-button asrt-button--secondary";
export const primary = "asrt-button asrt-button--primary";

const sizes = { Desktop: 1366, Tablet: 768, Mobile: 390 };

export function DraftPreview({ children }: { children: ReactNode }) {
  const [mode, setMode] = useState<keyof typeof sizes>("Desktop");
  const [doc, setDoc] = useState<Document | null>(null);
  const [container, setContainer] = useState<HTMLDivElement | null>(null);
  const [available, setAvailable] = useState(0);
  const [open, setOpen] = useState(false);
  const scale = Math.min(1, available / sizes[mode]);
  useEffect(() => {
    if (!container) return;
    const observer = new ResizeObserver(([entry]) => setAvailable(entry.contentRect.width));
    observer.observe(container);
    return () => observer.disconnect();
  }, [container]);

  return (
    <details className="min-w-0 border border-white/15 bg-asrt-bg p-3 rounded-xl"
      onToggle={e => {
        setOpen(e.currentTarget.open);
        if (!e.currentTarget.open) setDoc(null);
      }}>
      <summary className="cursor-pointer text-sm text-asrt-goldLight">Preview current draft</summary>
      <div className="my-3 flex flex-wrap gap-2" role="group" aria-label="Preview viewport">
        {(Object.keys(sizes) as (keyof typeof sizes)[]).map(name => (
          <button key={name} type="button" aria-pressed={name === mode}
            className={button + (mode === name ? " asrt-current" : "")} onClick={() => setMode(name)}>
            {name} · {sizes[name]}
          </button>
        ))}
      </div>
      <div ref={setContainer} className="relative overflow-hidden" style={{ height: open ? 590 : 0 }}>
        {open && (
          <iframe title="Read-only draft" sandbox="allow-same-origin" srcDoc="<!doctype html><html lang='en'><head></head><body></body></html>"
            onLoad={e => {
              const frame = e.currentTarget.contentDocument;
              if (!frame) return;
              frame.documentElement.className = document.documentElement.className;
              frame.documentElement.style.cssText = document.documentElement.style.cssText;
              frame.body.className = document.body.className;
              frame.body.style.cssText = document.body.style.cssText;
              document.querySelectorAll("link[rel=stylesheet], style").forEach(node => frame.head.append(node.cloneNode(true)));
              const css = frame.createElement("style");
              css.textContent = "body {margin:0} [style*='opacity: 0;'] {opacity:1 !important}";
              frame.head.append(css);
              setDoc(frame);
            }}
            style={{ width: sizes[mode], height: 590 / (scale || 1), transformOrigin: "top left",
              transform: "scale(" + scale + ")", marginLeft: Math.max(0, (available - sizes[mode]) / 2) }}
          />
        )}
        {open && doc && createPortal(<div inert>{children}</div>, doc.body)}
      </div>
    </details>
  );
}

type Revision<T> = { id: string; stage: string; saved_at: string; content: T };

export function RevisionTools<T>({ resource, content, restore, onNotify }: {
  resource: string; content: T; restore: (item: T) => void; onNotify: Notify;
}) {
  const [items, setItems] = useState<Revision<T>[]>([]);
  const { run, isPending } = useActionGate();
  const busy = isPending("save");
  const [historyError, setHistoryError] = useState("");
  const [loading, setLoading] = useState(true);
  const [refresh, setRefresh] = useState(0);
  useEffect(() => {
    const controller = new AbortController();
    setItems([]);
    setHistoryError("");
    setLoading(true);
    adminRequest<Revision<T>[]>("/admin/studio/history?resource=" + encodeURIComponent(resource), { signal: controller.signal })
      .then(values => { if (!controller.signal.aborted) setItems(values); })
      .catch(error => { if (!controller.signal.aborted) setHistoryError(error.message); })
      .finally(() => { if (!controller.signal.aborted) setLoading(false); });
    return () => controller.abort();
  }, [resource, refresh]);

  function save() {
    void run("save", async () => {
      try {
        await adminRequest("/admin/studio/draft?resource=" + encodeURIComponent(resource),
          { method: "POST", body: JSON.stringify(content) });
        setRefresh(n => n + 1);
        onNotify("ok", "Private draft saved. Published content is unchanged.");
      } catch (e) {
      onNotify("err", e instanceof Error ? e.message : "Could not save draft.");
      }
    });
  }

  return <div className="grid gap-2">
    <div className="flex flex-wrap gap-2">
      <button type="button" className={button} disabled={busy} onClick={save} aria-busy={busy}>{busy ? "Saving draft…" : "Save private draft"}</button>
      <select aria-label="Load a draft or previous version" className="asrt-input w-auto max-w-full" disabled={loading || Boolean(historyError)}
      value="" onChange={e => {
        const item = items.find(v => v.id === e.target.value);
        if (item && window.confirm("Load this version into the editor? Unsaved changes will be replaced.")) {
          restore(item.content);
          onNotify("ok", "Version loaded. Check the preview and publish to apply it.");
        }
      }}>
      <option value="">{loading ? "Loading revisions…" : "Drafts and previous versions (" + items.length + ")"}</option>
      {items.map(item => <option key={item.id} value={item.id}>
        {item.stage === "draft" ? "Draft" : "Previous"} · {new Date(item.saved_at).toLocaleString()}
      </option>)}
      </select>
    </div>
    {loading && <Skeleton label="Loading revisions" rows={1} />}
    {historyError && <Notice tone="error">{historyError} <button type="button" className="asrt-link" onClick={() => setRefresh(n => n + 1)}>Try again</button></Notice>}
  </div>;
}

export function ImageField({ label, value, change, onNotify }: {
  label: string; value: string; change: (url: string) => void; onNotify: Notify;
}) {
  const { run, isPending } = useActionGate();
  const busy = isPending("upload");
  return <div className="space-y-2">
    <label className="block text-sm">{label}
      <input className="asrt-input mt-1" value={value} maxLength={512} placeholder="Library path or HTTPS image URL"
        onChange={e => change(e.target.value)} />
    </label>
    <div className="flex flex-wrap items-center gap-2">
      {value && /^(https:\/\/|\/images\/|\/api\/v1\/public\/media\/)/.test(value) &&
        <img src={resolveMediaUrl(value)} alt="" className="h-12 w-20 object-contain" />}
      <input aria-label={"Upload " + label} type="file" disabled={busy}
        className="max-w-full text-xs file:mr-2 file:bg-white/10 file:p-2 file:text-white"
        accept="image/png,image/jpeg,image/webp"
        onChange={async e => {
          const file = e.target.files?.[0];
          e.target.value = "";
          if (!file) return;
          await run("upload", async () => {
            try {
              change((await adminApi.uploadMedia(file, "cms", label)).public_url);
              onNotify("ok", label + " uploaded.");
            } catch (error) { onNotify("err", error instanceof Error ? error.message : "Upload failed."); }
          });
        }} />
      {busy && <span role="status">Uploading…</span>}
    </div>
  </div>;
}

