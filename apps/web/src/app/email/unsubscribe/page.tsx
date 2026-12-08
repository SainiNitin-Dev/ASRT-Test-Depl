"use client";

import Link from "next/link";
import React, { useEffect, useState } from "react";

import { PUBLIC_API_BASE } from "@/lib/api";

export default function EmailUnsubscribePage() {
  const [token, setToken] = useState<string | null>(null);
  const [email, setEmail] = useState("");
  const [pitShop, setPitShop] = useState(false);
  const [community, setCommunity] = useState(false);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const t =
      typeof window !== "undefined"
        ? new URLSearchParams(window.location.search).get("token")
        : null;
    setToken(t);
    if (!t) {
      setError("Preference / unsubscribe token missing.");
      setLoading(false);
      return;
    }
    fetch(`${PUBLIC_API_BASE}/public/email/preferences/${encodeURIComponent(t)}`)
      .then(async (r) => {
        const d = await r.json();
        if (!r.ok) throw new Error(d.detail || "Subscription not found.");
        setEmail(d.email);
        setPitShop(Boolean(d.subscribed_pit_shop));
        setCommunity(Boolean(d.subscribed_community_events));
      })
      .catch((err) => setError(err instanceof Error ? err.message : "Could not load preferences."))
      .finally(() => setLoading(false));
  }, []);

  async function savePreferences() {
    if (!token) return;
    setStatusMsg(null);
    const res = await fetch(`${PUBLIC_API_BASE}/public/email/preferences/${encodeURIComponent(token)}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        subscribed_pit_shop: pitShop,
        subscribed_community_events: community,
      }),
    });
    if (res.ok) setStatusMsg("Your email category preferences have been updated.");
  }

  async function unsubscribeAll() {
    if (!token) return;
    setStatusMsg(null);
    const res = await fetch(`${PUBLIC_API_BASE}/public/email/unsubscribe/${encodeURIComponent(token)}`, {
      method: "POST",
    });
    if (res.ok) {
      setPitShop(false);
      setCommunity(false);
      setStatusMsg("You have been unsubscribed from all ASRT email lists.");
    }
  }

  return (
    <div className="min-h-screen bg-asrt-bg py-20">
      <div className="mx-auto max-w-lg px-4">
        <div className="asrt-panel asrt-panel-chamfer p-8">
          <h1 className="font-display text-4xl font-bold uppercase text-white">
            Email Preferences
          </h1>
          {loading ? (
            <p className="mt-4 font-mono text-xs text-asrt-muted">Loading...</p>
          ) : error ? (
            <p className="mt-4 text-sm text-red-400">{error}</p>
          ) : (
            <div className="mt-4 space-y-4 text-sm">
              <p className="font-mono text-xs text-asrt-muted">Subscriber: {email}</p>
              <label className="flex items-center gap-2 text-white">
                <input
                  type="checkbox"
                  checked={pitShop}
                  onChange={(e) => setPitShop(e.target.checked)}
                  className="accent-asrt-accent"
                />
                <span>ASRT.co Pit Shop (India hardware &amp; deals)</span>
              </label>
              <label className="flex items-center gap-2 text-white">
                <input
                  type="checkbox"
                  checked={community}
                  onChange={(e) => setCommunity(e.target.checked)}
                  className="accent-asrt-accent"
                />
                <span>ASRT / Discord &amp; Events (races &amp; announcements)</span>
              </label>
              {statusMsg && (
                <p className="border border-emerald-500/40 bg-emerald-500/10 p-3 text-xs text-emerald-200">
                  {statusMsg}
                </p>
              )}
              <div className="flex flex-wrap gap-3 pt-2">
                <button
                  type="button"
                  onClick={savePreferences}
                  className="asrt-panel-chamfer bg-asrt-accent px-5 py-2.5 font-mono text-xs font-semibold uppercase text-white"
                >
                  Save Preferences
                </button>
                <button
                  type="button"
                  onClick={unsubscribeAll}
                  className="border border-red-500/40 px-4 py-2.5 font-mono text-xs uppercase text-red-300"
                >
                  Unsubscribe From All
                </button>
              </div>
            </div>
          )}
          <div className="mt-6 border-t border-white/10 pt-4">
            <Link href="/" className="font-mono text-xs uppercase text-asrt-accent hover:underline">
              ← Back to ASRT
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
