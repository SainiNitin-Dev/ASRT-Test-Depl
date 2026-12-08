import { PUBLIC_API_BASE } from "@/lib/api";

async function adminRequest<T>(path: string, init?: RequestInit): Promise<T> {
  const res = await fetch(`${PUBLIC_API_BASE}${path}`, {
    credentials: "include",
    ...init,
    headers: {
      "Content-Type": "application/json",
      ...(init?.headers || {}),
    },
  });
  const text = await res.text();
  const data = text ? JSON.parse(text) : {};
  if (!res.ok) {
    throw new Error(data.detail || `Admin request failed (${res.status})`);
  }
  return data as T;
}

export interface AdminRetailerItem {
  id: string;
  slug: string;
  name: string;
  logo_url: string;
  website_url: string;
  contact_email: string;
  country_code: string;
  affiliate_program_name: string;
  affiliate_status: "prospect" | "pending" | "approved" | "paused";
  is_active: boolean;
  is_test_data: boolean;
  disclosure_text: string;
  notes: string;
  offer_count: number;
  created_at: string;
  integration: {
    id: string;
    adapter_type: string;
    feed_url: string;
    has_credentials: boolean;
    field_mapping: Record<string, string>;
    affiliate_url_template: string;
    affiliate_params: Record<string, string>;
    sync_interval_minutes: number;
    is_enabled: boolean;
    last_synced_at: string | null;
    last_sync_status: string;
    last_sync_error: string;
  } | null;
}

export interface AdminMatchingReviewItem {
  id: string;
  status: string;
  confidence_score: number;
  match_reason: string;
  created_at: string;
  offer: {
    id: string;
    retailer_name: string;
    retailer_title: string;
    brand_raw: string;
    model_code: string;
    variant_raw: string;
    price_inr: number;
    availability_status: string;
  } | null;
  suggested_product: {
    id: string;
    slug: string;
    brand: string;
    name: string;
    model: string;
    variant: string;
  } | null;
}

export interface AdminAnalyticsPayload {
  note: string;
  totals: {
    product_views: number;
    offer_views: number;
    affiliate_clicks: number;
    non_affiliate_clicks: number;
    reported_conversions: number;
    confirmed_sales: number;
    reported_commission_inr: number;
    confirmed_paid_commission_inr: number;
  };
  by_retailer: {
    retailer_id: string;
    retailer_name: string;
    affiliate_status: string;
    is_active: boolean;
    offer_views: number;
    affiliate_clicks: number;
    non_affiliate_clicks: number;
    reported_conversions: number;
    confirmed_sales: number;
    reported_commission_inr: number;
    confirmed_paid_commission_inr: number;
  }[];
}

export interface AdminSocialReportItem {
  id: string;
  category: string;
  details: string;
  status: string;
  has_reported_message: boolean;
  message_id: string | null;
  reporter: { driver_id: string; racing_name: string };
  reported: { driver_id: string; user_id: string | null; racing_name: string };
  resolution_notes: string;
  created_at: string;
}

