"use client";

import { usePathname } from "next/navigation";
import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import { Eye, RotateCcw } from "lucide-react";

import { WELCOME_MODAL_DISMISSED_KEY } from "@/components/layout/PublicSignInModal";
import { driverApi, type AuthSessionResponse } from "@/lib/driver-api";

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
  guest: "Public Visitor (State A · Guest)",
  steam_only: "Registered User (State B · Steam Only)",
  verified_member: "Verified Member (State C)",
};

/**
 * Central platform session & private Owner-Only Preview context.
 * SECURITY GUARANTEE:
 * - Preview mode is ONLY available when backend GET /api/v1/auth/me confirms real role === "owner" or "admin".
 * - It NEVER changes backend JWT/RBAC permissions and NEVER renders for ordinary users or Guests.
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
      {isSimulatingPreview && (
        <div
          role="status"
          aria-label="Owner preview simulation active"
          className="sticky top-0 z-[70] border-b border-amber-400/40 bg-amber-950/95 px-4 py-2 text-xs text-amber-100 backdrop-blur-md"
        >
          <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-2">
            <span className="inline-flex items-center gap-2 font-mono text-[11px] uppercase tracking-wider">
              <Eye className="h-3.5 w-3.5 text-amber-300" />
              <span>
                <strong>Simulated Owner Preview:</strong> Viewing as{" "}
                <span className="text-white">{PREVIEW_LABELS[previewMode]}</span> (Real backend
                permissions unchanged · Private to Owner)
              </span>
            </span>
            <button
              type="button"
              onClick={() => setPreviewMode("owner")}
              className="inline-flex items-center gap-1.5 border border-amber-300/50 bg-amber-500/20 px-2.5 py-1 font-mono text-[10px] font-semibold uppercase text-white hover:bg-amber-500/35"
            >
              <RotateCcw className="h-3 w-3" />
              <span>Return to Owner View</span>
            </button>
          </div>
        </div>
      )}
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
