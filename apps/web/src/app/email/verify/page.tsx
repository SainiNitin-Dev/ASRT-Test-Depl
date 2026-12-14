"use client";

import Link from "next/link";
import React, { useEffect, useRef, useState } from "react";

import { Notice, Skeleton } from "@/components/ui/Feedback";
import { PUBLIC_API_BASE } from "@/lib/api";

export default function EmailVerifyPage() {
  const [status, setStatus] = useState<"verifying" | "verified" | "error">("verifying");
  const [message, setMessage] = useState("");
  const [unsubToken, setUnsubToken] = useState<string | null>(null);
  const submitted = useRef(false);

  useEffect(() => {
    const token = new URLSearchParams(window.location.search).get("token");
    if (!token) {
      setStatus("error");
      setMessage("Open the verification link from your ASRT email.");
      return;
    }
    // A verification link is single use, including during development effect replays.
    if (submitted.current) return;
    submitted.current = true;
    fetch(`${PUBLIC_API_BASE}/public/email/verify`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ token }),
    })
      .then(async response => {
        const data = await response.json();
        if (!response.ok) throw new Error(typeof data.detail === "string" ? data.detail : "Could not verify your subscription.");
        setStatus("verified");
        setMessage(data.message);
        setUnsubToken(data.unsubscribe_token || null);
      })
      .catch(error => {
        setStatus("error");
        setMessage(error instanceof TypeError
          ? "Couldn’t reach ASRT. Check your connection and reopen the link from your email."
          : error instanceof Error ? error.message : "This verification link is unavailable.");
      });
  }, []);

  return (
    <div className="mx-auto min-h-[65vh] max-w-xl px-4 py-12 sm:px-8 sm:py-16">
      <div className="asrt-panel space-y-4 p-5 sm:p-8">
        <h1 className="asrt-display-section text-4xl">Verify your email</h1>
        {status === "verifying" ? (
          <Skeleton label="Verifying your subscription" rows={1} />
        ) : (
          <Notice tone={status === "verified" ? "success" : "error"}>{message}</Notice>
        )}
        <div className="flex flex-wrap gap-2">
          {unsubToken && (
            <Link href={`/email/unsubscribe?token=${encodeURIComponent(unsubToken)}`} className="asrt-button asrt-button--primary">
              Manage preferences
            </Link>
          )}
          <Link href="/" className="asrt-button asrt-button--secondary">Return home</Link>
        </div>
      </div>
    </div>
  );
}
