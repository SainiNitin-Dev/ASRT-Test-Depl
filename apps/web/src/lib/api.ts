import { DEFAULT_HOME_PAYLOAD } from "@/lib/cms-defaults";
import type { HomePagePayload } from "@/types/platform";

const SERVER_API_BASE =
  process.env.API_INTERNAL_URL ||
  process.env.NEXT_PUBLIC_API_URL ||
  "http://127.0.0.1:8000/api/v1";

export const PUBLIC_API_BASE =
  process.env.NEXT_PUBLIC_API_URL || "http://127.0.0.1:8000/api/v1";

export const PUBLIC_API_ORIGIN = PUBLIC_API_BASE.replace(/\/api\/v1\/?$/, "");

export function resolveMediaUrl(url?: string | null): string {
  if (!url) return "";
  const trimmed = url.trim();
  if (!trimmed) return "";
  if (trimmed.startsWith("http://") || trimmed.startsWith("https://") || trimmed.startsWith("data:")) {
    return trimmed;
  }
  if (trimmed.startsWith("/uploads/") || trimmed.startsWith("/api/")) {
    return `${PUBLIC_API_ORIGIN}${trimmed}`;
  }
  return trimmed;
}

export interface DiscordCommunityStats {
  available: boolean;
  guild_name: string | null;
  total_members: number | null;
  online_members: number | null;
  source: string;
  last_updated_at: string;
  cache_ttl_seconds: number;
  note: string;
}

export async function fetchDiscordCommunityStats(): Promise<DiscordCommunityStats> {
  try {
    const res = await fetch(`${PUBLIC_API_BASE}/integrations/discord/community-stats`, {
      cache: "no-store",
    });
    if (!res.ok) {
      return {
        available: false,
        guild_name: null,
        total_members: null,
        online_members: null,
        source: "unavailable",
        last_updated_at: new Date().toISOString(),
        cache_ttl_seconds: 300,
        note: "Live Discord server counts are temporarily unavailable.",
      };
    }
    return (await res.json()) as DiscordCommunityStats;
  } catch {
    return {
      available: false,
      guild_name: null,
      total_members: null,
      online_members: null,
      source: "unavailable",
      last_updated_at: new Date().toISOString(),
      cache_ttl_seconds: 300,
      note: "Live Discord server counts are temporarily unavailable.",
    };
  }
}

export async function fetchHomePageData(): Promise<{
  data: HomePagePayload;
  apiConnected: boolean;
}> {
  try {
    const res = await fetch(`${SERVER_API_BASE}/public/home`, {
      cache: "no-store",
      signal: AbortSignal.timeout(4000),
    });
    if (!res.ok) {
      return { data: DEFAULT_HOME_PAYLOAD, apiConnected: false };
    }
    const json = (await res.json()) as HomePagePayload;
    return { data: json, apiConnected: true };
  } catch {
    return { data: DEFAULT_HOME_PAYLOAD, apiConnected: false };
  }
}

export async function submitEnquiry(payload: {
  enquiry_type: "general" | "partnership" | "collaboration" | "team";
  sender_name: string;
  sender_email: string;
  organization?: string;
  discord_handle?: string;
  subject: string;
  message: string;
}) {
  const res = await fetch(`${PUBLIC_API_BASE}/public/enquiries`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });
  const body = await res.json();
  if (!res.ok) {
    throw new Error(body.detail || "Unable to submit enquiry.");
  }
  return body;
}

export async function subscribeNewsletter(email: string, explicit_consent: boolean) {
  const res = await fetch(`${PUBLIC_API_BASE}/public/newsletter/subscribe`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ email, explicit_consent }),
  });
  const body = await res.json();
  if (!res.ok) {
    throw new Error(body.detail || "Unable to subscribe.");
  }
  return body;
}
