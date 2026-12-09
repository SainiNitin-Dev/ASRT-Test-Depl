"use client";

import { AnimatePresence, motion } from "framer-motion";
import { usePathname } from "next/navigation";
import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import { Eye, RotateCcw, Shield } from "lucide-react";

import { WELCOME_MODAL_DISMISSED_KEY } from "@/components/layout/PublicSignInModal";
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
  owner: "Admin Mode",
  guest: "Public Visitor (State A)",
  steam_only: "Registered User (State B)",
  verified_member: "Verified Member (State C)",
};

/**
 * Central platform session & private Owner-Only Admin / User Preview context.
 * SECURITY GUARANTEE:
 * - Preview mode is ONLY available when backend GET /api/v1/auth/me confirms real role === "owner" or "admin".
 * - It NEVER alters backend JWT/RBAC permissions and NEVER renders for non-owners or Guests.
 * - Also hosts the single canonical Account / Steam Sign-In modal open state.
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
      (realSession.user.role === "owner" || realSession.user.role === "admin")
  );

  const refreshSession = useCallback(async () => {
    try {
      const s = await driverApi.getSession();
      setRealSession(s);
      if (
        !s.authenticated &&
        typeof window !== "undefined" &&
        !pathname.startsWith("/admin") &&
        !pathname.startsWith("/email") &&
        sessionStorage.getItem(WELCOME_MODAL_DISMISSED_KEY) !== "1"
      ) {
        setAccountModalOpen(true);
      }
      if (!s.authenticated || !s.user || (s.user.role !== "owner" && s.user.role !== "admin")) {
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
  }, [pathname]);

  useEffect(() => {
    refreshSession();
  }, [refreshSession]);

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
  const closeAccountModal = useCallback(() => {
    if (typeof window !== "undefined") {
      sessionStorage.setItem(WELCOME_MODAL_DISMISSED_KEY, "1");
    }
    setAccountModalOpen(false);
  }, []);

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
      <AnimatePresence initial={false}>
        {isSimulatingPreview && (
          <motion.div
            key="owner-preview-banner"
            initial={{ height: 0, opacity: 0 }}
            animate={{
              height: "auto",
              opacity: 1,
              transition: { duration: 0.24, ease: MOTORSPORT_EASE },
            }}
            exit={{
              height: 0,
              opacity: 0,
              transition: { duration: 0.18, ease: MOTORSPORT_EASE },
            }}
            role="status"
            aria-label="Owner preview simulation active"
            className="fixed inset-x-0 top-[72px] z-[65] overflow-hidden border-b border-asrt-gold/40 bg-[#100E09]/95 px-4 py-2 text-xs text-asrt-goldLight backdrop-blur-md"
          >
            <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-2">
              <span className="inline-flex items-center gap-2 font-mono text-[11px] uppercase tracking-wider">
                <Eye className="h-3.5 w-3.5 text-asrt-gold" />
                <span>
                  <strong className="text-white">User Preview Active:</strong>{" "}
                  {PREVIEW_LABELS[previewMode]} ·{" "}
                  <span className="text-asrt-muted">
                    Visual simulation only · Backend RBAC unchanged
                  </span>
                </span>
              </span>
              <button
                type="button"
                onClick={() => setPreviewMode("owner")}
                className="inline-flex items-center gap-1.5 border border-asrt-gold/50 bg-asrt-gold/15 px-3 py-1 font-mono text-[10px] font-semibold uppercase tracking-wider text-white transition-colors hover:bg-asrt-gold/25"
              >
                <RotateCcw className="h-3 w-3 text-asrt-goldLight" />
                <Shield className="h-3 w-3 text-asrt-goldLight" />
                <span>Return to Admin Mode</span>
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
      {children}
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
