import { createShadiServerClient } from "./supabase/server";
import { isSupabasePublicConfigured } from "./supabase/env";
import { normalizePhoneKey } from "./timezones";
import {
  isSchemaMissingError,
  mapDiscountCodeRow,
  mapDiscountRedemptionRow,
  mapEventRow,
  mapInquiryRow,
  mapInvitationRow,
  mapMarketPriceRow,
  mapMarketRow,
  mapPackageRow,
} from "./mappers";
import type {
  RevenueByCurrency,
  ShadiDashboardMetrics,
  ShadiDbState,
  ShadiDiscountCode,
  ShadiDiscountRedemption,
  ShadiEvent,
  ShadiInquiry,
  ShadiInvitation,
  ShadiInvitationListItem,
  ShadiMarket,
  ShadiMarketPrice,
  ShadiPackage,
} from "./types";

const EXPIRING_WINDOW_DAYS = 14;

export interface DashboardDataResult {
  state: ShadiDbState;
  errorMessage?: string;
  metrics: ShadiDashboardMetrics;
  recentInquiries: ShadiInquiry[];
}

export async function getDashboardData(): Promise<DashboardDataResult> {
  const emptyMetrics: ShadiDashboardMetrics = {
    totalInquiries: 0,
    newInquiries: 0,
    confirmedOrders: 0,
    paidOrders: 0,
    activeInvitations: 0,
    expiringInvitations: 0,
    revenueByCurrency: [],
  };

  if (!isSupabasePublicConfigured()) {
    return { state: "unconfigured", metrics: emptyMetrics, recentInquiries: [] };
  }

  try {
    const supabase = await createShadiServerClient();
    const [inqRes, invRes] = await Promise.all([
      supabase
        .from("shadi_inquiries")
        .select("*")
        .order("inquiry_date", { ascending: false }),
      supabase.from("shadi_invitations").select("*"),
    ]);

    if (inqRes.error || invRes.error) {
      const err = inqRes.error || invRes.error;
      if (isSchemaMissingError(err)) {
        return {
          state: "schema_missing",
          errorMessage: err?.message,
          metrics: emptyMetrics,
          recentInquiries: [],
        };
      }
      return {
        state: "error",
        errorMessage: err?.message || "Unable to load dashboard metrics.",
        metrics: emptyMetrics,
        recentInquiries: [],
      };
    }

    const inquiries = (inqRes.data || []).map(mapInquiryRow);
    const invitations = (invRes.data || []).map(mapInvitationRow);

    const now = Date.now();
    const soon = now + EXPIRING_WINDOW_DAYS * 24 * 60 * 60 * 1000;

    const revenueMap = new Map<string, RevenueByCurrency>();
    for (const inq of inquiries) {
      const cur = (inq.currency || inq.preferredCurrency || "PKR").toUpperCase();
      const bucket = revenueMap.get(cur) || {
        currency: cur,
        recordedPaid: 0,
        unpaidQuoted: 0,
      };
      // Revenue strictly sums actual recorded payments with paid/partial status.
      if (
        (inq.paymentStatus === "paid" || inq.paymentStatus === "partial") &&
        typeof inq.paymentAmount === "number" &&
        inq.paymentAmount > 0
      ) {
        bucket.recordedPaid += inq.paymentAmount;
      } else if (
        inq.inquiryStatus !== "cancelled" &&
        inq.paymentStatus !== "refunded" &&
        typeof inq.quotedAmount === "number" &&
        inq.quotedAmount > 0
      ) {
        bucket.unpaidQuoted += inq.quotedAmount;
      }
      revenueMap.set(cur, bucket);
    }

    const activeInvitations = invitations.filter((inv) => {
      if (inv.publicationStatus !== "published") return false;
      if (!inv.expiresAt) return true;
      return Date.parse(inv.expiresAt) > now;
    });

    const expiringInvitations = activeInvitations.filter((inv) => {
      if (!inv.expiresAt) return false;
      const exp = Date.parse(inv.expiresAt);
      return exp > now && exp <= soon;
    });

    const metrics: ShadiDashboardMetrics = {
      totalInquiries: inquiries.length,
      newInquiries: inquiries.filter((i) => i.inquiryStatus === "new").length,
      confirmedOrders: inquiries.filter((i) =>
        ["confirmed", "paid", "in_progress", "live", "completed"].includes(
          i.inquiryStatus
        )
      ).length,
      paidOrders: inquiries.filter((i) => i.paymentStatus === "paid").length,
      activeInvitations: activeInvitations.length,
      expiringInvitations: expiringInvitations.length,
      revenueByCurrency: Array.from(revenueMap.values()),
    };

    return {
      state: "ready",
      metrics,
      recentInquiries: inquiries.slice(0, 6),
    };
  } catch (err) {
    return {
      state: "error",
      errorMessage: err instanceof Error ? err.message : "Database error.",
      metrics: emptyMetrics,
      recentInquiries: [],
    };
  }
}

