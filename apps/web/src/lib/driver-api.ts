import { PUBLIC_API_BASE } from "@/lib/api";
import type { DriverCard, DriverSimulator, RacingEventCard } from "@/types/platform";

export interface AuthSessionResponse {
  authenticated: boolean;
  user: {
    id: string;
    display_name: string;
    role: string;
    last_login_at: string | null;
  } | null;
  driver: {
    id: string;
    slug: string;
    racing_name: string;
    onboarding_status: string;
    onboarding_step: number;
    approval_status: string;
    steam_verified: boolean;
    steam_import_source: string;
    is_public: boolean;
    is_sim_shepherd: boolean;
  } | null;
}

export interface AuthCapabilities {
  owner_login_enabled: boolean;
  steam_openid_configured: boolean;
  steam_web_api_configured: boolean;
  discord_oauth_configured: boolean;
  ai_portrait_provider: string;
  arc_service_independent: boolean;
  notes: string[];
}

export interface AchievementEntry {
  title: string;
  simulator: string;
  year?: number | null;
  notes: string;
  verification_status: string;
}

export interface DriverProfileSelf {
  id: string;
  slug: string;
  racing_name: string;
  real_name: string | null;
  show_real_name_publicly: boolean;
  bio: string;
  country_code: string;
  show_country_publicly: boolean;
  car_number: string | null;
  onboarding_status: string;
  onboarding_step: number;
  experience_level: string;
  preferred_classes_json: string[];
  social_links_json: Record<string, string>;
  achievements_json: AchievementEntry[];
  is_public: boolean;
  show_stats_publicly: boolean;
  profile_display_consent: boolean;
  stats_display_consent: boolean;
  consent_recorded_at: string | null;
  approval_status: string;
  approval_notes: string;
  approved_at: string | null;
  is_featured: boolean;
  is_sim_shepherd: boolean;
  sim_shepherd_role: string | null;
  steam_id_64: string | null;
  steam_verified_at: string | null;
  steam_profile_url: string | null;
  steam_display_name: string;
  steam_avatar_url: string;
  steam_profile_imported_at: string | null;
  steam_import_source: string;
  discord_user_id: string | null;
  discord_username: string | null;
  discord_linked_at: string | null;
  avatar_url: string;
  approved_portrait_url: string;
  created_at: string;
  updated_at: string;
}

export interface TeamMembershipReq {
  id: string;
  driver_id: string;
  team_name: string;
  requested_simulators_json: string[];
  preferred_role: string;
  motivation: string;
  status: string;
  review_notes: string;
  reviewed_at: string | null;
  created_at: string;
}

export interface DriverNotificationItem {
  id: string;
  category: string;
  title: string;
  message: string;
  link_href: string;
  is_read: boolean;
  read_at: string | null;
  created_at: string;
}

export interface DriverRegistrationItem {
  entry_id: string;
  event_id: string;
  event_slug: string;
  event_title: string;
  simulator: string;
  track_name: string;
  car_class: string;
  event_status: string;
  starts_at: string | null;
  car_number: string | null;
  car_model: string | null;
  team_name: string | null;
  entry_status: string;
}

export interface RaceHistoryItem {
  result_id: string;
  event_id: string;
  event_title: string;
  simulator: string;
  track_name: string;
  position: number;
  laps_completed: number;
  points_awarded: number;
  status_flag: string;
  verified: boolean;
  date: string | null;
}

export interface DriverDashboardPayload {
  profile: DriverProfileSelf;
  simulators: DriverSimulator[];
  team_requests: TeamMembershipReq[];
  registrations: DriverRegistrationItem[];
  upcoming_events: RacingEventCard[];
  race_history: RaceHistoryItem[];
  notifications: DriverNotificationItem[];
  unread_notifications_count: number;
  connected_accounts: {
    steam: {
      connected: boolean;
      verified_ownership: boolean;
      steam_id_64: string | null;
      steam_profile_url: string | null;
      steam_display_name: string;
      import_source: string;
      steam_web_api_configured: boolean;
    };
    discord: {
      connected: boolean;
      discord_username: string | null;
      oauth_configured: boolean;
    };
  };
  security: {
    auth_method: string;
    password_stored_by_asrt: boolean;
    session_cookie_httponly: boolean;
    session_expiry_minutes: number;
    last_login_at: string | null;
  };
}

export function getSteamLoginStartUrl(): string {
  return `${PUBLIC_API_BASE}/auth/steam/login`;
}

export function resolveApiMediaUrl(pathOrUrl: string): string {
  if (!pathOrUrl) return "";
  if (pathOrUrl.startsWith("http://") || pathOrUrl.startsWith("https://")) {
    return pathOrUrl;
  }
  if (pathOrUrl.startsWith("/api/v1/")) {
    const origin = PUBLIC_API_BASE.replace(/\/api\/v1\/?$/, "");
    return `${origin}${pathOrUrl}`;
  }
  return pathOrUrl;
}

