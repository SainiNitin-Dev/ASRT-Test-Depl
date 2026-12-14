"use client";

import Link from "next/link";
import { type FormEvent, useState } from "react";

import { FieldError, Notice } from "@/components/ui/Feedback";
import { PUBLIC_API_BASE } from "@/lib/api";
import { useActionGate } from "@/lib/use-action-gate";

export function EmailUpdatesSection({ pitShopPublicEnabled }: { pitShopPublicEnabled: boolean }) {
  const [error, setError] = useState("");
  const [errors, setErrors] = useState({ email: "", topics: "", consent: "" });
  const [result, setResult] = useState<{ message: string; verificationPath?: string } | null>(null);
  const { run, isPending } = useActionGate();
  const busy = isPending("subscribe");

  function subscribe(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    void run("subscribe", async () => {
      const data = new FormData(form);
      const email = form.elements.namedItem("email") as HTMLInputElement;
      const community = data.has("community");
      const pitShop = pitShopPublicEnabled && data.has("pit_shop");
      const consent = data.has("consent");
      const errors = {
        email: email.validationMessage,
        topics: community || pitShop ? "" : "Choose at least one update category.",
        consent: consent ? "" : "Confirm that you want to receive these email updates.",
      };
      setError("");
      setErrors(errors);
      if (errors.email || errors.topics || errors.consent) {
        const first = errors.email ? email : form.elements.namedItem(errors.topics ? "community" : "consent");
        if (first instanceof HTMLElement) first.focus();
        return;
      }

      try {
        const response = await fetch(`${PUBLIC_API_BASE}/public/email/subscribe`, {
          method: "POST",
          credentials: "include",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            email: email.value.trim(),
            explicit_consent: consent,
            subscribed_pit_shop: pitShop,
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
          if (url.pathname === "/email/verify" && url.searchParams.has("token")) verificationPath = url.pathname + url.search;
        }
        setResult({ message: data.message, verificationPath });
      } catch (error) {
        setError(error instanceof Error ? error.message : "Could not submit your subscription. Try again.");
      }
    });
  }

  return (
    <section aria-labelledby="email-updates-heading" className="border-t border-white/10 bg-asrt-surface py-12 sm:py-16">
      <div className="mx-auto grid max-w-7xl gap-8 px-4 sm:px-8 md:grid-cols-[5fr_7fr]">
        <div>
          <h2 id="email-updates-heading" className="asrt-display-section text-4xl">Get ASRT updates</h2>
          <p className="asrt-lead mt-3">
            Choose the updates you want and confirm your email address. You can change your choices or unsubscribe at any time.
          </p>
        </div>
        {result ? (
          <Notice tone="success" className="self-start">
            <p>{result.message}</p>
            {result.verificationPath && <Link href={result.verificationPath} className="asrt-link mt-2 inline-block">Confirm email in the local preview</Link>}
          </Notice>
        ) : (
          <form onSubmit={subscribe} noValidate aria-busy={busy} className="asrt-panel space-y-4 p-5 sm:p-6">
            <fieldset disabled={busy} className="space-y-4 text-sm">
              <label className="grid gap-2 font-medium">
                Email address
                <input name="email" type="email" autoComplete="email" required className="asrt-input"
                  aria-invalid={Boolean(errors.email)} aria-describedby={errors.email ? "updates-email-error" : undefined}
                  onChange={event => setErrors({ ...errors, email: errors.email ? event.currentTarget.validationMessage : "" })} />
              </label>
              <FieldError id="updates-email-error">{errors.email}</FieldError>
              <fieldset aria-describedby={errors.topics ? "updates-topics-error" : undefined} className="space-y-2">
                <legend className="mb-2 font-medium">Send me updates about</legend>
                <label className="flex min-h-9 cursor-pointer items-center gap-3 text-asrt-muted">
                  <input name="community" type="checkbox" defaultChecked className="size-4"
                    onChange={() => setErrors({ ...errors, topics: "" })} />
                  Races, leagues and community news
                </label>
                {pitShopPublicEnabled && (
                  <label className="flex min-h-9 cursor-pointer items-center gap-3 text-asrt-muted">
                    <input name="pit_shop" type="checkbox" className="size-4"
                      onChange={() => setErrors({ ...errors, topics: "" })} />
                    Pit Shop hardware and deals
                  </label>
                )}
                <FieldError id="updates-topics-error">{errors.topics}</FieldError>
              </fieldset>
              <label className="flex min-h-9 cursor-pointer items-center gap-3 border-t border-white/10 pt-3 text-asrt-muted">
                <input name="consent" type="checkbox" required className="size-4 shrink-0"
                  aria-invalid={Boolean(errors.consent)} aria-describedby={errors.consent ? "updates-consent-error" : undefined}
                  onChange={() => setErrors({ ...errors, consent: "" })} />
                I agree to receive the email updates selected above
              </label>
              <FieldError id="updates-consent-error">{errors.consent}</FieldError>
            </fieldset>
            {error && <Notice tone="error">{error}</Notice>}
            <button type="submit" disabled={busy} aria-busy={busy} className="asrt-button asrt-button--primary">
              {busy ? "Subscribing…" : "Subscribe"}
            </button>
          </form>
        )}
      </div>
    </section>
  );
}
