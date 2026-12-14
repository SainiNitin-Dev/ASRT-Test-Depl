"use client";

import Link from "next/link";
import React, { useEffect, useState } from "react";

import { ConfirmationDialog } from "@/components/ui/ConfirmationDialog";
import { Notice, Skeleton, StatePanel } from "@/components/ui/Feedback";
import { PUBLIC_API_BASE } from "@/lib/api";
import { useActionGate } from "@/lib/use-action-gate";

export default function EmailUnsubscribePage() {
  const [token, setToken] = useState<string | null>(null);
  const [email, setEmail] = useState("");
  const [pitShop, setPitShop] = useState(false);
  const [community, setCommunity] = useState(false);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);
  const [error, setError] = useState<{ message: string; retry: boolean } | null>(null);
  const [loading, setLoading] = useState(true);
  const [attempt, setAttempt] = useState(0);
  const [saveError, setSaveError] = useState<string | null>(null);
  const [confirm, setConfirm] = useState(false);
  const { run, isPending } = useActionGate();
  const saving = isPending("preferences");

  useEffect(() => {
    const t = new URLSearchParams(window.location.search).get("token");
    setToken(t);
    if (!t) {
      setError({ message: "Open the preferences link from your ASRT email.", retry: false });
      setLoading(false);
      return;
    }
    const controller = new AbortController();
    setLoading(true);
    setError(null);
    fetch(`${PUBLIC_API_BASE}/public/email/preferences/${encodeURIComponent(t)}`, { signal: controller.signal })
      .then(async response => {
        const data = await response.json();
        if (controller.signal.aborted) return;
        if (!response.ok) {
          setError({
            message: typeof data.detail === "string" ? data.detail : "Could not load preferences.",
            retry: response.status === 429 || response.status >= 500,
          });
          return;
        }
        setEmail(data.email);
        setPitShop(Boolean(data.subscribed_pit_shop));
        setCommunity(Boolean(data.subscribed_community_events));
      })
      .catch(() => {
        if (!controller.signal.aborted) setError({ message: "Couldn’t reach ASRT. Check your connection.", retry: true });
      })
      .finally(() => { if (!controller.signal.aborted) setLoading(false); });
    return () => controller.abort();
  }, [attempt]);

  function updatePreferences(unsubscribe: boolean) {
    if (!token) return;
    void run("preferences", async () => {
      setSaveError(null);
      setStatusMsg(null);
      try {
        const action = unsubscribe ? "unsubscribe" : "preferences";
        const response = await fetch(`${PUBLIC_API_BASE}/public/email/${action}/${encodeURIComponent(token)}`, {
          method: unsubscribe ? "POST" : "PATCH",
          headers: { "Content-Type": "application/json" },
          body: unsubscribe ? undefined : JSON.stringify({
            subscribed_pit_shop: pitShop,
            subscribed_community_events: community,
          }),
        });
        if (!response.ok) {
          const data = await response.json().catch(() => null);
          setSaveError(typeof data?.detail === "string" ? data.detail : "Could not save preferences. Try again.");
          return;
        }
        if (unsubscribe) {
          setPitShop(false);
          setCommunity(false);
        }
        setStatusMsg(unsubscribe || (!pitShop && !community)
          ? "You have been unsubscribed from all ASRT email lists."
          : "Your email category preferences have been updated.");
      } catch {
        setSaveError("Couldn’t reach ASRT. Check your connection and try again.");
      } finally {
        setConfirm(false);
      }
    });
  }

  return (
    <div className="mx-auto min-h-[65vh] max-w-xl px-4 py-12 sm:px-8 sm:py-16">
      <div className="asrt-panel space-y-4 p-5 sm:p-8">
        <h1 className="asrt-display-section text-4xl">Email preferences</h1>
        {loading ? (
          <Skeleton label="Loading email preferences" rows={1} />
        ) : error ? (
          <StatePanel title="Preferences unavailable" tone="error" action={error.retry &&
            <button type="button" className="asrt-button asrt-button--secondary" onClick={() => setAttempt(attempt + 1)}>Try again</button>
          }>{error.message}</StatePanel>
        ) : (
          <fieldset disabled={saving} aria-busy={saving} className="space-y-4 text-sm">
            <legend className="asrt-meta break-all">Subscriber · {email}</legend>
            <label className="flex min-h-9 items-center gap-3">
              <input type="checkbox" checked={pitShop} onChange={event => setPitShop(event.target.checked)} className="size-4 shrink-0" />
              ASRT.co Pit Shop (India hardware &amp; deals)
            </label>
            <label className="flex min-h-9 items-center gap-3">
              <input type="checkbox" checked={community} onChange={event => setCommunity(event.target.checked)} className="size-4 shrink-0" />
              ASRT / Discord &amp; Events (races &amp; announcements)
            </label>
            {saveError && <Notice tone="error">{saveError}</Notice>}
            {statusMsg && <Notice tone="success">{statusMsg}</Notice>}
            <div className="flex flex-wrap gap-2">
              <button type="button" onClick={() => updatePreferences(false)} className="asrt-button asrt-button--primary">
                {saving ? "Saving…" : "Save preferences"}
              </button>
              <button type="button" onClick={() => setConfirm(true)} className="asrt-button asrt-button--danger">Unsubscribe from all</button>
            </div>
          </fieldset>
        )}
        <Link href="/" className="asrt-link inline-block text-sm">Back to ASRT</Link>
      </div>
      <ConfirmationDialog open={confirm} title="Unsubscribe from all ASRT updates?" confirmLabel="Unsubscribe"
        onConfirm={() => updatePreferences(true)} onClose={() => setConfirm(false)} busy={saving}>
        This stops Pit Shop, racing and community emails for this address.
      </ConfirmationDialog>
    </div>
  );
}