async function apiRequest<T>(path: string, init?: RequestInit): Promise<T> {
  const res = await fetch(`${PUBLIC_API_BASE}${path}`, {
    credentials: "include",
    ...init,
    headers: {
      ...(init?.body instanceof FormData ? {} : { "Content-Type": "application/json" }),
      ...(init?.headers || {}),
    },
  });
  const text = await res.text();
  const data = text ? JSON.parse(text) : {};
  if (!res.ok) {
    throw new Error(data.detail || `Request failed (${res.status})`);
  }
  return data as T;
}

export const driverApi = {
  getSession: () => apiRequest<AuthSessionResponse>("/auth/me"),
  getCapabilities: () => apiRequest<AuthCapabilities>("/auth/capabilities"),
  logout: () => apiRequest<{ status: string }>("/auth/logout", { method: "POST" }),
  createSimulatedLocalSession: (racing_name: string, steam_id_suffix = "990001") =>
    apiRequest<{
      authenticated: boolean;
      simulated_local_test: boolean;
      warning: string;
      onboarding_status: string;
    }>("/auth/dev/simulated-driver-session", {
      method: "POST",
      body: JSON.stringify({ racing_name, steam_id_suffix }),
    }),
  listPublicDrivers: (q?: string, simulator?: string) => {
    const params = new URLSearchParams();
    if (q) params.set("q", q);
    if (simulator && simulator !== "all") params.set("simulator", simulator);
    const qs = params.toString() ? `?${params.toString()}` : "";
    return apiRequest<DriverCard[]>(`/public/drivers${qs}`);
  },
  getDashboard: () => apiRequest<DriverDashboardPayload>("/driver/dashboard"),
  saveOnboarding: (payload: Record<string, unknown>) =>
    apiRequest<{
      status: string;
      onboarding_status: string;
      onboarding_step: number;
      profile: DriverProfileSelf;
    }>("/driver/onboarding", {
      method: "PATCH",
      body: JSON.stringify(payload),
    }),
  updateProfile: (payload: Record<string, unknown>) =>
    apiRequest<DriverProfileSelf>("/driver/profile", {
      method: "PATCH",
      body: JSON.stringify(payload),
    }),
  uploadAvatar: (file: File) => {
    const fd = new FormData();
    fd.append("file", file);
    return apiRequest<{ media_id: string; avatar_url: string; original_preserved: boolean }>(
      "/driver/avatar",
      { method: "POST", body: fd }
    );
  },
  upsertSimulator: (payload: {
    simulator: string;
    in_game_name?: string;
    primary_class?: string;
    experience_notes?: string;
  }) =>
    apiRequest<DriverSimulator>("/driver/simulators", {
      method: "PUT",
      body: JSON.stringify(payload),
    }),
  deleteSimulator: (simulator: string) =>
    apiRequest<{ status: string }>(`/driver/simulators/${encodeURIComponent(simulator)}`, {
      method: "DELETE",
    }),
  updatePrivacy: (payload: Record<string, boolean>) =>
    apiRequest<DriverProfileSelf>("/driver/privacy", {
      method: "PATCH",
      body: JSON.stringify(payload),
    }),
  unlinkDiscord: () =>
    apiRequest<{ status: string }>("/driver/connected-accounts/discord/unlink", {
      method: "POST",
    }),
  submitTeamRequest: (payload: {
    team_name: string;
    requested_simulators: string[];
    preferred_role: string;
    motivation: string;
  }) =>
    apiRequest<TeamMembershipReq>("/driver/team-requests", {
      method: "POST",
      body: JSON.stringify(payload),
    }),
  withdrawTeamRequest: (requestId: string) =>
    apiRequest<{ status: string }>(`/driver/team-requests/${requestId}/withdraw`, {
      method: "POST",
    }),
  registerEvent: (
    eventId: string,
    payload: { car_number?: string; car_model?: string; team_name?: string }
  ) =>
    apiRequest<{ entry_id: string; status: string }>(`/driver/events/${eventId}/register`, {
      method: "POST",
      body: JSON.stringify(payload),
    }),
  withdrawEvent: (eventId: string) =>
    apiRequest<{ status: string }>(`/driver/events/${eventId}/register`, {
      method: "DELETE",
    }),
  markNotificationRead: (id: string) =>
    apiRequest<{ status: string }>(`/driver/notifications/${id}/read`, { method: "POST" }),
  markAllNotificationsRead: () =>
    apiRequest<{ status: string }>("/driver/notifications/read-all", { method: "POST" }),
  exportData: () => apiRequest<Record<string, unknown>>("/driver/export"),
  deleteAccount: (confirm_phrase: string) =>
    apiRequest<{ status: string; message: string }>("/driver/account/delete", {
      method: "POST",
      body: JSON.stringify({ confirm_phrase }),
    }),
};
