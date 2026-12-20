import { createClient } from "@supabase/supabase-js";
import { getSupabasePublishableKey, getSupabaseUrl, isSupabasePublicConfigured } from "./supabase/env";
import { createShadiAdminClient } from "./supabase/admin";
import { DEMO_EVENTS, DEMO_INVITATION, DEMO_INVITATION_SLUG } from "./demo";
import {
  mapEventRow,
  mapMarketPriceRow,
  mapMarketRow,
  mapPackageRow,
  mapPublicInvitationRow,
} from "./mappers";
import type {
  ShadiEvent,
  ShadiMarket,
  ShadiMarketPrice,
  ShadiPackage,
  ShadiPublicInvitation,
} from "./types";

/**
 * Fetches a published, non-expired public invitation by slug.
 * Uses only the public/publishable key so Postgres RLS guarantees that
 * draft, archived, and expired invitations are never exposed.
 */
export async function getPublicInvitationBySlug(slug: string): Promise<{
  status: "found" | "not_found" | "expired" | "unconfigured";
  invitation: ShadiPublicInvitation | null;
  events: ShadiEvent[];
}> {
  if (slug === DEMO_INVITATION_SLUG) {
    return {
      status: "found",
      invitation: DEMO_INVITATION,
      events: DEMO_EVENTS,
    };
  }

  if (!isSupabasePublicConfigured()) {
    return { status: "unconfigured", invitation: null, events: [] };
  }

  try {
    const supabase = createClient(getSupabaseUrl(), getSupabasePublishableKey(), {
      auth: { autoRefreshToken: false, persistSession: false },
    });

    const { data: invRow, error: invError } = await supabase
      .from("shadi_invitations")
      .select(
        "id, slug, invitation_type, package_tier, theme_key, theme_config, couple_names, parents_names, heading, subtitle, cultural_wording, language, visible_sections, is_indexable, primary_event_date, timezone, rsvp_whatsapp_number, show_guest_count, expires_at, publication_status"
      )
      .eq("slug", slug)
      .maybeSingle();

    if (invError || !invRow) {
      return { status: "not_found", invitation: null, events: [] };
    }

    if (invRow.publication_status !== "published") {
      return { status: "not_found", invitation: null, events: [] };
    }

    if (invRow.expires_at && Date.parse(String(invRow.expires_at)) <= Date.now()) {
      return { status: "expired", invitation: null, events: [] };
    }

    const { data: evtRows } = await supabase
      .from("shadi_events")
      .select(
        "id, invitation_id, title, event_date, start_time, end_time, timezone, venue_name, venue_address, google_maps_url, sort_order, event_config"
      )
      .eq("invitation_id", invRow.id)
      .order("sort_order", { ascending: true })
      .order("event_date", { ascending: true });

    return {
      status: "found",
      invitation: mapPublicInvitationRow(invRow),
      events: (evtRows || []).map(mapEventRow),
    };
  } catch {
    return { status: "not_found", invitation: null, events: [] };
  }
}

export interface PublicPricingCatalog {
  source: "database" | "defaults";
  packages: ShadiPackage[];
  markets: ShadiMarket[];
  prices: ShadiMarketPrice[];
}

const FALLBACK_PACKAGES: ShadiPackage[] = [
  {
    id: "pkg-essential",
    packageKey: "essential",
    name: "Essential",
    description: "One fixed Cinorium signature Green theme with one event.",
    maxEvents: 1,
    allowedThemes: ["signature-green"],
    features: [
      "One fixed Cinorium signature Green theme",
      "One event",
      "Countdown",
      "Maps",
      "Calendar",
      "WhatsApp RSVP",
      "QR code",
    ],
    isActive: true,
    sortOrder: 1,
  },
  {
    id: "pkg-classic",
    packageKey: "classic",
    name: "Classic",
    description: "Choice of three themes and up to three events.",
    maxEvents: 3,
    allowedThemes: ["royal-gold", "minimal", "floral"],
    features: [
      "Three available themes: Royal Gold, Minimal and Floral",
      "Up to three events",
      "Event-specific Maps and calendar",
      "Multi-event WhatsApp RSVP",
    ],
    isActive: true,
    sortOrder: 2,
  },
  {
    id: "pkg-signature",
    packageKey: "signature",
    name: "Signature",
    description: "Custom styling, premium personalization, and up to five events.",
    maxEvents: 5,
    allowedThemes: ["custom"],
    features: [
      "Custom colors and typography",
      "Premium personalization",
      "Up to five events, subject to owner configuration",
      "Optional reference image",
      "Priority setup",
    ],
    isActive: true,
    sortOrder: 3,
  },
];

