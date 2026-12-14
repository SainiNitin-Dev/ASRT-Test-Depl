"use client";

import { AnimatePresence, motion } from "framer-motion";
import { usePathname } from "next/navigation";
import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import { Eye, RotateCcw } from "lucide-react";

import { driverApi, type AuthSessionResponse } from "@/lib/driver-api";
import { MOTORSPORT_EASE } from "@/lib/motion";

export type OwnerPreviewMode = "owner" | "guest" | "steam_only" | "verified_member";

interface PlatformSessionContextValue {
  realSession: AuthSessionResponse | null;
  sessionLoaded: boolean;
  isRealOwner: boolean;
  previewMode: OwnerPreviewMode;
  setPreviewMode: (mode: OwnerPreviewMode) => void;
  effectiveAccessState: "guest" | "steam_only" | "verified_member";
  isSimulatingPreview: boolean;
  accountModalOpen: boolean;
  openAccountModal: () => void;
  closeAccountModal: () => void;
  refreshSession: () => Promise<void>;
}

const PlatformSessionContext = createContext<PlatformSessionContextValue | null>(null);

const PREVIEW_MODE_KEY = "asrt_owner_preview_mode_session";

const PREVIEW_LABELS: Record<OwnerPreviewMode, string> = {
  owner: "Owner / Admin",
  guest: "Public visitor",
  steam_only: "Steam registered",
  verified_member: "Verified member",
};

/**
 * Central platform session & private Owner-Only Preview context.
 * SECURITY GUARANTEE:
 * - Preview mode is ONLY available when backend GET /api/v1/auth/me confirms real role === "owner" or "admin".
 * - It NEVER alters backend JWT/RBAC permissions and NEVER renders for non-owners or Guests.
 * - Shows an in-page indicator while a preview is active.
 */
export function PlatformSessionProvider({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const [realSession, setRealSession] = useState<AuthSessionResponse | null>(null);
  const [sessionLoaded, setSessionLoaded] = useState(false);
  const [previewMode, setPreviewModeState] = useState<OwnerPreviewMode>("owner");
  const [accountModalOpen, setAccountModalOpen] = useState(false);

  const isRealOwner = Boolean(
    realSession?.authenticated &&
      realSession.user &&
      realSession.user.role === "owner"
  );

  const refreshSession = useCallback(async () => {
    try {
      const s = await driverApi.getSession();
      setRealSession(s);
      if (!s.authenticated || !s.user || s.user.role !== "owner") {
        setPreviewModeState("owner");
        if (typeof window !== "undefined") {
          sessionStorage.removeItem(PREVIEW_MODE_KEY);
        }
      } else if (typeof window !== "undefined") {
        const saved = sessionStorage.getItem(PREVIEW_MODE_KEY) as OwnerPreviewMode | null;
        if (saved && ["owner", "guest", "steam_only", "verified_member"].includes(saved)) {
          setPreviewModeState(saved);
        }
      }
    } catch {
      setRealSession({ authenticated: false, access_state: "guest", user: null, driver: null });
    } finally {
      setSessionLoaded(true);
    }
  }, []);

  useEffect(() => {
    refreshSession();
  }, [pathname, refreshSession]);

  const setPreviewMode = useCallback(
    (mode: OwnerPreviewMode) => {
      if (!isRealOwner) return;
      setPreviewModeState(mode);
      if (typeof window !== "undefined") {
        if (mode === "owner") {
          sessionStorage.removeItem(PREVIEW_MODE_KEY);
        } else {
          sessionStorage.setItem(PREVIEW_MODE_KEY, mode);
        }
      }
    },
    [isRealOwner]
  );

  const openAccountModal = useCallback(() => setAccountModalOpen(true), []);
  const closeAccountModal = useCallback(() => setAccountModalOpen(false), []);

  const isSimulatingPreview = isRealOwner && previewMode !== "owner";

  const effectiveAccessState: "guest" | "steam_only" | "verified_member" = useMemo(() => {
    if (isRealOwner) {
      if (previewMode === "guest") return "guest";
      if (previewMode === "steam_only") return "steam_only";
      return "verified_member";
    }
    return realSession?.access_state || (realSession?.authenticated ? "steam_only" : "guest");
  }, [isRealOwner, previewMode, realSession]);

  const value = useMemo(
    () => ({
      realSession,
      sessionLoaded,
      isRealOwner,
      previewMode: isRealOwner ? previewMode : ("owner" as OwnerPreviewMode),
      setPreviewMode,
      effectiveAccessState,
      isSimulatingPreview,
      accountModalOpen,
      openAccountModal,
      closeAccountModal,
      refreshSession,
    }),
    [
      realSession,
      sessionLoaded,
      isRealOwner,
      previewMode,
      setPreviewMode,
      effectiveAccessState,
      isSimulatingPreview,
      accountModalOpen,
      openAccountModal,
      closeAccountModal,
      refreshSession,
    ]
  );

  return (
    <PlatformSessionContext.Provider value={value}>
      {children}

      <AnimatePresence>
        {isSimulatingPreview && (
          <motion.div
            key="owner-preview-indicator"
            initial={{ opacity: 0, y: 4 }}
            animate={{
              opacity: 1,
              y: 0,
              transition: { duration: 0.16, ease: MOTORSPORT_EASE },
            }}
            exit={{
              opacity: 0,
              y: 4,
              transition: { duration: 0.16, ease: MOTORSPORT_EASE },
            }}
            className="asrt-panel fixed bottom-4 right-4 z-[75] flex max-w-[calc(100vw-2rem)] flex-wrap items-center gap-x-3 gap-y-1 px-3 py-2 shadow-lg"
          >
            <span role="status" className="inline-flex items-center gap-2 text-sm text-asrt-text">
              <Eye aria-hidden="true" size={16} strokeWidth={1.5} />
              <span>
                Previewing:{" "}
                <strong className="font-semibold">{PREVIEW_LABELS[previewMode]}</strong>
              </span>
            </span>
            <button
              type="button"
              onClick={() => setPreviewMode("owner")}
              className="asrt-button asrt-button--quiet"
            >
              <RotateCcw aria-hidden="true" size={16} strokeWidth={1.5} />
              <span>Exit preview</span>
            </button>
          </motion.div>
        )}
      </AnimatePresence>
    </PlatformSessionContext.Provider>
  );
}

export function usePlatformSession() {
  const ctx = useContext(PlatformSessionContext);
  if (!ctx) {
    throw new Error("usePlatformSession must be used inside PlatformSessionProvider.");
  }
  return ctx;
}
