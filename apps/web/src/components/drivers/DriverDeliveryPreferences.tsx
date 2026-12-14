"use client";

import { useEffect, useState, type FormEvent } from "react";

import { ConfirmationDialog } from "@/components/ui/ConfirmationDialog";
import { FieldError, Notice, Skeleton, StatePanel } from "@/components/ui/Feedback";
import { useActionGate } from "@/lib/use-action-gate";

import { socialApi } from "@/lib/driver-api";
import { notificationRequest } from "@/lib/notification-api";

type Subscription = { email: string | null; community: boolean; pit_shop: boolean };
type Preferences = Subscription & { discord: boolean; verified: boolean };
const endpoint = "/driver/delivery";
const input = "asrt-input mt-2";
const button = "asrt-button asrt-button--secondary";

export function DriverDeliveryPreferences() {
  const [prefs, setPrefs] = useState<Preferences | null>(null);
  const [address, setAddress] = useState("");
  const [pending, setPending] = useState(false);
  const [code, setCode] = useState("");
  const { run, isPending } = useActionGate();
  const busy = isPending("preferences");
  const [loadError, setLoadError] = useState("");
  const [loadAttempt, setLoadAttempt] = useState(0);
  const [confirmDisconnect, setConfirmDisconnect] = useState(false);
  const [invalid, setInvalid] = useState<{ field: string; message: string } | null>(null);
  const [result, setResult] = useState("");
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;
    setLoadError("");
    notificationRequest<Preferences>(endpoint)
      .then(data => { if (active) setPrefs(data); })
      .catch(error => { if (active) setLoadError(error instanceof Error ? error.message : "Could not load preferences."); });
    return () => { active = false; };
  }, [loadAttempt]);

  function perform(action: () => Promise<string>) {
    void run("preferences", async () => {
      setError("");
      setResult("");
      try {
        setResult(await action());
      } catch (failure) {
        setError(failure instanceof Error ? failure.message : "Could not save this change.");
      }
    });
  }

  function savePreferences(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!prefs) return;
    const field = event.currentTarget.querySelector<HTMLInputElement>("input:invalid");
    if (field) {
      setInvalid({ field: field.name, message: field.validationMessage });
      field.focus();
      return;
    }
    setInvalid(null);
    perform(async () => {
      if (!prefs.email && !pending) {
        await notificationRequest(endpoint + "/challenge", "POST", { email: address.trim() });
        setPending(true);
        return "Check your email for an eight-digit code. It expires in ten minutes.";
      }
      const saved = await notificationRequest<Subscription>(endpoint, "PUT", {
        community: prefs.community, pit_shop: prefs.pit_shop, ...(pending ? { code } : {}),
      });
      setPrefs({ ...prefs, ...saved });
      setPending(false);
      setCode("");
      return "Email preferences saved.";
    });
  }

  if (loadError) return <StatePanel heading="h3" title="Delivery preferences didn’t load" tone="error" action={
    <button type="button" className={button} onClick={() => { setLoadError(""); setLoadAttempt(attempt => attempt + 1); }}>Try again</button>
  }>{loadError}</StatePanel>;
  if (!prefs) return <Skeleton rows={1} label="Loading delivery preferences" />;

  return (
    <section aria-label="Delivery preferences" className="asrt-panel-subtle space-y-4 p-4 text-sm text-asrt-muted sm:p-5">
      <h3 className="font-display text-2xl font-semibold text-asrt-text">Delivery preferences</h3>
        <div>
          {prefs.verified ? (
            <label className="flex min-h-11 cursor-pointer items-center gap-3 text-asrt-text">
              <input
                type="checkbox"
                className="h-5 w-5"
                checked={prefs.discord}
                disabled={busy}
                onChange={(event) => {
                  const enabled = event.target.checked;
                  void perform(async () => {
                    const saved = await socialApi.updateDiscordPreferences(enabled);
                    setPrefs({ ...prefs, discord: saved.discord_notify_enabled });
                    return "Discord preference saved.";
                  });
                }}
              />
              Allow ARC to send race and community updates by Discord DM
            </label>
          ) : <p>Verify your ASRT Discord membership to enable direct messages from ARC.</p>}
          <p>Delivery requires ARC to be online and your Discord privacy settings to allow messages.</p>
        </div>
        <form className="space-y-3 border-t border-white/10 pt-4" noValidate onSubmit={savePreferences}>
          {prefs.email ? <p className="break-all text-asrt-text">Verified email · {prefs.email}</p> : (
            <label className="block">
              Email for notifications
              <input name="email" required disabled={pending || busy} type="email" autoComplete="email" maxLength={255}
                aria-invalid={invalid?.field === "email"} aria-describedby={invalid?.field === "email" ? "delivery-email-error" : undefined}
                value={address} onChange={(event) => { setAddress(event.target.value); setInvalid(null); }} className={input} />
              <FieldError id="delivery-email-error">{invalid?.field === "email" && invalid.message}</FieldError>
            </label>
          )}
          {pending && (
            <label className="block">
              Verification code
              <input name="code" className={input} type="text" inputMode="numeric" autoComplete="one-time-code"
                aria-invalid={invalid?.field === "code"} aria-describedby={invalid?.field === "code" ? "delivery-code-error" : undefined}
                required maxLength={8} pattern="[0-9]{8}" value={code}
                onChange={(event) => { setCode(event.target.value); setInvalid(null); }} />
              <FieldError id="delivery-code-error">{invalid?.field === "code" && "Enter the eight-digit code from your email."}</FieldError>
            </label>
          )}
          <div>
            {(["community", "pit_shop"] as const).map((key) => (
              <label key={key} className="flex min-h-11 cursor-pointer items-center gap-3 text-asrt-text">
                <input className="h-5 w-5 shrink-0" type="checkbox" checked={prefs[key]} disabled={busy}
                  onChange={(event) => setPrefs({ ...prefs, [key]: event.target.checked })} />
                {key === "community" ? "ASRT news, race confirmations, reminders and changes" : "Pit Shop offers and promotions"}
              </label>
            ))}
          </div>
          <p>These choices replace the existing subscriptions for this address. You can unsubscribe anytime.</p>
          <div className="flex flex-wrap gap-2">
            <button type="submit" disabled={busy} aria-busy={busy} className="asrt-button asrt-button--primary">
              {busy ? "Working…" : prefs.email ? "Save email preferences" : pending ? "Verify and save" : "Email me a code"}
            </button>
            {pending && <button type="button" disabled={busy} className={button} onClick={() => {
              setPending(false); setCode(""); setResult(""); setError(""); setInvalid(null);
            }}>Change email or resend</button>}
            {prefs.email && <button type="button" disabled={busy} className="asrt-button asrt-button--danger" onClick={() => setConfirmDisconnect(true)}>
              Disconnect and unsubscribe
            </button>}
          </div>
        </form>
      {error && <Notice tone="error">{error}</Notice>}
      {result && <Notice tone="success">{result}</Notice>}
      <ConfirmationDialog open={confirmDisconnect} title="Disconnect your email?" confirmLabel="Disconnect and unsubscribe"
        onClose={() => setConfirmDisconnect(false)} busy={busy} onConfirm={() => {
          perform(async () => {
            setConfirmDisconnect(false);
            const saved = await notificationRequest<Subscription>(endpoint, "DELETE");
            setPrefs({ ...prefs, ...saved });
            setAddress("");
            return "Email disconnected and subscriptions disabled.";
          });
        }}>
        This disconnects your email address and unsubscribes it from both lists.
      </ConfirmationDialog>
    </section>
  );
}