export async function getInquiriesData(): Promise<{
  state: ShadiDbState;
  errorMessage?: string;
  inquiries: ShadiInquiry[];
  packages: ShadiPackage[];
  markets: ShadiMarket[];
}> {
  if (!isSupabasePublicConfigured()) {
    return { state: "unconfigured", inquiries: [], packages: [], markets: [] };
  }

  try {
    const supabase = await createShadiServerClient();
    const [inqRes, pkgRes, mktRes] = await Promise.all([
      supabase
        .from("shadi_inquiries")
        .select("*")
        .order("inquiry_date", { ascending: false }),
      supabase.from("shadi_packages").select("*").order("sort_order", { ascending: true }),
      supabase.from("shadi_markets").select("*").order("sort_order", { ascending: true }),
    ]);

    if (inqRes.error) {
      return {
        state: isSchemaMissingError(inqRes.error) ? "schema_missing" : "error",
        errorMessage: inqRes.error.message,
        inquiries: [],
        packages: [],
        markets: [],
      };
    }

    return {
      state: "ready",
      inquiries: (inqRes.data || []).map(mapInquiryRow),
      packages: pkgRes.error ? [] : (pkgRes.data || []).map(mapPackageRow),
      markets: mktRes.error ? [] : (mktRes.data || []).map(mapMarketRow),
    };
  } catch (err) {
    return {
      state: "error",
      errorMessage: err instanceof Error ? err.message : "Database error.",
      inquiries: [],
      packages: [],
      markets: [],
    };
  }
}

export async function getInquiryDetailData(id: string): Promise<{
  state: ShadiDbState;
  errorMessage?: string;
  inquiry: ShadiInquiry | null;
  redemption: ShadiDiscountRedemption | null;
  customerHistory: ShadiInquiry[];
  invitations: ShadiInvitation[];
  packages: ShadiPackage[];
  markets: ShadiMarket[];
}> {
  if (!isSupabasePublicConfigured()) {
    return {
      state: "unconfigured",
      inquiry: null,
      redemption: null,
      customerHistory: [],
      invitations: [],
      packages: [],
      markets: [],
    };
  }

  try {
    const supabase = await createShadiServerClient();
    const [inqRes, allInqRes, invRes, pkgRes, mktRes, redRes] = await Promise.all([
      supabase.from("shadi_inquiries").select("*").eq("id", id).maybeSingle(),
      supabase
        .from("shadi_inquiries")
        .select("*")
        .order("inquiry_date", { ascending: false }),
      supabase
        .from("shadi_invitations")
        .select("*")
        .order("created_at", { ascending: false }),
      supabase.from("shadi_packages").select("*").order("sort_order", { ascending: true }),
      supabase.from("shadi_markets").select("*").order("sort_order", { ascending: true }),
      // Explicitly omit customer_key (HMAC secret digest) from admin query payload
      supabase
        .from("shadi_discount_redemptions")
        .select(
          "id, discount_code_id, inquiry_id, code_snapshot, market_code, package_key, currency, original_amount, discount_amount, final_amount, status, reserved_at, reserved_until, redeemed_at, released_at, release_reason, created_at"
        )
        .eq("inquiry_id", id)
        .maybeSingle(),
    ]);

    if (inqRes.error) {
      return {
        state: isSchemaMissingError(inqRes.error) ? "schema_missing" : "error",
        errorMessage: inqRes.error.message,
        inquiry: null,
        redemption: null,
        customerHistory: [],
        invitations: [],
        packages: [],
        markets: [],
      };
    }

    if (!inqRes.data) {
      return {
        state: "ready",
        inquiry: null,
        redemption: null,
        customerHistory: [],
        invitations: [],
        packages: [],
        markets: [],
      };
    }

    const inquiry = mapInquiryRow(inqRes.data);
    const phoneKey = normalizePhoneKey(inquiry.whatsappNumber);
    const allInquiries = (allInqRes.data || []).map(mapInquiryRow);
    const customerHistory = allInquiries.filter((other) => {
      if (other.id === inquiry.id) return false;
      if (phoneKey.length >= 6 && normalizePhoneKey(other.whatsappNumber) === phoneKey) {
        return true;
      }
      return other.inquiryCode === inquiry.inquiryCode;
    });

    return {
      state: "ready",
      inquiry,
      redemption: redRes.error || !redRes.data ? null : mapDiscountRedemptionRow(redRes.data),
      customerHistory,
      invitations: invRes.error ? [] : (invRes.data || []).map(mapInvitationRow),
      packages: pkgRes.error ? [] : (pkgRes.data || []).map(mapPackageRow),
      markets: mktRes.error ? [] : (mktRes.data || []).map(mapMarketRow),
    };
  } catch (err) {
    return {
      state: "error",
      errorMessage: err instanceof Error ? err.message : "Database error.",
      inquiry: null,
      redemption: null,
      customerHistory: [],
      invitations: [],
      packages: [],
      markets: [],
    };
  }
}

