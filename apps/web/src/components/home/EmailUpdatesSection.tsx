"use client";

import Link from "next/link";
import { type FormEvent, useState } from "react";

import { PUBLIC_API_BASE } from "@/lib/api";

export function EmailUpdatesSection({ pitShopPublicEnabled }: { pitShopPublicEnabled: boolean }) {
  const [email, setEmail] = useState("");
  const [pitShop, setPitShop] = useState(false);
  const [community, setCommunity] = useState(true);
  const [consent, setConsent] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [result, setResult] = useState<{ message: string; verificationPath?: string } | null>(null);

  async function subscribe(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    const shopUpdates = pitShopPublicEnabled && pitShop;
    if (!shopUpdates && !community) {
      setError("Choose at least one update category.");
      return;
    }

    setBusy(true);
    try {
      const response = await fetch(`${PUBLIC_API_BASE}/public/email/subscribe`, {
        method: "POST",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email: email.trim(),
          explicit_consent: consent,
          subscribed_pit_shop: shopUpdates,
          subscribed_community_events: community,
          source_path: "/",
        }),
      });
      const data = await response.json();
      if (!response.ok) {
        throw new Error(typeof data.detail === "string" ? data.detail : "Could not submit your subscription.");
      }

      let verificationPath: string | undefined;
      if (typeof data.dev_verification_url === "string") {
        const url = new URL(data.dev_verification_url, window.location.origin);
        if (url.pathname === "/email/verify" && url.searchParams.has("token")) {
          verificationPath = url.pathname + url.search;
        }
      }
      setResult({ message: data.message, verificationPath });
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not submit your subscription. Try again.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <section aria-labelledby="email-updates-heading" className="border-t border-white/[0.08] bg-[#0A0C10] py-12 sm:py-16">
      <div className="mx-auto grid max-w-5xl gap-7 px-5 sm:px-8 md:grid-cols-2">
        <div>
          <h2 id="email-updates-heading" className="asrt-display-section text-3xl sm:text-4xl">
            Get ASRT updates
          </h2>
          <p className="mt-3 max-w-sm text-sm leading-relaxed text-white/70">
            Choose the updates you want and confirm your email address. You can change your choices or unsubscribe at any time.
          </p>
        </div>

        {result ? (
          <div role="status" className="space-y-3 border border-emerald-500/35 bg-emerald-500/10 p-4 text-sm text-emerald-100">
            <p>{result.message}</p>
            {result.verificationPath && (
              <Link href={result.verificationPath} className="font-medium text-white underline">
                Confirm email in the local preview
              </Link>
            )}
          </div>
        ) : (
          <form onSubmit={subscribe} className="space-y-4 text-sm">
            <label className="grid gap-2 font-medium text-white">
              Email address
              <input
                type="email"
                autoComplete="email"
                required
                value={email}
                onChange={(event) => setEmail(event.target.value)}
                className="min-w-0 border border-white/20 bg-black/40 px-3 py-2.5 text-white"
              />
            </label>
            <fieldset className="space-y-2">
              <legend className="mb-2 font-medium text-white">Send me updates about</legend>
              <label className="flex cursor-pointer items-center gap-2.5 text-white/80">
                <input
                  type="checkbox"
                  checked={community}
                  onChange={(event) => setCommunity(event.target.checked)}
                  className="accent-asrt-accent"
                />
                Races, leagues and community news
              </label>
              {pitShopPublicEnabled && (
                <label className="flex cursor-pointer items-center gap-2.5 text-white/80">
                  <input
                    type="checkbox"
                    checked={pitShop}
                    onChange={(event) => setPitShop(event.target.checked)}
                    className="accent-asrt-accent"
                  />
                  Pit Shop hardware and deals
                </label>
              )}
            </fieldset>
            <label className="flex cursor-pointer items-start gap-2.5 text-white/80">
              <input
                type="checkbox"
                required
                checked={consent}
                onChange={(event) => setConsent(event.target.checked)}
                className="mt-1 accent-asrt-accent"
              />
              I agree to receive the email updates selected above.
            </label>
            {error && <p role="alert" className="text-red-300">{error}</p>}
            <button
              type="submit"
              disabled={busy}
              className="bg-asrt-accent px-5 py-2.5 font-semibold text-white transition-colors hover:bg-asrt-accentHover disabled:opacity-60"
            >
              {busy ? "Submitting…" : "Subscribe"}
            </button>
          </form>
        )}
      </div>
    </section>
  );
}
