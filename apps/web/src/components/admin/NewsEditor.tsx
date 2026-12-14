"use client";

import { useEffect, useState } from "react";
import { ConfirmationDialog } from "@/components/ui/ConfirmationDialog";
import { FieldError, Notice, Skeleton } from "@/components/ui/Feedback";
import { useActionGate } from "@/lib/use-action-gate";
import { ArticleView, type Article } from "@/components/public/NewsHubClient";
import { adminApi, adminRequest } from "@/lib/admin-api";
import { DraftPreview, ImageField, RevisionTools, button, primary, type Notify } from "./EditorialTools";

type Story = Article & {
  id?: string; slug?: string; status: string; scheduled_publish_at: string | null; is_featured: boolean;
};
const blank: Story = { title: "", category: "ASRT Announcements", excerpt: "", body_markdown: "",
  cover_image_url: "", published_at: null, scheduled_publish_at: null, status: "draft", is_featured: false };

function localTime(iso: string | null) {
  if (!iso) return "";
  const d = new Date(iso);
  return new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 16);
}

export function NewsEditor({ owner, onNotify }: { owner: boolean; onNotify: Notify }) {
  const [stories, setStories] = useState<Story[]>([]);
  const [story, setStory] = useState(blank);
  const { run, isPending } = useActionGate();
  const saving = isPending("edit");
  const [deleting, setDeleting] = useState(false);
  const [loading, setLoading] = useState(true);
  const [listError, setListError] = useState("");
  const [actionError, setActionError] = useState("");
  const [titleError, setTitleError] = useState("");
  const [revision, setRevision] = useState(0);
  useEffect(() => {
    setLoading(true);
    setListError("");
    const controller = new AbortController();
    adminRequest<Story[]>("/admin/news", { signal: controller.signal })
      .then(values => { if (!controller.signal.aborted) setStories(values); })
      .catch(err => { if (!controller.signal.aborted) setListError(err.message); })
      .finally(() => { if (!controller.signal.aborted) setLoading(false); });
    return () => controller.abort();
  }, [revision]);
  const edit = (patch: Partial<Story>) => setStory(prev => ({ ...prev, ...patch }));

  function submit() {
    if (saving) return;
    if (story.status !== "draft" && !window.confirm("Save this article as " + story.status + "?")) return;
    if (stories.find(s => s.id === story.id)?.status === "published" && story.status === "draft"
      && !window.confirm("Unpublish the current article and save as draft?")) return;
    void run("edit", async () => {
      setActionError("");
      try {
        const payload = { ...story, scheduled_publish_at: story.status === "scheduled" ? story.scheduled_publish_at : null };
        const saved = story.id ? await adminApi.updateNews(story.id, payload) : await adminApi.createNews(payload);
        setStory({ ...payload, id: String(saved.id), slug: story.slug || String(saved.slug) });
        setRevision(n => n + 1);
        onNotify("ok", "Article saved as " + saved.status + ". Distribution is managed separately in Notifications.");
      } catch (err) { setActionError(err instanceof Error ? err.message : "Could not save article."); }
    });
  }

  return <section className="space-y-5 border-t border-white/10 pt-6">
    <h2 className="font-display text-3xl font-semibold">Newsroom</h2>
    {loading && <Skeleton label="Loading articles" rows={1} />}
    {listError && <Notice tone="error">{listError} <button type="button" className="asrt-link" onClick={() => setRevision(n => n + 1)}>Try again</button></Notice>}
    <label className="block text-sm font-medium" htmlFor="studio-article">Article</label>
    <div className="flex flex-wrap gap-2">
      <select id="studio-article" className="asrt-input max-w-xl" disabled={saving || loading} value={story.id || ""}
        onChange={e => { setStory(stories.find(s => s.id === e.target.value) || blank); setTitleError(""); setActionError(""); }}>
        <option value="">New article</option>
        {stories.map(s => <option key={s.id} value={s.id}>{s.status} · {s.title}</option>)}
      </select>
      {story.slug && story.status === "published" && <a href={"/news/" + story.slug} target="_blank" rel="noopener" className={button}>View live</a>}
    </div>
    <form onSubmit={e => { e.preventDefault(); void submit(); }} className="grid gap-4 text-sm">
      <div className="grid gap-3 sm:grid-cols-2">
        <label>Title<input className="asrt-input mt-1" required minLength={3} maxLength={220} value={story.title}
          aria-invalid={Boolean(titleError)} aria-describedby={titleError ? "article-title-error" : undefined}
          onInvalid={() => setTitleError("Enter a title with at least three characters.")}
          onChange={e => { edit({title:e.target.value}); setTitleError(""); }} />
          <FieldError id="article-title-error">{titleError}</FieldError>
        </label>
        <label>Category<input className="asrt-input mt-1" required list="asrt-categories" maxLength={64} value={story.category} onChange={e => edit({category:e.target.value})} /></label>
        <datalist id="asrt-categories">{["ASRT Announcements", "Racing", "Sim Shepherds", "Partners", "Community"].map(c => <option key={c}>{c}</option>)}</datalist>
      </div>
      <label>Summary<textarea className="asrt-input mt-1" maxLength={400} value={story.excerpt} onChange={e => edit({excerpt:e.target.value})} /></label>
      <label>Article<textarea className="asrt-input mt-1" required rows={7} maxLength={50000} value={story.body_markdown} onChange={e => edit({body_markdown:e.target.value})} /></label>
      <ImageField label="Cover image" value={story.cover_image_url} change={value => edit({cover_image_url:value})} onNotify={onNotify} />
      <label><input type="checkbox" checked={story.is_featured} onChange={e => edit({is_featured:e.target.checked})} /> Feature on homepage</label>
      <DraftPreview><ArticleView article={story} /></DraftPreview>
      {owner && <RevisionTools key={revision} resource={"news-" + (story.id || "new")} content={story}
        restore={v => setStory({ ...blank, ...v, id:story.id, slug:story.slug })} onNotify={onNotify} />}
      <div className="flex flex-wrap items-end gap-3">
        <label>Publication<select className="asrt-input mt-1" value={story.status} onChange={e => edit({status:e.target.value})}>
          <option value="draft">Draft / unpublish</option><option value="published">Publish now</option>
          <option value="scheduled">Schedule</option><option value="archived">Archive</option>
        </select></label>
        {story.status === "scheduled" && <label>Publish in {Intl.DateTimeFormat().resolvedOptions().timeZone}
          <input type="datetime-local" className="asrt-input mt-1" required value={localTime(story.scheduled_publish_at)}
            onChange={e => edit({scheduled_publish_at:e.target.value ? new Date(e.target.value).toISOString() : null})} /></label>}
        <button type="submit" className={primary} disabled={saving} aria-busy={saving && !deleting}>{saving && !deleting ? "Saving…" : "Save article"}</button>
        {story.id && owner && <button type="button" className="asrt-button asrt-button--danger" disabled={saving}
          onClick={() => { setActionError(""); setDeleting(true); }}>Delete article</button>}
      </div>
      {actionError && !deleting && <Notice tone="error">{actionError}</Notice>}
    </form>
    <ConfirmationDialog open={deleting} title="Delete this article?" confirmLabel="Delete article" busy={saving}
      onClose={() => setDeleting(false)} onConfirm={() => void run("edit", async () => {
        if (!story.id) return;
        try {
          await adminApi.deleteNews(story.id);
          setDeleting(false);
          setStory(blank);
          setRevision(n => n + 1);
          onNotify("ok", "Article deleted.");
        } catch (error) { setActionError(error instanceof Error ? error.message : "Delete failed."); }
      })}>
      <p>{story.title} will be removed permanently.</p>
      {actionError && <Notice tone="error" className="mt-3">{actionError}</Notice>}
    </ConfirmationDialog>
  </section>;
}

