"use client";

import { useEffect, useState } from "react";
import { Notice, Skeleton, StatePanel } from "@/components/ui/Feedback";
import { useActionGate } from "@/lib/use-action-gate";
import { adminApi, adminRequest } from "@/lib/admin-api";
import { button, type Notify } from "./EditorialTools";

type Overview = {
  registered: number; verified: number; events: number; entries: number;
  simulators: Record<string, number>; feeds: Record<string, number>; email: Record<string, string>;
  news: { title: string; slug: string }[]; database: string; steam_library: boolean;
  discord_oauth: boolean; discord_status: string; discord_last_sync: string | null; arc_last_use: string | null;
};
function when(iso: string | null) { return iso ? new Date(iso).toLocaleString() : "No activity recorded"; }
function statuses(record: Record<string, string | number>) {
  return Object.entries(record).map(([name, value]) => name.replaceAll("_", " ") + " · " + value).join(" / ") || "None recorded";
}

export function Operations() {
  const [stats, setStats] = useState<Overview | null>(null);
  const [error, setError] = useState("");
  const [attempt, setAttempt] = useState(0);
  useEffect(() => {
    const controller = new AbortController();
    setError("");
    adminRequest<Overview>("/admin/studio/overview", { signal: controller.signal })
      .then(data => { if (!controller.signal.aborted) setStats(data); })
      .catch(error => { if (!controller.signal.aborted) setError(error.message); });
    return () => controller.abort();
  }, [attempt]);
  if (error) return <StatePanel title="Could not load operations" tone="error"
    action={<button type="button" className={button} onClick={() => setAttempt(n => n + 1)}>Try again</button>}>{error}</StatePanel>;
  if (!stats) return <Skeleton label="Loading operations" rows={2} />;
  return <>
    <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
      {[["Driver accounts", stats.registered], ["Verified members", stats.verified],
        ["Active events", stats.events], ["Seats taken", stats.entries]].map(([title,n]) =>
        <div className="border border-white/10 bg-asrt-bg p-4 rounded-xl" key={title}>
          <p className="text-xs text-asrt-muted">{title}</p>
          <p className="mt-1 font-display text-4xl font-semibold text-white">{n}</p>
        </div>)}
    </div>
    <section className="grid gap-5 border border-white/10 bg-asrt-bg p-4 text-sm lg:grid-cols-2 rounded-xl">
      <div>
        <h2 className="font-display text-xl font-semibold">Integrations</h2>
        <dl className="mt-3 space-y-2">
          {[["API and database", stats.database + " connected"],
            ["Steam library key", stats.steam_library ? "Configured" : "Missing"],
            ["Discord OAuth", stats.discord_oauth ? "Configured" : "Missing"],
            ["Guild check", stats.discord_status + " · " + when(stats.discord_last_sync)],
            ["Last ARC request", when(stats.arc_last_use)],
            ["Email sender tests", statuses(stats.email)], ["Retailer feeds", statuses(stats.feeds)]].map(([k,v]) =>
            <div key={k} className="flex flex-wrap justify-between gap-x-3"><dt className="text-asrt-muted">{k}</dt><dd>{v}</dd></div>)}
        </dl>
      </div>
      <div>
        <h2 className="font-display text-xl font-semibold">Detected simulators</h2>
        <p className="mt-3 text-asrt-goldLight">{statuses(stats.simulators)}</p>
        <h2 className="mt-5 font-display text-xl font-semibold">Recent announcements</h2>
        {stats.news.map(n => <a key={n.slug} href={"/news/" + n.slug} className="mt-2 block hover:underline">{n.title}</a>)}
        {!stats.news.length && <p className="mt-2 text-asrt-muted">No articles published yet.</p>}
      </div>
    </section>
  </>;
}

type Member = { id:string; name:string; is_active:boolean; created_at:string; steam:boolean;
  discord:string; expires:string|null; access:string };
export function Members({onNotify}: {onNotify:Notify}) {
  const [q,setQ] = useState("");
  const [offset,setOffset] = useState(0);
  const [data,setData] = useState<{items:Member[];more:boolean} | null>(null);
  const [revision,refresh] = useState(0);
  const { run, isPending } = useActionGate();
  const busy = isPending("member");
  const [error, setError] = useState("");
  useEffect(() => {
    const controller = new AbortController();
    setData(null);
    setError("");
    const id = setTimeout(() => {
      const url = "/admin/studio/members?q=" + encodeURIComponent(q) + "&offset=" + offset;
      adminRequest<{items:Member[];more:boolean}>(url, {signal:controller.signal})
        .then(result => { if (!controller.signal.aborted) setData(result); })
        .catch(err => { if (!controller.signal.aborted) setError(err.message); });
    }, 220);
    return () => { clearTimeout(id); controller.abort(); };
  }, [q,offset,revision]);
  async function restrict(member:Member) {
    const reason = member.is_active ? window.prompt("Why are you suspending " + member.name + "?")?.trim() : null;
    if (member.is_active && !reason) return;
    if (!member.is_active && !window.confirm("Restore portal access for " + member.name + "?")) return;
    await run("member", async () => {
      try {
        if (member.is_active) await adminApi.suspendUser(member.id, reason!);
        else await adminApi.reactivateUser(member.id);
        refresh(n => n+1);
        onNotify("ok", member.is_active ? "Driver suspended." : "Driver reactivated. Profile visibility remains private.");
      } catch (err) { onNotify("err", err instanceof Error ? err.message : "Update failed."); }
    });
  }
  return <section className="space-y-4">
    <h2 className="font-display text-3xl font-semibold">Member access</h2>
    <input className="asrt-input" type="search" maxLength={120} aria-label="Find a member" placeholder="Search display name or driver name"
      value={q} onChange={e => {setQ(e.target.value);setOffset(0);}} />
    {error ? <Notice tone="error">{error} <button type="button" className="asrt-link" onClick={() => refresh(n => n + 1)}>Try again</button></Notice>
      : !data ? <Skeleton label="Searching members" rows={2} /> : <>
      {data.items.map(m => <div key={m.id} className="flex flex-wrap items-center justify-between gap-3 border border-white/10 p-4 text-sm rounded-xl">
        <div className="min-w-0 break-words">
          <h3 className="font-semibold">{m.name} <span className="ml-1 text-xs text-asrt-goldLight">{m.access.replaceAll("_"," ")}</span></h3>
          <p className="mt-1 text-asrt-muted">Joined {when(m.created_at)} · Steam {m.steam ? "verified" : "unverified"} · Discord {m.discord.replaceAll("_"," ")}</p>
          {m.expires && <p className="mt-1 text-xs text-asrt-muted">Verification deadline · {when(m.expires)}</p>}
        </div>
        <button className={m.is_active ? "asrt-button asrt-button--danger" : button} disabled={busy}
          onClick={() => restrict(m)}>{busy ? "Updating…" : m.is_active ? "Suspend" : "Reactivate"}</button>
      </div>)}
      {!data.items.length && <p>No matching accounts.</p>}
      <div className="flex gap-2">
        <button className={button} disabled={!offset} onClick={() => setOffset(offset-25)}>Previous</button>
        <button className={button} disabled={!data.more} onClick={() => setOffset(offset+25)}>Next</button>
      </div>
    </>}
  </section>;
}