export async function getInvitationsData(): Promise<{
  state: ShadiDbState;
  errorMessage?: string;
  invitations: ShadiInvitationListItem[];
}> {
  if (!isSupabasePublicConfigured()) {
    return { state: "unconfigured", invitations: [] };
  }

  try {
    const supabase = await createShadiServerClient();
    const [invRes, evtRes, inqRes] = await Promise.all([
      supabase
        .from("shadi_invitations")
        .select("*")
        .order("created_at", { ascending: false }),
      supabase.from("shadi_events").select("id, invitation_id"),
      supabase
        .from("shadi_inquiries")
        .select("invitation_id, customer_name, inquiry_code"),
    ]);

    if (invRes.error) {
      return {
        state: isSchemaMissingError(invRes.error) ? "schema_missing" : "error",
        errorMessage: invRes.error.message,
        invitations: [],
      };
    }

    const eventCounts = new Map<string, number>();
    for (const ev of evtRes.data || []) {
      const invId = ev.invitation_id as string;
      eventCounts.set(invId, (eventCounts.get(invId) || 0) + 1);
    }

    const inquiryByInv = new Map<string, { name: string; code: string }>();
    for (const inq of inqRes.data || []) {
      const invId = inq.invitation_id as string | null;
      if (invId && !inquiryByInv.has(invId)) {
        inquiryByInv.set(invId, {
          name: inq.customer_name as string,
          code: inq.inquiry_code as string,
        });
      }
    }

    const invitations: ShadiInvitationListItem[] = (invRes.data || []).map(
      (row) => {
        const base = mapInvitationRow(row);
        const linked = inquiryByInv.get(base.id);
        return {
          ...base,
          eventCount: eventCounts.get(base.id) || 0,
          linkedCustomerName: linked?.name ?? null,
          linkedInquiryCode: linked?.code ?? null,
        };
      }
    );

    return { state: "ready", invitations };
  } catch (err) {
    return {
      state: "error",
      errorMessage: err instanceof Error ? err.message : "Database error.",
      invitations: [],
    };
  }
}

