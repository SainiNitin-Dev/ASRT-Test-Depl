"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import React, { useEffect, useState } from "react";
import { CheckCircle2, Mail, X } from "lucide-react";

import { PUBLIC_API_BASE } from "@/lib/api";

const VERIFIED_LS_KEY = "asrt_email_verified_v1";
const DISMISSED_SS_KEY = "asrt_email_popup_dismissed_session";

/**
 * Recurring Optional Email Subscription Pop-Up:
 * - Strictly optional & NEVER used for authentication (Steam is the only website login).
 * - Reappears on subsequent visits if dismissed without verified subscription.
 * - Stops permanently once email verification succeeds (localStorage verified marker).
 * - Lets visitors independently subscribe to ASRT.co Pit Shop (India) and/or ASRT / Discord & Events.
 */
export function EmailSubscribePopup() {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const [email, setEmail] = useState("");
  const [pitShop, setPitShop] = useState(true);
  const [community, setCommunity] = useState(true);
  const [consent, setConsent] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<{
    status: string;
    message: string;
    dev_verification_url?: string;
  } | null>(null);

  useEffect(() => {
    // Do not interrupt admin dashboard or email verification/unsubscribe flows
    if (pathname.startsWith("/admin") || pathname.startsWith("/email")) return;
    if (typeof window === "undefined") return;
    if (localStorage.getItem(VERIFIED_LS_KEY) === "1") return;
    if (sessionStorage.getItem(DISMISSED_SS_KEY) === "1") return;

    const timer = window.setTimeout(() => {
      // Never collide with the Welcome / Sign-In modal while it is still open
      if (sessionStorage.getItem("asrt_welcome_dismissed_session") === "1") {
        setOpen(true);
      }
    }, 6000);
    return () => window.clearTimeout(timer);
  }, [pathname]);

  function handleDismiss() {
    if (typeof window !== "undefined") {
      sessionStorage.setItem(DISMISSED_SS_KEY, "1");
    }
    setOpen(false);
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    if (!consent) {
      setError("Please tick the explicit opt-in consent box.");
      return;
    }
    if (!pitShop && !community) {
      setError("Please select at least one update category.");
      return;
    }
    setBusy(true);
    try {
      const res = await fetch(`${PUBLIC_API_BASE}/public/email/subscribe`, {
        method: "POST",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email: email.trim(),
          explicit_consent: true,
          subscribed_pit_shop: pitShop,
          subscribed_community_events: community,
          source_path: pathname,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.detail || "Subscription failed.");
      setResult(data);
      if (data.is_verified) {
        localStorage.setItem(VERIFIED_LS_KEY, "1");
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not submit subscription.");
    } finally {
      setBusy(false);
    }
  }

  if (!open) return null;

  return (
    <div
      role="dialog"
      aria-label="Optional ASRT Email Updates"
      className="fixed bottom-4 right-4 z-[60] w-[calc(100vw-2rem)] max-w-md border border-white/15 bg-[#0C0E14]/95 p-6 shadow-2xl backdrop-blur-xl"
    >
      <button
        type="button"
        onClick={handleDismiss}
        aria-label="Close subscription prompt and continue browsing"
        className="absolute right-3.5 top-3.5 inline-flex h-7 w-7 items-center justify-center border border-white/10 text-asrt-muted hover:text-white"
      >
        <X className="h-4 w-4" />
      </button>

      <div className="flex items-center gap-2 font-mono text-[10px] uppercase tracking-[0.22em] text-asrt-accent">
        <Mail className="h-3.5 w-3.5" />
        <span>Optional Email Updates · Not Login</span>
      </div>
      <h3 className="mt-1.5 font-display text-2xl font-extrabold uppercase text-white">
        Stay Updated With ASRT
      </h3>

      {result ? (
        <div className="mt-3 space-y-3 text-xs">
          <div className="flex items-start gap-2 border border-emerald-500/35 bg-emerald-500/10 p-3 text-emerald-200">
            <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-400" />
            <div>
              <p className="font-semibold text-white">
                {result.status === "already_verified"
                  ? "Preferences Updated"
                  : "Verification Required"}
              </p>
              <p className="mt-1">{result.message}</p>
            </div>
          </div>
          {result.dev_verification_url && (
            <div className="border border-amber-400/35 bg-amber-500/10 p-3 text-amber-200">
              <p className="font-mono text-[10px] uppercase">Local Dev Verification Link:</p>
              <Link
                href={result.dev_verification_url.replace(/^https?:\/\/[^/]+/, "")}
                onClick={() => setOpen(false)}
                className="mt-1 block break-all text-white underline"
              >
                Confirm Email Verification →
              </Link>
            </div>
          )}
          <button
            type="button"
            onClick={handleDismiss}
            className="w-full border border-white/15 py-2 font-mono text-[11px] uppercase text-white"
          >
            Continue Browsing
          </button>
        </div>
      ) : (
        <form onSubmit={handleSubmit} className="mt-3 space-y-3 text-xs">
          <p className="text-asrt-muted">
            Choose which official ASRT sender lists you want to receive. Steam remains your only
            website login.
          </p>

          <input
            type="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="you@example.com"
            aria-label="Email address for optional updates"
            className="w-full border border-white/15 bg-black/50 px-3 py-2 text-sm text-white placeholder:text-asrt-muted"
          />

          <div className="space-y-1.5 border border-white/10 bg-black/35 p-3">
            <label className="flex cursor-pointer items-center gap-2 text-white">
              <input
                type="checkbox"
                checked={pitShop}
                onChange={(e) => setPitShop(e.target.checked)}
                className="accent-asrt-accent"
              />
              <span>
                <strong>ASRT.co Pit Shop</strong> (India hardware deals &amp; new products)
              </span>
            </label>
            <label className="flex cursor-pointer items-center gap-2 text-white">
              <input
                type="checkbox"
                checked={community}
                onChange={(e) => setCommunity(e.target.checked)}
                className="accent-asrt-accent"
              />
              <span>
                <strong>ASRT / Discord &amp; Events</strong> (races, leagues &amp; community news)
              </span>
            </label>
          </div>

          <label className="flex cursor-pointer items-start gap-2 text-[11px] text-asrt-muted">
            <input
              type="checkbox"
              checked={consent}
              onChange={(e) => setConsent(e.target.checked)}
              className="mt-0.5 accent-asrt-accent"
            />
            <span>
              I explicitly opt in to email updates and understand I can verify, change categories,
              or unsubscribe anytime.
            </span>
          </label>

          {error && <p className="text-red-400">{error}</p>}

          <div className="flex gap-2">
            <button
              type="submit"
              disabled={busy}
              className="asrt-panel-chamfer flex-1 bg-asrt-accent py-2.5 font-mono text-[11px] font-semibold uppercase text-white hover:bg-asrt-accentHover disabled:opacity-50"
            >
              {busy ? "Submitting..." : "Subscribe"}
            </button>
            <button
              type="button"
              onClick={handleDismiss}
              className="border border-white/15 px-3 py-2.5 font-mono text-[11px] uppercase text-asrt-muted hover:text-white"
            >
              Later
            </button>
          </div>
        </form>
      )}
    </div>
  );
}
