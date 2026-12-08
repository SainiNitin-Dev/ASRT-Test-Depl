"use client";

import React, { useState } from "react";
import { CheckCircle2, Send } from "lucide-react";

import { submitEnquiry } from "@/lib/api";

export function ContactFormClient() {
  const [enquiryType, setEnquiryType] = useState<
    "general" | "partnership" | "collaboration" | "team"
  >("general");
  const [senderName, setSenderName] = useState("");
  const [senderEmail, setSenderEmail] = useState("");
  const [organization, setOrganization] = useState("");
  const [discordHandle, setDiscordHandle] = useState("");
  const [subject, setSubject] = useState("");
  const [message, setMessage] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [feedback, setFeedback] = useState<{ type: "success" | "error"; text: string } | null>(
    null
  );

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSubmitting(true);
    setFeedback(null);
    try {
      const res = await submitEnquiry({
        enquiry_type: enquiryType,
        sender_name: senderName,
        sender_email: senderEmail,
        organization: organization || undefined,
        discord_handle: discordHandle || undefined,
        subject,
        message,
      });
      setFeedback({ type: "success", text: res.message });
      setSenderName("");
      setSenderEmail("");
      setOrganization("");
      setDiscordHandle("");
      setSubject("");
      setMessage("");
    } catch (err) {
      setFeedback({
        type: "error",
        text: err instanceof Error ? err.message : "Failed to submit enquiry.",
      });
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="asrt-panel asrt-panel-chamfer space-y-5 p-8">
      <div className="border-b border-white/[0.08] pb-4">
        <h2 className="font-display text-3xl font-bold uppercase text-white">
          Send an Enquiry
        </h2>
        <p className="mt-1 text-sm text-asrt-muted">
          Saved securely to the ASRT database for Owner Control Centre review. Private contact details are never exposed publicly.
        </p>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label htmlFor="enquiry-type" className="block font-mono text-xs uppercase tracking-wider text-asrt-muted">
            Enquiry Category
          </label>
          <select
            id="enquiry-type"
            value={enquiryType}
            onChange={(e) =>
              setEnquiryType(e.target.value as "general" | "partnership" | "collaboration" | "team")
            }
            className="mt-1.5 w-full border border-white/15 bg-black/60 px-3.5 py-2.5 text-sm text-white"
          >
            <option value="general">General Enquiry</option>
            <option value="partnership">Partnership Enquiry</option>
            <option value="collaboration">Collaboration Enquiry</option>
            <option value="team">Sim Shepherds / Team Enquiry</option>
          </select>
        </div>

        <div>
          <label htmlFor="sender-name" className="block font-mono text-xs uppercase tracking-wider text-asrt-muted">
            Your Name *
          </label>
          <input
            id="sender-name"
            type="text"
            required
            minLength={2}
            value={senderName}
            onChange={(e) => setSenderName(e.target.value)}
            className="mt-1.5 w-full border border-white/15 bg-black/60 px-3.5 py-2.5 text-sm text-white"
          />
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-3">
        <div>
          <label htmlFor="sender-email" className="block font-mono text-xs uppercase tracking-wider text-asrt-muted">
            Email *
          </label>
          <input
            id="sender-email"
            type="email"
            required
            value={senderEmail}
            onChange={(e) => setSenderEmail(e.target.value)}
            className="mt-1.5 w-full border border-white/15 bg-black/60 px-3.5 py-2.5 text-sm text-white"
          />
        </div>

        <div>
          <label htmlFor="organization" className="block font-mono text-xs uppercase tracking-wider text-asrt-muted">
            Organisation (Optional)
          </label>
          <input
            id="organization"
            type="text"
            value={organization}
            onChange={(e) => setOrganization(e.target.value)}
            className="mt-1.5 w-full border border-white/15 bg-black/60 px-3.5 py-2.5 text-sm text-white"
          />
        </div>

        <div>
          <label htmlFor="discord-handle" className="block font-mono text-xs uppercase tracking-wider text-asrt-muted">
            Discord Handle (Optional)
          </label>
          <input
            id="discord-handle"
            type="text"
            value={discordHandle}
            onChange={(e) => setDiscordHandle(e.target.value)}
            className="mt-1.5 w-full border border-white/15 bg-black/60 px-3.5 py-2.5 text-sm text-white"
          />
        </div>
      </div>

      <div>
        <label htmlFor="subject" className="block font-mono text-xs uppercase tracking-wider text-asrt-muted">
          Subject *
        </label>
        <input
          id="subject"
          type="text"
          required
          minLength={3}
          value={subject}
          onChange={(e) => setSubject(e.target.value)}
          className="mt-1.5 w-full border border-white/15 bg-black/60 px-3.5 py-2.5 text-sm text-white"
        />
      </div>

      <div>
        <label htmlFor="message" className="block font-mono text-xs uppercase tracking-wider text-asrt-muted">
          Message *
        </label>
        <textarea
          id="message"
          rows={5}
          required
          minLength={10}
          value={message}
          onChange={(e) => setMessage(e.target.value)}
          className="mt-1.5 w-full border border-white/15 bg-black/60 px-3.5 py-2.5 text-sm text-white"
        />
      </div>

      <button
        type="submit"
        disabled={submitting}
        className="asrt-panel-chamfer inline-flex items-center gap-2.5 bg-asrt-accent px-6 py-3 font-mono text-xs font-semibold uppercase tracking-[0.16em] text-white transition-colors hover:bg-asrt-accentHover disabled:opacity-50"
      >
        <Send className="h-3.5 w-3.5" />
        <span>{submitting ? "Sending..." : "Submit Enquiry"}</span>
      </button>

      {feedback && (
        <p
          role="status"
          className={`flex items-center gap-2 text-sm ${
            feedback.type === "success" ? "text-emerald-400" : "text-red-400"
          }`}
        >
          {feedback.type === "success" && <CheckCircle2 className="h-4 w-4" />}
          <span>{feedback.text}</span>
        </p>
      )}
    </form>
  );
}
