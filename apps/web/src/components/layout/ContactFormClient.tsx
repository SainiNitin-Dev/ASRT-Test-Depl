"use client";

import React, { useState } from "react";
import { Send } from "lucide-react";

import { FieldError, Notice } from "@/components/ui/Feedback";
import { submitEnquiry } from "@/lib/api";
import { useActionGate } from "@/lib/use-action-gate";

const contactFields = [
  { name: "sender_name", label: "Your name", minLength: 2, maxLength: 120, autoComplete: "name" },
  { name: "sender_email", label: "Email", type: "email", required: true, autoComplete: "email" },
  { name: "organization", label: "Organisation (optional)", maxLength: 160, autoComplete: "organization" },
  { name: "discord_handle", label: "Discord handle (optional)", maxLength: 120 },
  { name: "subject", label: "Subject", minLength: 3, maxLength: 200, full: true },
] as const;

export function ContactFormClient() {
  const { run, isPending } = useActionGate();
  const sending = isPending("enquiry");
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [feedback, setFeedback] = useState<{ type: "success" | "error"; text: string } | null>(null);

  function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    void run("enquiry", async () => {
      setFeedback(null);
      const invalid = Array.from(form.querySelectorAll<HTMLInputElement | HTMLTextAreaElement>("input, textarea"))
        .filter(field => !field.validity.valid);
      setErrors(Object.fromEntries(invalid.map(field => [field.name, field.validationMessage])));
      if (invalid.length) {
        invalid[0].focus();
        return;
      }

      const data = new FormData(form);
      const enquiryType = form.elements.namedItem("enquiry_type") as HTMLSelectElement;
      try {
        const result = await submitEnquiry({
          enquiry_type: enquiryType.value as Parameters<typeof submitEnquiry>[0]["enquiry_type"],
          sender_name: String(data.get("sender_name") ?? ""),
          sender_email: String(data.get("sender_email") ?? ""),
          organization: String(data.get("organization") ?? "") || undefined,
          discord_handle: String(data.get("discord_handle") ?? "") || undefined,
          subject: String(data.get("subject") ?? ""),
          message: String(data.get("message") ?? ""),
        });
        const selectedCategory = enquiryType.value;
        form.reset();
        enquiryType.value = selectedCategory;
        setFeedback({ type: "success", text: result.message });
      } catch (error) {
        setFeedback({ type: "error", text: error instanceof Error ? error.message : "Could not send your enquiry. Try again." });
      }
    });
  }

  function fieldFeedback(name: string) {
    return {
      "aria-invalid": Boolean(errors[name]),
      "aria-describedby": errors[name] ? `${name}-error` : undefined,
      onInput: (event: React.FormEvent<HTMLInputElement | HTMLTextAreaElement>) => {
        if (errors[name]) setErrors({ ...errors, [name]: event.currentTarget.validationMessage });
      },
    };
  }

  return (
    <form onSubmit={handleSubmit} noValidate aria-busy={sending} className="asrt-panel space-y-5 p-5 sm:p-8">
      <div>
        <h2 className="asrt-display-section text-3xl">Send an enquiry</h2>
        <p className="mt-2 text-sm text-asrt-muted">
          The Owner Control Centre reviews your enquiry. Your contact details stay private.
        </p>
      </div>
      <fieldset disabled={sending} className="grid gap-4 sm:grid-cols-2">
        <label className="grid content-start gap-2 text-sm font-medium sm:col-span-2">
          Enquiry category
          <select name="enquiry_type" className="asrt-input" defaultValue="general">
            <option value="general">General enquiry</option>
            <option value="partnership">Partnership enquiry</option>
            <option value="collaboration">Collaboration enquiry</option>
            <option value="team">Sim Shepherds / Team enquiry</option>
          </select>
        </label>
        {contactFields.map(({ name, label, ...field }) => (
          <div key={name} className={"grid content-start gap-2 " + ("full" in field ? "sm:col-span-2" : "")}>
            <label htmlFor={name} className="text-sm font-medium">{label}</label>
            <input id={name} name={name} type={"type" in field ? field.type : "text"}
              required={"required" in field || "minLength" in field}
              minLength={"minLength" in field ? field.minLength : undefined}
              maxLength={"maxLength" in field ? field.maxLength : undefined}
              autoComplete={"autoComplete" in field ? field.autoComplete : undefined}
              className="asrt-input" {...fieldFeedback(name)} />
            <FieldError id={`${name}-error`}>{errors[name]}</FieldError>
          </div>
        ))}
        <div className="grid gap-2 sm:col-span-2">
          <label htmlFor="enquiry-message" className="text-sm font-medium">Message</label>
          <textarea id="enquiry-message" name="message" required minLength={10} maxLength={5000}
            rows={5} className="asrt-input resize-y" {...fieldFeedback("message")} />
          <FieldError id="message-error">{errors.message}</FieldError>
        </div>
      </fieldset>
      {feedback && <Notice tone={feedback.type}>{feedback.text}</Notice>}
      <button type="submit" disabled={sending} aria-busy={sending} className="asrt-button asrt-button--primary">
        <Send aria-hidden="true" className="size-4" /> {sending ? "Sending…" : "Submit enquiry"}
      </button>
    </form>
  );
}