export const adminApi = {
  ownerLogin: (email: string, password: string) =>
    adminRequest<{ access_token: string; role: string; display_name: string }>("/auth/owner/login", {
      method: "POST",
      body: JSON.stringify({ email, password }),
    }),
  createLocalDevOwnerSession: () =>
    adminRequest<{
      authenticated: boolean;
      simulated_local_owner: boolean;
      warning: string;
      role: string;
      display_name: string;
    }>("/auth/dev/simulated-owner-session", { method: "POST" }),

  // Audit & Drivers
  listAuditLogs: () =>
    adminRequest<
      {
        id: string;
        actor_user_id: string | null;
        action: string;
        resource_type: string;
        resource_id: string | null;
        metadata: Record<string, unknown>;
        created_at: string;
      }[]
    >("/admin/audit-logs"),
  listDrivers: () => adminRequest<Record<string, unknown>[]>("/admin/drivers"),
  reviewDriver: (driverId: string, payload: Record<string, unknown>) =>
    adminRequest<Record<string, unknown>>(`/admin/drivers/${driverId}/review`, {
      method: "PATCH",
      body: JSON.stringify(payload),
    }),
  listDriverSyncJobs: () =>
    adminRequest<
      {
        id: string;
        driver_id: string;
        driver_racing_name: string;
        provider: string;
        triggered_by: string;
        status: string;
        games_detected: number;
        error_message: string;
        created_at: string;
      }[]
    >("/admin/drivers/sync-jobs"),
  reviewDriverSimulator: (
    driverId: string,
    simulator: string,
    verification_status: "admin_verified" | "unverified" | "self_declared",
    notes = ""
  ) =>
    adminRequest<Record<string, unknown>>(
      `/admin/drivers/${driverId}/simulators/${encodeURIComponent(simulator)}/review`,
      {
        method: "PATCH",
        body: JSON.stringify({ verification_status, notes }),
      }
    ),
  listTeamRequests: () => adminRequest<Record<string, unknown>[]>("/admin/team-requests"),
  decideTeamRequest: (requestId: string, status: "approved" | "rejected", review_notes = "") =>
    adminRequest<Record<string, unknown>>(`/admin/team-requests/${requestId}`, {
      method: "PATCH",
      body: JSON.stringify({ status, review_notes }),
    }),

  // Social Moderation
  listSocialReports: () => adminRequest<AdminSocialReportItem[]>("/admin/social/reports"),
  inspectReportedMessage: (reportId: string) =>
    adminRequest<{
      report_id: string;
      message_id: string;
      body: string;
      is_deleted: boolean;
      created_at: string;
      audit_notice: string;
    }>(`/admin/social/reports/${reportId}/reported-message`),
  decideSocialReport: (
    reportId: string,
    status: "under_review" | "resolved" | "dismissed",
    resolution_notes: string
  ) =>
    adminRequest<{ id: string; status: string }>(`/admin/social/reports/${reportId}`, {
      method: "PATCH",
      body: JSON.stringify({ status, resolution_notes }),
    }),
  suspendUser: (userId: string, reason: string) =>
    adminRequest<{ user_id: string; is_active: boolean }>(`/admin/users/${userId}/suspend`, {
      method: "POST",
      body: JSON.stringify({ reason }),
    }),
  reactivateUser: (userId: string) =>
    adminRequest<{ user_id: string; is_active: boolean }>(`/admin/users/${userId}/reactivate`, {
      method: "POST",
    }),

  // Pit Stop Retailers, Feeds, Matching, Offers & Analytics
  listProspects: () =>
    adminRequest<{
      label: string;
      prospects: { slug: string; name: string; country_code: string; affiliate_status: string }[];
    }>("/admin/pit-stop/prospects"),
  listRetailers: () => adminRequest<AdminRetailerItem[]>("/admin/pit-stop/retailers"),
  createRetailer: (payload: Record<string, unknown>) =>
    adminRequest<AdminRetailerItem>("/admin/pit-stop/retailers", {
      method: "POST",
      body: JSON.stringify(payload),
    }),
  updateRetailer: (retailerId: string, payload: Record<string, unknown>) =>
    adminRequest<AdminRetailerItem>(`/admin/pit-stop/retailers/${retailerId}`, {
      method: "PATCH",
      body: JSON.stringify(payload),
    }),
  upsertIntegration: (retailerId: string, payload: Record<string, unknown>) =>
    adminRequest<AdminRetailerItem>(`/admin/pit-stop/retailers/${retailerId}/integration`, {
      method: "PUT",
      body: JSON.stringify(payload),
    }),
  testFeed: (retailerId: string, payload: Record<string, unknown>) =>
    adminRequest<{ valid: boolean; item_count: number; sample: Record<string, unknown>[] }>(
      `/admin/pit-stop/retailers/${retailerId}/test-feed`,
      { method: "POST", body: JSON.stringify(payload) }
    ),
  previewImport: (retailerId: string, payload: Record<string, unknown>) =>
    adminRequest<{
      dry_run: boolean;
      item_count: number;
      items: {
        external_product_id: string;
        retailer_title: string;
        price_inr: number;
        decision: string;
        confidence: number;
        reason: string;
        matched_canonical_product: { id: string; slug: string; name: string } | null;
        is_affiliate_approved: boolean;
      }[];
    }>(`/admin/pit-stop/retailers/${retailerId}/preview-import`, {
      method: "POST",
      body: JSON.stringify(payload),
    }),
  executeImport: (retailerId: string, payload: Record<string, unknown>) =>
    adminRequest<{
      job_id: string;
      status: string;
      items_processed: number;
      offers_created: number;
      offers_updated: number;
      queued_for_review: number;
    }>(`/admin/pit-stop/retailers/${retailerId}/import`, {
      method: "POST",
      body: JSON.stringify(payload),
    }),
  listImportJobs: () =>
    adminRequest<
      {
        id: string;
        retailer_name: string;
        adapter_type: string;
        status: string;
        items_processed: number;
        offers_created: number;
        offers_updated: number;
        queued_for_review: number;
        completed_at: string | null;
      }[]
    >("/admin/pit-stop/import-jobs"),
  listMatchingReviews: (status = "pending") =>
    adminRequest<AdminMatchingReviewItem[]>(`/admin/pit-stop/matching-reviews?status=${status}`),
  decideMatchingReview: (
    reviewId: string,
    decision: "approved_merge" | "created_new" | "rejected",
    publish_offer = true
  ) =>
    adminRequest<Record<string, unknown>>(`/admin/pit-stop/matching-reviews/${reviewId}/decide`, {
      method: "POST",
      body: JSON.stringify({ decision, publish_offer }),
    }),
  listOffers: (staleOnly = false) =>
    adminRequest<
      {
        id: string;
        retailer_name: string;
        retailer_active: boolean;
        canonical_product_name: string | null;
        canonical_product_slug: string | null;
        retailer_title: string;
        price_inr: number;
        availability_status: string;
        offer_status: string;
        is_affiliate_approved: boolean;
        is_stale: boolean;
        is_test_data: boolean;
        last_synced_at: string;
      }[]
    >(`/admin/pit-stop/offers${staleOnly ? "?stale_only=true" : ""}`),
  updateOffer: (offerId: string, payload: Record<string, unknown>) =>
    adminRequest<Record<string, unknown>>(`/admin/pit-stop/offers/${offerId}`, {
      method: "PATCH",
      body: JSON.stringify(payload),
    }),
  listCanonicalProducts: () =>
    adminRequest<
      {
        id: string;
        slug: string;
        brand: string;
        name: string;
        model: string;
        variant: string;
        category: string;
        is_published: boolean;
        is_test_data: boolean;
        sponsored_label: string;
        view_count: number;
        offer_count: number;
      }[]
    >("/admin/pit-stop/products"),
  updateCanonicalProduct: (productId: string, payload: Record<string, unknown>) =>
    adminRequest<Record<string, unknown>>(`/admin/pit-stop/products/${productId}`, {
      method: "PATCH",
      body: JSON.stringify(payload),
    }),
  getAnalytics: () => adminRequest<AdminAnalyticsPayload>("/admin/pit-stop/analytics"),
  listCommissionReports: () =>
    adminRequest<
      {
        id: string;
        retailer_name: string;
        period_start: string;
        period_end: string;
        reported_conversions: number;
        confirmed_sales: number;
        reported_commission_inr: number;
        confirmed_paid_commission_inr: number;
        source_reference: string;
      }[]
    >("/admin/pit-stop/commission-reports"),
  createCommissionReport: (payload: Record<string, unknown>) =>
    adminRequest<{ id: string; status: string }>("/admin/pit-stop/commission-reports", {
      method: "POST",
      body: JSON.stringify(payload),
    }),

  // Homepage CMS Quick Controls
  getHomePageCms: () => adminRequest<Record<string, unknown>>("/public/home"),
  updateBrandSettings: (payload: Record<string, unknown>) =>
    adminRequest<Record<string, unknown>>("/cms/admin/brand", {
      method: "PATCH",
      body: JSON.stringify(payload),
    }),
  updateCmsSection: (sectionId: string, payload: Record<string, unknown>) =>
    adminRequest<Record<string, unknown>>(`/cms/admin/sections/${sectionId}`, {
      method: "PATCH",
      body: JSON.stringify(payload),
    }),
};
