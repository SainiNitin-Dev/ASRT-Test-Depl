"use client";

import { useEffect, useState } from "react";
import { ConfirmationDialog } from "@/components/ui/ConfirmationDialog";
import { FieldError, Notice, Skeleton } from "@/components/ui/Feedback";
import { useActionGate } from "@/lib/use-action-gate";
import { DirectoryView, type DirectoryDetailData } from "@/components/public/DirectoryDirectoryClient";
import { adminApi } from "@/lib/admin-api";
import { DraftPreview, ImageField, RevisionTools, button, primary, type Notify } from "./EditorialTools";

type Kind = "partners" | "collaborators" | "sponsors";
type Entry = DirectoryDetailData & { sort_order: number; is_featured: boolean; is_published: boolean };
const blank: Entry = { id:"", slug:"", name:"", tagline:"", description:"", products_services:"", logo_url:"",
  website_url:null, instagram_url:null, youtube_url:null, discord_url:null, category_label:"",
  sort_order:0, is_featured:false, is_published:false };
const categories = { partners:"partner_category", collaborators:"collaborator_type", sponsors:"tier" };

export function DirectoryEditor({ owner, onNotify }: { owner: boolean; onNotify: Notify }) {
  const [kind, setKind] = useState<Kind>("partners");
  const [entries, setEntries] = useState<Entry[]>([]);
  const [item, setItem] = useState(blank);
  const { run, isPending } = useActionGate();
  const busy = isPending("edit");
  const [deleting, setDeleting] = useState(false);
  const [loading, setLoading] = useState(true);
  const [listError, setListError] = useState("");
  const [actionError, setActionError] = useState("");
  const [titleError, setTitleError] = useState("");
  const [revision, setRevision] = useState(0);
  function normalize(data: Record<string, unknown>): Entry {
    return { ...blank, ...data, category_label: String(data.category_label ?? data[categories[kind]] ?? "") };
  }
  useEffect(() => {
    setLoading(true);
    setListError("");
    let current = true;
    adminApi.listDirectory(kind).then(rows => {
      if (current) setEntries(rows.map(normalize));
    }).catch(err => { if (current) setListError(err.message); })
      .finally(() => { if (current) setLoading(false); });
    return () => { current = false; };
  }, [kind, revision]);
  const patch = (data: Partial<Entry>) => setItem(prev => ({...prev, ...data}));
  function save() {
    if (busy) return;
    if ((item.is_published || entries.find(e => e.id === item.id)?.is_published)
      && !window.confirm(item.is_published ? "Publish this approved listing?" : "Remove this listing from the website?")) return;
    void run("edit", async () => {
      setActionError("");
      try {
        const {id, slug, ...values} = item;
        const payload = { ...values, category_or_tier: item.category_label };
        const saved = id ? await adminApi.updateDirectory(kind, id, payload) : await adminApi.createDirectory(kind, payload);
        setItem(normalize(saved));
        setRevision(n => n + 1);
        onNotify("ok", item.is_published ? "Listing published." : "Listing saved as a draft.");
      } catch (e) { setActionError(e instanceof Error ? e.message : "Save failed."); }
    });
  }
  return <section className="space-y-4">
    <h2 className="font-display text-3xl font-semibold">Organisation profiles</h2>
    <div className="flex flex-wrap gap-2">{(Object.keys(categories) as Kind[]).map(k =>
      <button key={k} className={button + (k === kind ? " asrt-current" : "")} type="button" aria-pressed={k === kind}
        disabled={busy} onClick={() => { setEntries([]); setItem(blank); setKind(k); setRevision(n => n + 1); setActionError(""); setTitleError(""); }}>
        <span className="capitalize">{k}</span>
      </button>)}</div>
    {loading && <Skeleton label="Loading listings" rows={1} />}
    {listError && <Notice tone="error">{listError} <button type="button" className="asrt-link" onClick={() => setRevision(n => n + 1)}>Try again</button></Notice>}
    <label className="block text-sm font-medium" htmlFor="studio-organisation">Listing</label>
    <select id="studio-organisation" className="asrt-input" disabled={busy || loading} value={item.id}
      onChange={e => { setItem(entries.find(v => v.id === e.target.value) || blank); setTitleError(""); setActionError(""); }}>
      <option value="">New listing</option>
      {entries.map(v => <option key={v.id} value={v.id}>{v.is_published ? "Published" : "Draft"} · {v.name}</option>)}
    </select>
    <form className="grid gap-4 text-sm" onSubmit={e => { e.preventDefault(); void save(); }}>
      <div className="grid gap-3 sm:grid-cols-2">
        {(["name", "category_label", "tagline", "website_url", "instagram_url", "youtube_url", "discord_url"] as const).map(key =>
          <label key={key} className="capitalize">{key.replaceAll("_"," ")}
            <input className="asrt-input mt-1" type={key.endsWith("_url") ? "url" : "text"} required={key==="name"}
              aria-invalid={key === "name" && Boolean(titleError)}
              aria-describedby={key === "name" && titleError ? "listing-name-error" : undefined}
              onInvalid={key === "name" ? () => setTitleError("Enter a name for the organisation.") : undefined}
              value={item[key] || ""} onChange={e => {
                if (key === "name") setTitleError("");
                patch({ [key]:e.target.value || (key.endsWith("_url") ? null : "") });
              }} />
            {key === "name" && <FieldError id="listing-name-error">{titleError}</FieldError>}
          </label>)}
        <label>Display order<input className="asrt-input mt-1" type="number" value={item.sort_order} onChange={e => patch({sort_order:Number(e.target.value)})} /></label>
      </div>
      <ImageField label="Official logo" value={item.logo_url} change={url => patch({logo_url:url})} onNotify={onNotify} />
      <label>Description<textarea className="asrt-input mt-1" rows={4} value={item.description} onChange={e => patch({description:e.target.value})} /></label>
      <label>Products and services<textarea className="asrt-input mt-1" value={item.products_services} onChange={e => patch({products_services:e.target.value})} /></label>
      {kind === "sponsors" && <>
        <label>Campaign title<input className="asrt-input" value={item.campaign_title || ""} onChange={e => patch({campaign_title:e.target.value})} /></label>
        <label>Campaign description<textarea className="asrt-input" value={item.campaign_description || ""} onChange={e => patch({campaign_description:e.target.value})} /></label>
      </>}
      <DraftPreview><DirectoryView item={item} kind={kind} /></DraftPreview>
      {owner && <RevisionTools key={revision} resource={kind+"-"+(item.id||"new")} content={item}
        restore={v => setItem({...normalize(v as unknown as Record<string, unknown>), id:item.id, slug:item.slug})} onNotify={onNotify} />}
      <div className="flex flex-wrap items-center gap-4">
        <label><input type="checkbox" checked={item.is_featured} onChange={e => patch({is_featured:e.target.checked})} /> Featured</label>
        <label><input type="checkbox" checked={item.is_published} onChange={e => patch({is_published:e.target.checked})} /> Published</label>
        <button type="submit" disabled={busy} aria-busy={busy && !deleting} className={primary}>{busy && !deleting ? "Saving…" : "Save listing"}</button>
        {item.slug && item.is_published && <a className={button} href={"/"+kind+"/"+item.slug} target="_blank" rel="noopener">View live</a>}
        {item.id && owner && <button type="button" className="asrt-button asrt-button--danger" disabled={busy}
          onClick={() => { setActionError(""); setDeleting(true); }}>Delete listing</button>}
      </div>
      {actionError && !deleting && <Notice tone="error">{actionError}</Notice>}
    </form>
    <ConfirmationDialog open={deleting} title="Delete this listing?" confirmLabel="Delete listing" busy={busy}
      onClose={() => setDeleting(false)} onConfirm={() => void run("edit", async () => {
        try {
          await adminApi.deleteDirectory(kind, item.id);
          setDeleting(false);
          setItem(blank);
          setRevision(n => n + 1);
          onNotify("ok", "Listing deleted.");
        } catch (error) { setActionError(error instanceof Error ? error.message : "Delete failed."); }
      })}>
      <p>{item.name} will be removed permanently.</p>
      {actionError && <Notice tone="error" className="mt-3">{actionError}</Notice>}
    </ConfirmationDialog>
  </section>;
}

