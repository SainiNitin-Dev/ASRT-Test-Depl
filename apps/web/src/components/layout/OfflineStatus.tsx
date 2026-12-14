"use client";

import { useEffect, useState } from "react";
import { WifiOff } from "lucide-react";

export function OfflineStatus() {
  const [connection, setConnection] = useState<"offline" | "restored" | null>(null);

  useEffect(() => {
    function onOffline() { setConnection("offline"); }
    function onOnline() { setConnection(previous => previous === "offline" ? "restored" : previous); }

    window.addEventListener("offline", onOffline);
    window.addEventListener("online", onOnline);
    if (!navigator.onLine) onOffline();
    if (process.env.NODE_ENV === "production" && "serviceWorker" in navigator) {
      void navigator.serviceWorker.register("/asrt-offline.js").catch(() => {
        // The in-page status also works in browsers that decline offline registration.
      });
    }

    return () => {
      window.removeEventListener("offline", onOffline);
      window.removeEventListener("online", onOnline);
    };
  }, []);

  return (
    <div role="status">
      {connection === "offline" && (
        <div className="asrt-panel pointer-events-none fixed inset-x-4 bottom-4 z-40 flex max-w-sm items-start gap-3 border-white/20 p-4 text-sm sm:right-auto">
          <WifiOff aria-hidden="true" className="mt-0.5 size-4 shrink-0 text-amber-200" strokeWidth={1.5} />
          <div>
            <strong className="font-semibold">You’re offline</strong>
            <p className="mt-1 text-asrt-muted">Reconnect, then retry your action.</p>
          </div>
        </div>
      )}
      {connection === "restored" && <p className="sr-only">Connection restored</p>}
    </div>
  );
}