const FALLBACK_MARKETS: ShadiMarket[] = [
  {
    id: "mkt-pk",
    marketCode: "PK",
    name: "Pakistan",
    currency: "PKR",
    defaultTimezone: "Asia/Karachi",
    extraEventPrice: 300,
    isEnabled: true,
    sortOrder: 1,
  },
  {
    id: "mkt-us",
    marketCode: "US",
    name: "United States",
    currency: "USD",
    defaultTimezone: "America/New_York",
    extraEventPrice: null,
    isEnabled: false,
    sortOrder: 2,
  },
  {
    id: "mkt-gb",
    marketCode: "GB",
    name: "United Kingdom",
    currency: "GBP",
    defaultTimezone: "Europe/London",
    extraEventPrice: null,
    isEnabled: false,
    sortOrder: 3,
  },
  {
    id: "mkt-sg",
    marketCode: "SG",
    name: "Singapore",
    currency: "SGD",
    defaultTimezone: "Asia/Singapore",
    extraEventPrice: null,
    isEnabled: false,
    sortOrder: 4,
  },
];

const FALLBACK_PRICES: ShadiMarketPrice[] = [
  { id: "pr-pk-ess", marketId: "mkt-pk", packageId: "pkg-essential", priceAmount: 1200, isActive: true },
  { id: "pr-pk-cls", marketId: "mkt-pk", packageId: "pkg-classic", priceAmount: 1800, isActive: true },
  { id: "pr-pk-sig", marketId: "mkt-pk", packageId: "pkg-signature", priceAmount: 3000, isActive: true },
];

/**
 * Server-side loader for the public /shadi landing page catalog.
 * Reads admin-configured packages, enabled markets, and explicit market prices.
 * Falls back cleanly to agreed Pakistan PKR defaults if migrations are not yet applied;
 * never invents international prices.
 */
export async function getPublicPricingCatalog(): Promise<PublicPricingCatalog> {
  const hasServiceKey = Boolean(
    process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.SUPABASE_SECRET_KEY
  );
  if (!isSupabasePublicConfigured() || !hasServiceKey) {
    return {
      source: "defaults",
      packages: FALLBACK_PACKAGES,
      markets: FALLBACK_MARKETS,
      prices: FALLBACK_PRICES,
    };
  }

  try {
    const admin = createShadiAdminClient();
    const [pkgRes, mktRes, priceRes] = await Promise.all([
      admin
        .from("shadi_packages")
        .select("*")
        .eq("is_active", true)
        .order("sort_order", { ascending: true }),
      admin
        .from("shadi_markets")
        .select("*")
        .order("sort_order", { ascending: true }),
      admin.from("shadi_market_prices").select("*").eq("is_active", true),
    ]);

    if (pkgRes.error || mktRes.error || priceRes.error || !pkgRes.data?.length) {
      return {
        source: "defaults",
        packages: FALLBACK_PACKAGES,
        markets: FALLBACK_MARKETS,
        prices: FALLBACK_PRICES,
      };
    }

    return {
      source: "database",
      packages: pkgRes.data.map(mapPackageRow),
      markets: (mktRes.data || []).map(mapMarketRow),
      prices: (priceRes.data || []).map(mapMarketPriceRow),
    };
  } catch {
    return {
      source: "defaults",
      packages: FALLBACK_PACKAGES,
      markets: FALLBACK_MARKETS,
      prices: FALLBACK_PRICES,
    };
  }
}