export async function getInvitationDetailData(id: string): Promise<{
  state: ShadiDbState;
  errorMessage?: string;
  invitation: ShadiInvitation | null;
  events: ShadiEvent[];
  linkedInquiries: ShadiInquiry[];
  packages: ShadiPackage[];
}> {
  if (!isSupabasePublicConfigured()) {
    return {
      state: "unconfigured",
      invitation: null,
      events: [],
      linkedInquiries: [],
      packages: [],
    };
  }

  try {
    const supabase = await createShadiServerClient();
    const [invRes, evtRes, inqRes, pkgRes] = await Promise.all([
      supabase.from("shadi_invitations").select("*").eq("id", id).maybeSingle(),
      supabase
        .from("shadi_events")
        .select("*")
        .eq("invitation_id", id)
        .order("sort_order", { ascending: true })
        .order("event_date", { ascending: true }),
      supabase.from("shadi_inquiries").select("*").eq("invitation_id", id),
      supabase
        .from("shadi_packages")
        .select("*")
        .order("sort_order", { ascending: true }),
    ]);

    if (invRes.error) {
      return {
        state: isSchemaMissingError(invRes.error) ? "schema_missing" : "error",
        errorMessage: invRes.error.message,
        invitation: null,
        events: [],
        linkedInquiries: [],
        packages: [],
      };
    }

    return {
      state: "ready",
      invitation: invRes.data ? mapInvitationRow(invRes.data) : null,
      events: evtRes.error ? [] : (evtRes.data || []).map(mapEventRow),
      linkedInquiries: inqRes.error ? [] : (inqRes.data || []).map(mapInquiryRow),
      packages: pkgRes.error ? [] : (pkgRes.data || []).map(mapPackageRow),
    };
  } catch (err) {
    return {
      state: "error",
      errorMessage: err instanceof Error ? err.message : "Database error.",
      invitation: null,
      events: [],
      linkedInquiries: [],
      packages: [],
    };
  }
}

export async function getPricingConfigData(): Promise<{
  state: ShadiDbState;
  errorMessage?: string;
  packages: ShadiPackage[];
  markets: ShadiMarket[];
  prices: ShadiMarketPrice[];
}> {
  if (!isSupabasePublicConfigured()) {
    return { state: "unconfigured", packages: [], markets: [], prices: [] };
  }

  try {
    const supabase = await createShadiServerClient();
    const [pkgRes, mktRes, priceRes] = await Promise.all([
      supabase.from("shadi_packages").select("*").order("sort_order", { ascending: true }),
      supabase.from("shadi_markets").select("*").order("sort_order", { ascending: true }),
      supabase.from("shadi_market_prices").select("*"),
    ]);

    const err = pkgRes.error || mktRes.error || priceRes.error;
    if (err) {
      return {
        state: isSchemaMissingError(err) ? "schema_missing" : "error",
        errorMessage: err.message,
        packages: [],
        markets: [],
        prices: [],
      };
    }

    return {
      state: "ready",
      packages: (pkgRes.data || []).map(mapPackageRow),
      markets: (mktRes.data || []).map(mapMarketRow),
      prices: (priceRes.data || []).map(mapMarketPriceRow),
    };
  } catch (err) {
    return {
      state: "error",
      errorMessage: err instanceof Error ? err.message : "Database error.",
      packages: [],
      markets: [],
      prices: [],
    };
  }
}

export async function getDiscountCodesData(): Promise<{
  state: ShadiDbState;
  errorMessage?: string;
  discounts: ShadiDiscountCode[];
  packages: ShadiPackage[];
  markets: ShadiMarket[];
}> {
  if (!isSupabasePublicConfigured()) {
    return {
      state: "unconfigured",
      discounts: [],
      packages: [],
      markets: [],
    };
  }

  try {
    const supabase = await createShadiServerClient();
    const [discRes, pkgRes, mktRes] = await Promise.all([
      supabase
        .from("shadi_discount_codes")
        .select("*")
        .order("created_at", { ascending: false }),
      supabase
        .from("shadi_packages")
        .select("*")
        .order("sort_order", { ascending: true }),
      supabase
        .from("shadi_markets")
        .select("*")
        .order("sort_order", { ascending: true }),
    ]);

    if (discRes.error) {
      return {
        state: isSchemaMissingError(discRes.error) ? "schema_missing" : "error",
        errorMessage: discRes.error.message,
        discounts: [],
        packages: [],
        markets: [],
      };
    }

    return {
      state: "ready",
      discounts: (discRes.data || []).map(mapDiscountCodeRow),
      packages: pkgRes.error ? [] : (pkgRes.data || []).map(mapPackageRow),
      markets: mktRes.error ? [] : (mktRes.data || []).map(mapMarketRow),
    };
  } catch (err) {
    return {
      state: "error",
      errorMessage: err instanceof Error ? err.message : "Database error.",
      discounts: [],
      packages: [],
      markets: [],
    };
  }
}
