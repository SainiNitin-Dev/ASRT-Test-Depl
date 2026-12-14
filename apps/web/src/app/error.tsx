"use client";

import { useTransition } from "react";
import { StatePanel } from "@/components/ui/Feedback";

export default function ErrorBoundary({ reset }: { reset: () => void }) {
  const [pending, startTransition] = useTransition();

  return (
    <div className="grid min-h-[68vh] place-items-center px-4 pb-16 pt-32 sm:px-8">
      <StatePanel
        heading="h1"
        title="This page didn’t load"
        tone="error"
        className="w-full max-w-lg"
        action={
          <button
            type="button"
            onClick={() => startTransition(reset)}
            disabled={pending}
            aria-busy={pending}
            className="asrt-button asrt-button--primary"
          >
            {pending ? "Trying again…" : "Try again"}
          </button>
        }
      >
        Try loading the page again.
      </StatePanel>
    </div>
  );
}