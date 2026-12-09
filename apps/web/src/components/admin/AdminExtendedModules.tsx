"use client";

import React, { useCallback, useEffect, useState } from "react";
import {
  Check,
  ExternalLink,
  Image as ImageIcon,
  KeyRound,
  Mail,
  Plus,
  RotateCcw,
  Send,
  Shield,
  Star,
  Trash2,
  Upload,
} from "lucide-react";

import { DiscordIntegrationPanel } from "@/components/admin/DiscordIntegrationPanel";
import { adminApi } from "@/lib/admin-api";
import { resolveApiMediaUrl } from "@/lib/driver-api";

export function AdminExtendedModules({
  section,
  onNotify,
}: {
  section: "directories" | "racing_news" | "email" | "media_enquiries" | "staff_system";
  onNotify: (type: "ok" | "err", text: string) => void;
}) {
  // Directories state
  const [dirKind, setDirKind] = useState<"partners" | "collaborators" | "sponsors">("partners");
  const [dirItems, setDirItems] = useState<Record<string, unknown>[]>([]);
  const [dirName, setDirName] = useState("");
  const [dirTagline, setDirTagline] = useState("");
  const [dirDescription, setDirDescription] = useState("");
  const [dirUrl, setDirUrl] = useState("");
  const [dirInstagram, setDirInstagram] = useState("");
  const [dirYoutube, setDirYoutube] = useState("");
  const [dirTier, setDirTier] = useState("");
  const [dirSortOrder, setDirSortOrder] = useState("0");
  const [dirUploadingId, setDirUploadingId] = useState<string | null>(null);

  // Racing & News state
  const [events, setEvents] = useState<Record<string, unknown>[]>([]);
  const [newsList, setNewsList] = useState<Record<string, unknown>[]>([]);
  const [evtTitle, setEvtTitle] = useState("");
  const [evtSim, setEvtSim] = useState("acc");
  const [evtTrack, setEvtTrack] = useState("");
  const [newsTitle, setNewsTitle] = useState("");
  const [newsCategory, setNewsCategory] = useState("ASRT Announcements");
  const [newsBody, setNewsBody] = useState("");

  // Email state
  const [emailNote, setEmailNote] = useState("");
  const [senders, setSenders] = useState<
    {
      id: string;
      sender_key: "pit_shop" | "community_events";
      display_name: string;
      from_email: string;
      reply_to_email: string;
      provider_type: string;
      smtp_host: string;
      smtp_port: number;
      smtp_username: string;
      has_smtp_password: boolean;
      use_tls: boolean;
      is_verified: boolean;
      is_active: boolean;
      last_test_status: string;
      last_test_error: string;
    }[]
  >([]);
  const [subCounts, setSubCounts] = useState({
    total: 0,
    verified_active: 0,
    pit_shop_verified: 0,
    community_verified: 0,
  });
  const [subscribers, setSubscribers] = useState<Record<string, unknown>[]>([]);
  const [campaigns, setCampaigns] = useState<Record<string, unknown>[]>([]);
  const [editSenderKey, setEditSenderKey] = useState<"pit_shop" | "community_events">("pit_shop");
  const [sDisplayName, setSDisplayName] = useState("ASRT.co Pit Shop");
  const [sFromEmail, setSFromEmail] = useState("");
  const [sSmtpHost, setSSmtpHost] = useState("");
  const [sSmtpPort, setSSmtpPort] = useState("587");
  const [sSmtpUser, setSSmtpUser] = useState("");
  const [sSmtpPass, setSSmtpPass] = useState("");
  const [sActive, setSActive] = useState(false);
  const [testToEmail, setTestToEmail] = useState("");
  const [campSender, setCampSender] = useState<"pit_shop" | "community_events">("community_events");
  const [campAudience, setCampAudience] = useState("community_verified");
  const [campSubject, setCampSubject] = useState("");
  const [campBody, setCampBody] = useState("");

  // Media, Enquiries & CMS versions
  const [enquiries, setEnquiries] = useState<Record<string, unknown>[]>([]);
  const [mediaItems, setMediaItems] = useState<Record<string, unknown>[]>([]);
  const [pageVersions, setPageVersions] = useState<
    { id: string; version_number: number; change_summary: string; created_at: string }[]
  >([]);

  // Staff, ARC & System Health
  const [staffList, setStaffList] = useState<
    { id: string; email: string | null; display_name: string; role: string; permissions: string[]; is_active: boolean }[]
  >([]);
  const [availPerms, setAvailPerms] = useState<string[]>([]);
  const [inviteEmail, setInviteEmail] = useState("");
  const [inviteName, setInviteName] = useState("");
  const [invitePass, setInvitePass] = useState("");
  const [inviteRole, setInviteRole] = useState<"admin" | "editor" | "steward">("editor");
  const [invitePerms, setInvitePerms] = useState<string[]>(["news:manage"]);
  const [sysHealth, setSysHealth] = useState<Record<string, unknown> | null>(null);
  const [newTokenName, setNewTokenName] = useState("ARC Discord Bot");
  const [createdToken, setCreatedToken] = useState<string | null>(null);

  const loadSection = useCallback(async () => {
    try {
      if (section === "directories") {
        setDirItems(await adminApi.listDirectory(dirKind));
      } else if (section === "racing_news") {
        const [ev, nw] = await Promise.all([adminApi.listRacingEvents(), adminApi.listNews()]);
        setEvents(ev);
        setNewsList(nw);
      } else if (section === "email") {
        const [snd, subs, camps] = await Promise.all([
          adminApi.listEmailSenders(),
          adminApi.listEmailSubscribers(),
          adminApi.listEmailCampaigns(),
        ]);
        setEmailNote(snd.deliverability_note);
        setSenders(snd.senders);
        const cur = snd.senders.find((x) => x.sender_key === editSenderKey);
        if (cur) {
          setSDisplayName(cur.display_name);
          setSFromEmail(cur.from_email);
          setSSmtpHost(cur.smtp_host);
          setSSmtpPort(String(cur.smtp_port || 587));
          setSSmtpUser(cur.smtp_username);
          setSActive(cur.is_active);
        }
        setSubCounts(subs.counts);
        setSubscribers(subs.subscribers);
        setCampaigns(camps);
      } else if (section === "media_enquiries") {
        const [enq, med, vers] = await Promise.all([
          adminApi.listEnquiries(),
          adminApi.listMedia(),
          adminApi.listPageVersions("home"),
        ]);
        setEnquiries(enq);
        setMediaItems(med);
        setPageVersions(vers);
      } else if (section === "staff_system") {
        const [st, sh] = await Promise.all([adminApi.listStaff(), adminApi.getSystemHealth()]);
        setStaffList(st.staff);
        setAvailPerms(st.available_permissions);
        setSysHealth(sh);
      }
    } catch (err) {
      onNotify("err", err instanceof Error ? err.message : "Failed to load admin module.");
    }
  }, [section, dirKind, editSenderKey, onNotify]);

  useEffect(() => {
    loadSection();
  }, [loadSection]);

  // -------------------------------------------------------------------------
  // 1. PARTNERS, COLLABORATORS & SPONSORS (Full Brand Identity & Logo Manager)
  // -------------------------------------------------------------------------
  if (section === "directories") {
    return (
      <div className="space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="font-display text-2xl font-bold uppercase text-white">
              Partners, Collaborators &amp; Sponsors
            </h2>
            <p className="mt-1 text-xs text-asrt-muted">
              Upload official brand logos, manage descriptions &amp; social links, control display
              order, and publish only approved organisations. New entries start safely as Draft.
            </p>
          </div>
          <div className="flex gap-2">
            {(["partners", "collaborators", "sponsors"] as const).map((k) => (
              <button
                key={k}
                type="button"
                onClick={() => setDirKind(k)}
                className={`border px-3.5 py-1.5 font-mono text-xs uppercase transition-colors ${
                  dirKind === k
                    ? "border-asrt-gold/70 bg-asrt-gold/15 text-white"
                    : "border-white/15 text-asrt-muted hover:text-white"
                }`}
              >
                {k}
              </button>
            ))}
          </div>
        </div>

        <form
          onSubmit={async (e) => {
            e.preventDefault();
            try {
              await adminApi.createDirectory(dirKind, {
                name: dirName.trim(),
                tagline: dirTagline.trim(),
                description: dirDescription.trim(),
                website_url: dirUrl.trim() || null,
                instagram_url: dirInstagram.trim() || null,
                youtube_url: dirYoutube.trim() || null,
                category_or_tier: dirTier.trim(),
                sort_order: Number(dirSortOrder) || 0,
                is_published: false,
                is_featured: false,
              });
              setDirName("");
              setDirTagline("");
              setDirDescription("");
              setDirUrl("");
              setDirInstagram("");
              setDirYoutube("");
              setDirTier("");
              setDirSortOrder("0");
              await loadSection();
              onNotify(
                "ok",
                `Created Draft in ${dirKind}. Upload its official logo and click Publish when approved.`
              );
            } catch (err) {
              onNotify("err", err instanceof Error ? err.message : "Create failed.");
            }
          }}
          className="grid gap-3 border border-white/10 bg-black/40 p-5 sm:grid-cols-12"
        >
          <input
            type="text"
            required
            value={dirName}
            onChange={(e) => setDirName(e.target.value)}
            placeholder={`Organisation name (${dirKind.slice(0, -1)})`}
            className="asrt-input text-xs sm:col-span-4"
          />
          <input
            type="text"
            value={dirTier}
            onChange={(e) => setDirTier(e.target.value)}
            placeholder="Category / Tier (e.g. Hardware Partner)"
            className="asrt-input text-xs sm:col-span-4"
          />
          <input
            type="url"
            value={dirUrl}
            onChange={(e) => setDirUrl(e.target.value)}
            placeholder="https://official-website.com"
            className="asrt-input text-xs sm:col-span-4"
          />
          <input
            type="text"
            value={dirTagline}
            onChange={(e) => setDirTagline(e.target.value)}
            placeholder="Short tagline"
            className="asrt-input text-xs sm:col-span-5"
          />
          <input
            type="url"
            value={dirInstagram}
            onChange={(e) => setDirInstagram(e.target.value)}
            placeholder="Instagram URL (optional)"
            className="asrt-input text-xs sm:col-span-3"
          />
          <input
            type="url"
            value={dirYoutube}
            onChange={(e) => setDirYoutube(e.target.value)}
            placeholder="YouTube URL (optional)"
            className="asrt-input text-xs sm:col-span-3"
          />
          <input
            type="number"
            value={dirSortOrder}
            onChange={(e) => setDirSortOrder(e.target.value)}
            placeholder="Order"
            title="Display order"
            className="asrt-input text-xs sm:col-span-1"
          />
          <textarea
            rows={2}
            value={dirDescription}
            onChange={(e) => setDirDescription(e.target.value)}
            placeholder="Full approved brand / partnership description..."
            className="asrt-input text-xs sm:col-span-10"
          />
          <button
            type="submit"
            className="inline-flex items-center justify-center gap-1.5 bg-asrt-accent px-4 py-2 font-mono text-xs font-semibold uppercase text-white transition-colors hover:bg-asrt-accentHover sm:col-span-2"
          >
            <Plus className="h-3.5 w-3.5" /> Add Draft
          </button>
        </form>

        <div className="space-y-3 text-xs">
          {dirItems.map((item) => {
            const id = String(item.id);
            const slug = String(item.slug || "");
            const pub = Boolean(item.is_published);
            const featured = Boolean(item.is_featured);
            const logoUrl = String(item.logo_url || "");
            const sortOrder = Number(item.sort_order || 0);
            return (
              <div
                key={id}
                className="flex flex-wrap items-center justify-between gap-4 border border-white/10 bg-black/45 p-4"
              >
                <div className="flex items-center gap-4">
                  <div className="flex h-14 w-24 shrink-0 items-center justify-center border border-white/10 bg-[#0A0C10] p-2">
                    {logoUrl ? (
                      <img
                        src={resolveApiMediaUrl(logoUrl)}
                        alt={`${String(item.name)} logo`}
                        className="max-h-10 max-w-full object-contain"
                      />
                    ) : (
                      <ImageIcon className="h-5 w-5 text-white/25" />
                    )}
                  </div>
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <p className="font-display text-lg font-bold uppercase text-white">
                        {String(item.name)}
                      </p>
                      <span
                        className={`border px-2 py-0.5 font-mono text-[9px] uppercase ${
                          pub
                            ? "border-emerald-500/40 bg-emerald-500/10 text-emerald-300"
                            : "border-white/15 text-asrt-muted"
                        }`}
                      >
                        {pub ? "Published" : "Draft"}
                      </span>
                      {featured && (
                        <span className="border border-asrt-gold/40 bg-asrt-gold/10 px-2 py-0.5 font-mono text-[9px] uppercase text-asrt-goldLight">
                          Featured
                        </span>
                      )}
                    </div>
                    <p className="mt-0.5 font-mono text-[10px] text-asrt-muted">
                      /{dirKind}/{slug} · Order #{sortOrder}
                      {item.tagline ? ` · ${String(item.tagline)}` : ""}
                    </p>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <label className="inline-flex cursor-pointer items-center gap-1.5 border border-asrt-gold/45 bg-asrt-gold/10 px-3 py-1.5 font-mono text-[10px] uppercase text-asrt-goldLight transition-colors hover:bg-asrt-gold/20">
                    <Upload className="h-3 w-3" />
                    <span>{dirUploadingId === id ? "Uploading..." : logoUrl ? "Replace Logo" : "Upload Logo"}</span>
                    <input
                      type="file"
                      accept="image/png,image/jpeg,image/webp"
                      disabled={dirUploadingId === id}
                      onChange={async (e) => {
                        const file = e.target.files?.[0];
                        e.target.value = "";
                        if (!file) return;
                        setDirUploadingId(id);
                        try {
                          const uploaded = await adminApi.uploadMedia(
                            file,
                            "cms",
                            `${String(item.name)} official logo`
                          );
                          await adminApi.updateDirectory(dirKind, id, {
                            logo_url: uploaded.public_url,
                          });
                          await loadSection();
                          onNotify("ok", `Uploaded logo for ${String(item.name)}.`);
                        } catch (err) {
                          onNotify(
                            "err",
                            err instanceof Error ? err.message : "Logo upload failed."
                          );
                        } finally {
                          setDirUploadingId(null);
                        }
                      }}
                      className="sr-only"
                      aria-label={`Upload logo for ${String(item.name)}`}
                    />
                  </label>

                  <button
                    type="button"
                    onClick={async () => {
                      await adminApi.updateDirectory(dirKind, id, { is_featured: !featured });
                      await loadSection();
                      onNotify("ok", featured ? "Removed from featured." : "Marked as featured.");
                    }}
                    title="Toggle featured"
                    className={`inline-flex items-center gap-1 border px-2.5 py-1.5 font-mono text-[10px] uppercase ${
                      featured
                        ? "border-asrt-gold/50 text-asrt-goldLight"
                        : "border-white/15 text-asrt-muted hover:text-white"
                    }`}
                  >
                    <Star className="h-3 w-3" />
                    <span>Featured</span>
                  </button>

                  <button
                    type="button"
                    onClick={async () => {
                      await adminApi.updateDirectory(dirKind, id, { is_published: !pub });
                      await loadSection();
                      onNotify("ok", pub ? "Unpublished entry." : "Published entry live.");
                    }}
                    className="border border-white/15 px-3 py-1.5 font-mono text-[10px] uppercase text-white hover:border-asrt-gold/50"
                  >
                    {pub ? "Unpublish" : "Publish"}
                  </button>

                  {pub && (
                    <a
                      href={`/${dirKind}/${slug}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      title="Preview public profile"
                      className="inline-flex items-center gap-1 border border-white/15 px-2.5 py-1.5 font-mono text-[10px] uppercase text-asrt-muted hover:text-white"
                    >
                      <span>View</span>
                      <ExternalLink className="h-3 w-3" />
                    </a>
                  )}

                  <button
                    type="button"
                    onClick={async () => {
                      if (!window.confirm(`Delete ${String(item.name)} permanently?`)) return;
                      await adminApi.deleteDirectory(dirKind, id);
                      await loadSection();
                      onNotify("ok", "Deleted entry.");
                    }}
                    className="border border-red-500/40 p-1.5 text-red-300 hover:bg-red-500/10"
                    title="Delete"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            );
          })}
          {dirItems.length === 0 && (
            <p className="border border-dashed border-white/10 p-6 text-center text-asrt-muted">
              No entries in {dirKind} yet. Add a draft above and upload its official logo before
              publishing.
            </p>
          )}
        </div>
      </div>
    );
  }

  // -------------------------------------------------------------------------
  // 2. RACING EVENTS & NEWSROOM
  // -------------------------------------------------------------------------
  if (section === "racing_news") {
    return (
      <div className="space-y-8">
        {/* Racing Events */}
        <div className="space-y-4">
          <h2 className="font-display text-2xl font-bold uppercase text-white">
            Racing Events &amp; Championships ({events.length})
          </h2>
          <form
            onSubmit={async (e) => {
              e.preventDefault();
              try {
                await adminApi.createRacingEvent({
                  title: evtTitle.trim(),
                  simulator: evtSim,
                  track_name: evtTrack.trim(),
                  status: "registration_open",
                  is_featured: true,
                });
                setEvtTitle("");
                setEvtTrack("");
                await loadSection();
                onNotify("ok", "Racing event created & opened for registration.");
              } catch (err) {
                onNotify("err", err instanceof Error ? err.message : "Failed.");
              }
            }}
            className="grid gap-3 border border-white/10 bg-black/40 p-4 sm:grid-cols-12"
          >
            <input
              type="text"
              required
              value={evtTitle}
              onChange={(e) => setEvtTitle(e.target.value)}
              placeholder="Event Title (e.g., ASRT Monza 2H GT3)"
              className="border border-white/15 bg-black/50 px-3 py-2 text-xs text-white sm:col-span-5"
            />
            <select
              value={evtSim}
              onChange={(e) => setEvtSim(e.target.value)}
              className="border border-white/15 bg-black/70 px-3 py-2 text-xs text-white sm:col-span-2"
            >
              <option value="acc">ACC</option>
              <option value="lmu">LMU</option>
              <option value="iracing">iRacing</option>
              <option value="ac">AC</option>
            </select>
            <input
              type="text"
              value={evtTrack}
              onChange={(e) => setEvtTrack(e.target.value)}
              placeholder="Track (e.g., Monza)"
              className="border border-white/15 bg-black/50 px-3 py-2 text-xs text-white sm:col-span-3"
            />
            <button
              type="submit"
              className="bg-asrt-accent px-3 py-2 font-mono text-xs font-semibold uppercase text-white sm:col-span-2"
            >
              Create Event
            </button>
          </form>

          <div className="space-y-2 text-xs">
            {events.map((ev) => (
              <div
                key={String(ev.id)}
                className="flex flex-wrap items-center justify-between gap-2 border border-white/10 bg-black/40 p-3"
              >
                <span className="font-semibold text-white">
                  {String(ev.title)} ({String(ev.simulator).toUpperCase()}) · {String(ev.status)}
                </span>
                <div className="flex gap-2">
                  {["registration_open", "completed", "draft"].map((st) => (
                    <button
                      key={st}
                      type="button"
                      onClick={async () => {
                        await adminApi.updateRacingEvent(String(ev.id), { status: st });
                        await loadSection();
                        onNotify("ok", `Event moved to '${st}'.`);
                      }}
                      className="border border-white/15 px-2 py-1 font-mono text-[10px] uppercase text-asrt-muted hover:text-white"
                    >
                      {st.replace("_", " ")}
                    </button>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Newsroom */}
        <div className="space-y-4 border-t border-white/10 pt-6">
          <h2 className="font-display text-2xl font-bold uppercase text-white">
            Newsroom &amp; Announcements ({newsList.length})
          </h2>
          <form
            onSubmit={async (e) => {
              e.preventDefault();
              try {
                await adminApi.createNews({
                  title: newsTitle.trim(),
                  category: newsCategory,
                  excerpt: newsBody.trim().slice(0, 200),
                  body_markdown: newsBody.trim(),
                  status: "published",
                  is_featured: true,
                });
                setNewsTitle("");
                setNewsBody("");
                await loadSection();
                onNotify("ok", "News article published.");
              } catch (err) {
                onNotify("err", err instanceof Error ? err.message : "Failed.");
              }
            }}
            className="space-y-3 border border-white/10 bg-black/40 p-4"
          >
            <div className="grid gap-3 sm:grid-cols-3">
              <input
                type="text"
                required
                value={newsTitle}
                onChange={(e) => setNewsTitle(e.target.value)}
                placeholder="Article Headline"
                className="border border-white/15 bg-black/50 px-3 py-2 text-xs text-white sm:col-span-2"
              />
              <input
                type="text"
                value={newsCategory}
                onChange={(e) => setNewsCategory(e.target.value)}
                placeholder="Category"
                className="border border-white/15 bg-black/50 px-3 py-2 text-xs text-white"
              />
            </div>
            <textarea
              rows={3}
              required
              value={newsBody}
              onChange={(e) => setNewsBody(e.target.value)}
              placeholder="Write official ASRT announcement body..."
              className="w-full border border-white/15 bg-black/50 p-3 text-xs text-white"
            />
            <button
              type="submit"
              className="bg-asrt-accent px-4 py-2 font-mono text-xs font-semibold uppercase text-white"
            >
              Publish Article
            </button>
          </form>

          <div className="space-y-2 text-xs">
            {newsList.map((n) => (
              <div
                key={String(n.id)}
                className="flex flex-wrap items-center justify-between gap-2 border border-white/10 bg-black/40 p-3"
              >
                <span className="font-semibold text-white">
                  {String(n.title)} ·{" "}
                  <span className="font-mono text-asrt-accent">{String(n.status)}</span>
                </span>
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={async () => {
                      const next = n.status === "published" ? "draft" : "published";
                      await adminApi.updateNews(String(n.id), { status: next });
                      await loadSection();
                      onNotify("ok", `Article set to ${next}.`);
                    }}
                    className="border border-white/15 px-2 py-1 font-mono text-[10px] uppercase text-white"
                  >
                    {n.status === "published" ? "Unpublish" : "Publish"}
                  </button>
                  <button
                    type="button"
                    onClick={async () => {
                      if (!window.confirm("Delete this news article?")) return;
                      await adminApi.deleteNews(String(n.id));
                      await loadSection();
                      onNotify("ok", "Deleted article.");
                    }}
                    className="border border-red-500/40 p-1 text-red-300"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    );
  }

  // -------------------------------------------------------------------------
  // 3. DUAL-SENDER EMAIL SYSTEM (ASRT.co Pit Shop & ASRT / Discord & Events)
  // -------------------------------------------------------------------------
  if (section === "email") {
    return (
      <div className="space-y-8">
        <div className="border border-white/10 bg-black/40 p-4 text-xs text-asrt-muted">
          <Mail className="mr-1.5 inline h-4 w-4 text-asrt-accent" />
          {emailNote}
        </div>

        {/* Two Separate Sender Identity Cards */}
        <div className="grid gap-4 sm:grid-cols-2">
          {senders.map((s) => (
            <div
              key={s.sender_key}
              className={`border p-4 text-xs ${
                editSenderKey === s.sender_key
                  ? "border-asrt-accent bg-asrt-accent/10"
                  : "border-white/10 bg-black/40"
              }`}
            >
              <div className="flex items-center justify-between">
                <p className="font-display text-xl font-bold uppercase text-white">
                  {s.display_name}
                </p>
                <span
                  className={`border px-2 py-0.5 font-mono text-[10px] uppercase ${
                    s.is_verified
                      ? "border-emerald-500/40 bg-emerald-500/10 text-emerald-300"
                      : "border-amber-400/40 bg-amber-500/10 text-amber-300"
                  }`}
                >
                  {s.is_verified ? "Verified" : "Unverified"}
                </span>
              </div>
              <p className="mt-1 font-mono text-[10px] text-asrt-muted">
                Sender Key: {s.sender_key} · From: {s.from_email || "(Not configured)"} · Active:{" "}
                {s.is_active ? "Yes" : "No"}
              </p>
              {s.last_test_error && (
                <p className="mt-1 text-[11px] text-red-300">Last test error: {s.last_test_error}</p>
              )}
              <button
                type="button"
                onClick={() => setEditSenderKey(s.sender_key)}
                className="mt-3 border border-white/20 px-3 py-1 font-mono text-[10px] uppercase text-white hover:border-asrt-accent"
              >
                Configure This Sender
              </button>
            </div>
          ))}
        </div>

        {/* Configure & Test Selected Sender */}
        <div className="space-y-3 border border-white/10 bg-black/40 p-5 text-xs">
          <h3 className="font-display text-xl font-bold uppercase text-white">
            Configure Sender: {editSenderKey === "pit_shop" ? "ASRT.co Pit Shop" : "ASRT / Discord & Events"}
          </h3>
          <div className="grid gap-3 sm:grid-cols-3">
            <input
              type="text"
              value={sDisplayName}
              onChange={(e) => setSDisplayName(e.target.value)}
              placeholder="Display Name"
              className="border border-white/15 bg-black/50 px-3 py-2 text-white"
            />
            <input
              type="email"
              value={sFromEmail}
              onChange={(e) => setSFromEmail(e.target.value)}
              placeholder="From Email (e.g., deals@asrt.co)"
              className="border border-white/15 bg-black/50 px-3 py-2 text-white"
            />
            <input
              type="text"
              value={sSmtpHost}
              onChange={(e) => setSSmtpHost(e.target.value)}
              placeholder="SMTP Host (e.g., smtp.zoho.in)"
              className="border border-white/15 bg-black/50 px-3 py-2 text-white"
            />
            <input
              type="number"
              value={sSmtpPort}
              onChange={(e) => setSSmtpPort(e.target.value)}
              placeholder="Port (587)"
              className="border border-white/15 bg-black/50 px-3 py-2 text-white"
            />
            <input
              type="text"
              value={sSmtpUser}
              onChange={(e) => setSSmtpUser(e.target.value)}
              placeholder="SMTP Username"
              className="border border-white/15 bg-black/50 px-3 py-2 text-white"
            />
            <input
              type="password"
              value={sSmtpPass}
              onChange={(e) => setSSmtpPass(e.target.value)}
              placeholder="SMTP Password (Encrypted at rest)"
              className="border border-white/15 bg-black/50 px-3 py-2 text-white"
            />
          </div>
          <div className="flex flex-wrap items-center gap-3">
            <label className="inline-flex items-center gap-2 text-asrt-muted">
              <input
                type="checkbox"
                checked={sActive}
                onChange={(e) => setSActive(e.target.checked)}
                className="accent-asrt-accent"
              />
              Active (only activates after real SMTP test passes)
            </label>
            <button
              type="button"
              onClick={async () => {
                await adminApi.updateEmailSender(editSenderKey, {
                  display_name: sDisplayName,
                  from_email: sFromEmail,
                  provider_type: sSmtpHost ? "smtp" : "unconfigured",
                  smtp_host: sSmtpHost,
                  smtp_port: Number(sSmtpPort) || 587,
                  smtp_username: sSmtpUser,
                  smtp_password: sSmtpPass || undefined,
                  is_active: sActive,
                });
                setSSmtpPass("");
                await loadSection();
                onNotify("ok", `Saved sender configuration for '${editSenderKey}'.`);
              }}
              className="bg-asrt-accent px-4 py-2 font-mono text-[11px] font-semibold uppercase text-white"
            >
              Save Sender Config
            </button>
          </div>

          <div className="flex flex-wrap items-center gap-2 border-t border-white/10 pt-3">
            <input
              type="email"
              value={testToEmail}
              onChange={(e) => setTestToEmail(e.target.value)}
              placeholder="Recipient email for genuine SMTP test..."
              className="flex-1 border border-white/15 bg-black/50 px-3 py-2 text-white"
            />
            <button
              type="button"
              onClick={async () => {
                if (!testToEmail.trim()) return;
                const res = await adminApi.testEmailSender(editSenderKey, testToEmail.trim());
                await loadSection();
                onNotify(
                  res.success ? "ok" : "err",
                  res.success
                    ? `Genuine SMTP test succeeded! Sender '${editSenderKey}' is now verified.`
                    : `SMTP test failed honestly: ${res.error}`
                );
              }}
              className="border border-emerald-500/40 px-4 py-2 font-mono text-[11px] uppercase text-emerald-300"
            >
              Run Real SMTP Test
            </button>
          </div>
        </div>

        {/* Verified Subscriber Counts + Campaigns */}
        <div className="grid gap-3 sm:grid-cols-4 text-xs">
          <div className="border border-white/10 bg-black/40 p-3">
            <p className="font-mono text-[10px] uppercase text-asrt-muted">Total Subscribers</p>
            <p className="mt-1 font-display text-2xl font-bold text-white">{subCounts.total}</p>
          </div>
          <div className="border border-white/10 bg-black/40 p-3">
            <p className="font-mono text-[10px] uppercase text-asrt-muted">Verified Active</p>
            <p className="mt-1 font-display text-2xl font-bold text-emerald-400">
              {subCounts.verified_active}
            </p>
          </div>
          <div className="border border-white/10 bg-black/40 p-3">
            <p className="font-mono text-[10px] uppercase text-asrt-muted">Pit Shop Verified</p>
            <p className="mt-1 font-display text-2xl font-bold text-asrt-accent">
              {subCounts.pit_shop_verified}
            </p>
          </div>
          <div className="border border-white/10 bg-black/40 p-3">
            <p className="font-mono text-[10px] uppercase text-asrt-muted">Community Verified</p>
            <p className="mt-1 font-display text-2xl font-bold text-white">
              {subCounts.community_verified}
            </p>
          </div>
        </div>

        <form
          onSubmit={async (e) => {
            e.preventDefault();
            await adminApi.createEmailCampaign({
              sender_key: campSender,
              audience_filter: campAudience,
              subject: campSubject.trim(),
              body_text: campBody.trim(),
            });
            setCampSubject("");
            setCampBody("");
            await loadSection();
            onNotify("ok", "Campaign draft created. Approve before sending.");
          }}
          className="space-y-3 border border-white/10 bg-black/40 p-4 text-xs"
        >
          <p className="font-display text-xl font-bold uppercase text-white">
            Create Approval-Gated Campaign Draft
          </p>
          <div className="grid gap-3 sm:grid-cols-3">
            <select
              value={campSender}
              onChange={(e) => {
                const v = e.target.value as "pit_shop" | "community_events";
                setCampSender(v);
                setCampAudience(v === "pit_shop" ? "pit_shop_verified" : "community_verified");
              }}
              className="border border-white/15 bg-black/70 px-3 py-2 text-white"
            >
              <option value="pit_shop">Sender: ASRT.co Pit Shop</option>
              <option value="community_events">Sender: ASRT / Discord &amp; Events</option>
            </select>
            <select
              value={campAudience}
              onChange={(e) => setCampAudience(e.target.value)}
              className="border border-white/15 bg-black/70 px-3 py-2 text-white"
            >
              <option value="pit_shop_verified">Audience: Verified Pit Shop</option>
              <option value="community_verified">Audience: Verified Community/Events</option>
              <option value="all_verified">Audience: All Verified Subscribers</option>
            </select>
            <input
              type="text"
              required
              value={campSubject}
              onChange={(e) => setCampSubject(e.target.value)}
              placeholder="Email Subject"
              className="border border-white/15 bg-black/50 px-3 py-2 text-white"
            />
          </div>
          <textarea
            rows={3}
            required
            value={campBody}
            onChange={(e) => setCampBody(e.target.value)}
            placeholder="Campaign message body..."
            className="w-full border border-white/15 bg-black/50 p-3 text-white"
          />
          <button
            type="submit"
            className="bg-asrt-accent px-4 py-2 font-mono text-[11px] font-semibold uppercase text-white"
          >
            Save Campaign Draft
          </button>
        </form>

        <div className="space-y-2 text-xs">
          {campaigns.map((c) => (
            <div
              key={String(c.id)}
              className="flex flex-wrap items-center justify-between gap-2 border border-white/10 bg-black/40 p-3"
            >
              <div>
                <p className="font-semibold text-white">
                  {String(c.subject)} ({String(c.sender_key)})
                </p>
                <p className="font-mono text-[10px] uppercase text-asrt-muted">
                  Status: {String(c.status)} · Sent: {String(c.sent_count)} /{" "}
                  {String(c.total_recipients)}
                </p>
              </div>
              <div className="flex gap-2">
                {c.status === "draft" && (
                  <button
                    type="button"
                    onClick={async () => {
                      await adminApi.approveEmailCampaign(String(c.id));
                      await loadSection();
                      onNotify("ok", "Campaign approved.");
                    }}
                    className="inline-flex items-center gap-1 bg-emerald-600 px-2.5 py-1 font-mono text-[10px] uppercase text-white"
                  >
                    <Check className="h-3 w-3" /> Approve
                  </button>
                )}
                {c.status === "approved" && (
                  <button
                    type="button"
                    onClick={async () => {
                      try {
                        const r = await adminApi.sendEmailCampaign(String(c.id));
                        await loadSection();
                        onNotify("ok", `Campaign sent (${r.sent_count} delivered, ${r.failed_count} failed).`);
                      } catch (err) {
                        onNotify("err", err instanceof Error ? err.message : "Dispatch blocked.");
                      }
                    }}
                    className="inline-flex items-center gap-1 bg-asrt-accent px-2.5 py-1 font-mono text-[10px] uppercase text-white"
                  >
                    <Send className="h-3 w-3" /> Dispatch
                  </button>
                )}
              </div>
            </div>
          ))}
          {subscribers.length > 0 && (
            <p className="pt-2 font-mono text-[10px] text-asrt-muted">
              Latest subscriber: {String(subscribers[0].email)} (
              {subscribers[0].is_verified ? "Verified" : "Unverified"})
            </p>
          )}
        </div>
      </div>
    );
  }

  // -------------------------------------------------------------------------
  // 4. MEDIA LIBRARY, CONTACT ENQUIRIES & CMS VERSION ROLLBACK
  // -------------------------------------------------------------------------
  if (section === "media_enquiries") {
    return (
      <div className="space-y-8">
        <div>
          <h2 className="font-display text-2xl font-bold uppercase text-white">
            Media &amp; Image Library ({mediaItems.length})
          </h2>
          <label className="mt-3 inline-flex cursor-pointer items-center gap-2 border border-asrt-accent/60 bg-asrt-accent/15 px-4 py-2 font-mono text-xs uppercase text-white">
            <Upload className="h-4 w-4 text-asrt-accent" />
            <span>Upload Validated Media (PNG / JPEG / WebP / MP4)</span>
            <input
              type="file"
              accept="image/png,image/jpeg,image/webp,video/mp4,video/webm"
              className="sr-only"
              onChange={async (e) => {
                const f = e.target.files?.[0];
                if (!f) return;
                try {
                  const res = await adminApi.uploadMedia(f);
                  await loadSection();
                  onNotify("ok", `Uploaded ${res.original_filename} (${res.public_url}).`);
                } catch (err) {
                  onNotify("err", err instanceof Error ? err.message : "Upload failed.");
                }
              }}
            />
          </label>

          <div className="mt-4 grid gap-3 sm:grid-cols-3 text-xs">
            {mediaItems.slice(0, 9).map((m) => (
              <div key={String(m.id)} className="border border-white/10 bg-black/40 p-3">
                {String(m.mime_type).startsWith("image/") && (
                  <img
                    src={resolveApiMediaUrl(String(m.public_url))}
                    alt={String(m.original_filename)}
                    className="mb-2 h-24 w-full object-cover"
                  />
                )}
                <p className="truncate font-semibold text-white">{String(m.original_filename)}</p>
                <p className="truncate font-mono text-[10px] text-asrt-muted">
                  {String(m.public_url)}
                </p>
              </div>
            ))}
          </div>
        </div>

        <div className="border-t border-white/10 pt-6">
          <h3 className="font-display text-2xl font-bold uppercase text-white">
            Contact Enquiries ({enquiries.length})
          </h3>
          <div className="mt-3 space-y-2 text-xs">
            {enquiries.map((e) => (
              <div
                key={String(e.id)}
                className="flex flex-wrap items-start justify-between gap-3 border border-white/10 bg-black/40 p-3.5"
              >
                <div>
                  <p className="font-semibold text-white">
                    [{String(e.enquiry_type).toUpperCase()}] {String(e.subject)} —{" "}
                    {String(e.sender_name)} ({String(e.sender_email)})
                  </p>
                  <p className="mt-1 text-asrt-muted">{String(e.message)}</p>
                </div>
                <select
                  value={String(e.status)}
                  onChange={async (ev) => {
                    await adminApi.updateEnquiryStatus(String(e.id), ev.target.value);
                    await loadSection();
                    onNotify("ok", `Enquiry marked '${ev.target.value}'.`);
                  }}
                  className="border border-white/15 bg-black/70 px-2 py-1 font-mono text-[10px] uppercase text-white"
                >
                  <option value="new">New</option>
                  <option value="reviewed">Reviewed</option>
                  <option value="replied">Replied</option>
                  <option value="archived">Archived</option>
                </select>
              </div>
            ))}
            {enquiries.length === 0 && (
              <p className="text-asrt-muted">No contact submissions received yet.</p>
            )}
          </div>
        </div>

        <div className="border-t border-white/10 pt-6">
          <h3 className="font-display text-2xl font-bold uppercase text-white">
            Homepage Version History &amp; Rollback ({pageVersions.length})
          </h3>
          <div className="mt-3 space-y-2 text-xs">
            {pageVersions.map((v) => (
              <div
                key={v.id}
                className="flex items-center justify-between border border-white/10 bg-black/40 px-3 py-2"
              >
                <span className="text-white">
                  <strong>v{v.version_number}</strong> — {v.change_summary}
                </span>
                <button
                  type="button"
                  onClick={async () => {
                    if (!window.confirm(`Rollback Homepage to version v${v.version_number}?`))
                      return;
                    await adminApi.rollbackPageVersion("home", v.version_number);
                    onNotify("ok", `Homepage rolled back to v${v.version_number}.`);
                  }}
                  className="inline-flex items-center gap-1 border border-white/15 px-2.5 py-1 font-mono text-[10px] uppercase text-amber-300"
                >
                  <RotateCcw className="h-3 w-3" /> Rollback
                </button>
              </div>
            ))}
          </div>
        </div>
      </div>
    );
  }

  // -------------------------------------------------------------------------
  // 5. STAFF ROLES (OWNER PROTECTED), ARC TOKENS & SYSTEM HEALTH
  // -------------------------------------------------------------------------
  const providers = (sysHealth?.providers || {}) as Record<string, boolean>;
  return (
    <div className="space-y-8 text-xs">
      <div className="space-y-4">
        <div className="flex items-center gap-2">
          <Shield className="h-5 w-5 text-asrt-accent" />
          <h2 className="font-display text-2xl font-bold uppercase text-white">
            Staff &amp; Granular Permissions (Owner Permanently Protected)
          </h2>
        </div>

        <form
          onSubmit={async (e) => {
            e.preventDefault();
            try {
              await adminApi.inviteStaff({
                email: inviteEmail.trim(),
                display_name: inviteName.trim(),
                password: invitePass,
                role: inviteRole,
                permissions: invitePerms,
              });
              setInviteEmail("");
              setInviteName("");
              setInvitePass("");
              await loadSection();
              onNotify("ok", "Staff account created with granular permissions.");
            } catch (err) {
              onNotify("err", err instanceof Error ? err.message : "Invite failed.");
            }
          }}
          className="space-y-3 border border-white/10 bg-black/40 p-4"
        >
          <p className="font-mono text-[10px] uppercase text-asrt-accent">
            Invite Staff Member (Owner Only)
          </p>
          <div className="grid gap-3 sm:grid-cols-4">
            <input
              type="email"
              required
              value={inviteEmail}
              onChange={(e) => setInviteEmail(e.target.value)}
              placeholder="staff@asrt.co"
              className="border border-white/15 bg-black/50 px-3 py-2 text-white"
            />
            <input
              type="text"
              required
              value={inviteName}
              onChange={(e) => setInviteName(e.target.value)}
              placeholder="Display Name"
              className="border border-white/15 bg-black/50 px-3 py-2 text-white"
            />
            <input
              type="password"
              required
              minLength={10}
              value={invitePass}
              onChange={(e) => setInvitePass(e.target.value)}
              placeholder="Strong Password (10+ chars)"
              className="border border-white/15 bg-black/50 px-3 py-2 text-white"
            />
            <select
              value={inviteRole}
              onChange={(e) => setInviteRole(e.target.value as "admin" | "editor" | "steward")}
              className="border border-white/15 bg-black/70 px-3 py-2 text-white"
            >
              <option value="editor">Editor</option>
              <option value="steward">Steward</option>
              <option value="admin">Admin</option>
            </select>
          </div>
          <div className="flex flex-wrap gap-2">
            {availPerms.map((p) => (
              <label key={p} className="inline-flex items-center gap-1 text-[11px] text-asrt-muted">
                <input
                  type="checkbox"
                  checked={invitePerms.includes(p)}
                  onChange={(e) =>
                    setInvitePerms((prev) =>
                      e.target.checked ? [...prev, p] : prev.filter((x) => x !== p)
                    )
                  }
                  className="accent-asrt-accent"
                />
                {p}
              </label>
            ))}
          </div>
          <button
            type="submit"
            className="bg-asrt-accent px-4 py-2 font-mono text-[11px] font-semibold uppercase text-white"
          >
            Create Staff Account
          </button>
        </form>

        <div className="space-y-2">
          {staffList.map((st) => (
            <div
              key={st.id}
              className="flex flex-wrap items-center justify-between gap-2 border border-white/10 bg-black/40 p-3"
            >
              <div>
                <p className="font-semibold text-white">
                  {st.display_name} ({st.email || "No email"}) —{" "}
                  <span className="font-mono text-asrt-accent">{st.role.toUpperCase()}</span>
                </p>
                <p className="font-mono text-[10px] text-asrt-muted">
                  Permissions: {st.role === "owner" ? "ALL (Immutable Owner Protection)" : st.permissions.join(", ") || "Role defaults"}
                </p>
              </div>
              {st.role !== "owner" && (
                <button
                  type="button"
                  onClick={async () => {
                    await adminApi.updateStaff(st.id, { is_active: !st.is_active });
                    await loadSection();
                    onNotify("ok", st.is_active ? "Staff deactivated." : "Staff reactivated.");
                  }}
                  className="border border-white/15 px-3 py-1 font-mono text-[10px] uppercase text-white"
                >
                  {st.is_active ? "Deactivate" : "Reactivate"}
                </button>
              )}
            </div>
          ))}
        </div>
      </div>

      {/* Official ASRT Discord Bot, Guild Verification & Role Mappings */}
      <DiscordIntegrationPanel onNotify={onNotify} />

      {/* ARC Bot Service Tokens & System Health */}
      <div className="space-y-4 border-t border-white/10 pt-6">
        <h3 className="flex items-center gap-2 font-display text-2xl font-bold uppercase text-white">
          <KeyRound className="h-5 w-5 text-asrt-accent" />
          <span>ARC Discord Bot Integration &amp; System Health</span>
        </h3>
        <div className="flex flex-wrap gap-2">
          <input
            type="text"
            value={newTokenName}
            onChange={(e) => setNewTokenName(e.target.value)}
            className="border border-white/15 bg-black/50 px-3 py-2 text-white"
          />
          <button
            type="button"
            onClick={async () => {
              const res = await adminApi.createArcServiceToken(newTokenName, [
                "events:read",
                "drivers:verify",
              ]);
              setCreatedToken(res.raw_token);
              await loadSection();
              onNotify("ok", "Created scoped ARC service token (copy it now — shown once).");
            }}
            className="bg-asrt-accent px-4 py-2 font-mono text-[11px] font-semibold uppercase text-white"
          >
            Generate Scoped ARC Token
          </button>
        </div>
        {createdToken && (
          <div className="border border-amber-400/40 bg-amber-500/10 p-3 font-mono text-amber-200 break-all">
            Copy Once (SHA-256 hashed in DB): {createdToken}
          </div>
        )}

        {sysHealth && (
          <div className="grid gap-3 sm:grid-cols-2 border border-white/10 bg-black/40 p-4">
            <div>
              <p className="font-mono text-[10px] uppercase text-asrt-accent">Environment &amp; DB</p>
              <p className="mt-1 text-white">
                Env: {String(sysHealth.environment)} · DB: {String(sysHealth.database_mode)}
              </p>
              <p className="mt-2 text-asrt-muted">{String(sysHealth.backup_note)}</p>
            </div>
            <div>
              <p className="font-mono text-[10px] uppercase text-asrt-accent">External Providers</p>
              <ul className="mt-1 space-y-1 text-asrt-muted">
                <li>Steam OpenID 2.0: {providers.steam_openid ? "Active" : "Off"}</li>
                <li>Steam Web API Key: {providers.steam_web_api_key_set ? "Configured" : "Not set in .env"}</li>
                <li>Discord OAuth2: {providers.discord_oauth_configured ? "Configured" : "Not set in .env"}</li>
                <li>iRacing OAuth2: {providers.iracing_oauth_configured ? "Configured" : "Paused by iRacing"}</li>
              </ul>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
