import {
  DEFAULT_VISIBLE_SECTIONS,
  type ShadiDiscountCode,
  type ShadiDiscountCodeType,
  type ShadiDiscountRedemption,
  type ShadiDiscountValueType,
  type ShadiEvent,
  type ShadiInquiry,
  type ShadiInquiryStatus,
  type ShadiInvitation,
  type ShadiInvitationLanguage,
  type ShadiInvitationType,
  type ShadiMarket,
  type ShadiMarketPrice,
  type ShadiPackage,
  type ShadiPaymentStatus,
  type ShadiPublicInvitation,
  type ShadiPublicationStatus,
  type ShadiRedemptionStatus,
  type ShadiThemeConfig,
  type ShadiVisibleSections,
} from "./types";

type Row = Record<string, unknown>;

function asString(v: unknown, fallback = ""): string {
  return typeof v === "string" ? v : fallback;
}

function asNullableString(v: unknown): string | null {
  return typeof v === "string" && v.length > 0 ? v : null;
}

function asNullableNumber(v: unknown): number | null {
  if (v === null || v === undefined || v === "") return null;
  const n = typeof v === "number" ? v : Number(v);
  return Number.isFinite(n) ? n : null;
}

function asStringArray(v: unknown): string[] {
  return Array.isArray(v) ? v.filter((x): x is string => typeof x === "string") : [];
}

function asVisibleSections(v: unknown): ShadiVisibleSections {
  if (!v || typeof v !== "object") return { ...DEFAULT_VISIBLE_SECTIONS };
  const obj = v as Record<string, unknown>;
  return {
    countdown: obj.countdown !== false,
    parents: obj.parents !== false,
    culturalWording: obj.culturalWording !== false,
    events: obj.events !== false,
    maps: obj.maps !== false,
    calendar: obj.calendar !== false,
    rsvp: obj.rsvp !== false,
    qr: obj.qr !== false,
  };
}

function asLanguage(v: unknown): ShadiInvitationLanguage {
  if (v === "ur" || v === "bilingual" || v === "en") return v;
  return "en";
}

export function mapInquiryRow(row: Row): ShadiInquiry {
  return {
    id: asString(row.id),
    inquiryCode: asString(row.inquiry_code),
    customerName: asString(row.customer_name),
    whatsappNumber: asString(row.whatsapp_number),
    customerEmail: asNullableString(row.customer_email),
    invitationType: asString(row.invitation_type, "wedding") as ShadiInvitationType,
    packageTier: asString(row.package_tier),
    themeKey: asString(row.theme_key),
    inquiryDate: asString(row.inquiry_date),
    eventDate: asNullableString(row.event_date),
    marketCode: asString(row.market_code, "PK"),
    preferredCurrency: asString(row.preferred_currency, asString(row.currency, "PKR")),
    includedEvents: asNullableNumber(row.included_events),
    extraEventCount: asNullableNumber(row.extra_event_count) ?? 0,
    requestedEvents: asNullableNumber(row.requested_events),
    originalAmount: asNullableNumber(row.original_amount),
    discountAmount: asNullableNumber(row.discount_amount) ?? 0,
    quotedAmount: asNullableNumber(row.quoted_amount),
    finalAgreedAmount: asNullableNumber(row.final_agreed_amount),
    discountCode: asNullableString(row.discount_code),
    discountCodeId: asNullableString(row.discount_code_id),
    inquiryStatus: asString(row.inquiry_status, "new") as ShadiInquiryStatus,
    paymentAmount: asNullableNumber(row.payment_amount),
    paymentStatus: asNullableString(row.payment_status) as ShadiPaymentStatus | null,
    currency: asString(row.currency, "PKR"),
    referralSource: asNullableString(row.referral_source),
    preferredLanguage: asLanguage(row.preferred_language),
    message: asNullableString(row.message),
    discountNote: asNullableString(row.discount_note),
    adminNotes: asNullableString(row.admin_notes),
    transactionalConsent: row.transactional_consent !== false,
    marketingConsent: Boolean(row.marketing_consent),
    decisionAt: asNullableString(row.decision_at),
    invitationId: asNullableString(row.invitation_id),
    createdAt: asString(row.created_at),
    updatedAt: asString(row.updated_at),
  };
}

export function mapDiscountCodeRow(row: Row): ShadiDiscountCode {
  return {
    id: asString(row.id),
    code: asString(row.code),
    codeType: (row.code_type === "referral" ? "referral" : "promo") as ShadiDiscountCodeType,
    label: asNullableString(row.label),
    discountType: (row.discount_type === "fixed" ? "fixed" : "percent") as ShadiDiscountValueType,
    discountValue: asNullableNumber(row.discount_value) ?? 0,
    currency: asNullableString(row.currency),
    applicablePackages: asStringArray(row.applicable_packages),
    applicableMarkets: asStringArray(row.applicable_markets),
    startsAt: asNullableString(row.starts_at),
    expiresAt: asNullableString(row.expires_at),
    usageLimit: asNullableNumber(row.usage_limit),
    perCustomerLimit: asNullableNumber(row.per_customer_limit),
    reservedCount: asNullableNumber(row.reserved_count) ?? 0,
    redeemedCount: asNullableNumber(row.redeemed_count) ?? 0,
    isActive: Boolean(row.is_active),
    archivedAt: asNullableString(row.archived_at),
    createdAt: asString(row.created_at),
    updatedAt: asString(row.updated_at),
  };
}

export function mapDiscountRedemptionRow(row: Row): ShadiDiscountRedemption {
  return {
    id: asString(row.id),
    discountCodeId: asString(row.discount_code_id),
    inquiryId: asString(row.inquiry_id),
    codeSnapshot: asString(row.code_snapshot),
    marketCode: asString(row.market_code),
    packageKey: asString(row.package_key),
    currency: asString(row.currency),
    originalAmount: asNullableNumber(row.original_amount) ?? 0,
    discountAmount: asNullableNumber(row.discount_amount) ?? 0,
    finalAmount: asNullableNumber(row.final_amount) ?? 0,
    status: asString(row.status, "reserved") as ShadiRedemptionStatus,
    reservedAt: asString(row.reserved_at),
    reservedUntil: asNullableString(row.reserved_until),
    redeemedAt: asNullableString(row.redeemed_at),
    releasedAt: asNullableString(row.released_at),
    releaseReason: asNullableString(row.release_reason),
    createdAt: asString(row.created_at),
  };
}

export function mapInvitationRow(row: Row): ShadiInvitation {
  return {
    id: asString(row.id),
    slug: asString(row.slug),
    invitationType: asString(row.invitation_type, "wedding") as ShadiInvitationType,
    packageTier: asString(row.package_tier),
    themeKey: asString(row.theme_key),
    themeConfig:
      row.theme_config && typeof row.theme_config === "object"
        ? (row.theme_config as ShadiThemeConfig)
        : {},
    coupleNames: asString(row.couple_names),
    parentsNames: asNullableString(row.parents_names),
    heading: asString(row.heading),
    subtitle: asNullableString(row.subtitle),
    culturalWording: asNullableString(row.cultural_wording),
    language: asLanguage(row.language),
    visibleSections: asVisibleSections(row.visible_sections),
    isIndexable: Boolean(row.is_indexable),
    referenceImageUrl: asNullableString(row.reference_image_url),
    primaryEventDate: asNullableString(row.primary_event_date),
    timezone: asString(row.timezone, "Asia/Karachi"),
    rsvpWhatsappNumber: asNullableString(row.rsvp_whatsapp_number),
    showGuestCount: Boolean(row.show_guest_count),
    allowedEventsOverride: asNullableNumber(row.allowed_events_override),
    expiresAt: asNullableString(row.expires_at),
    publicationStatus: asString(row.publication_status, "draft") as ShadiPublicationStatus,
    createdAt: asString(row.created_at),
    updatedAt: asString(row.updated_at),
  };
}

export function mapPublicInvitationRow(row: Row): ShadiPublicInvitation {
  return {
    id: asString(row.id),
    slug: asString(row.slug),
    invitationType: asString(row.invitation_type, "wedding") as ShadiInvitationType,
    packageTier: asString(row.package_tier),
    themeKey: asString(row.theme_key),
    themeConfig:
      row.theme_config && typeof row.theme_config === "object"
        ? (row.theme_config as ShadiThemeConfig)
        : {},
    coupleNames: asString(row.couple_names),
    parentsNames: asNullableString(row.parents_names),
    heading: asString(row.heading),
    subtitle: asNullableString(row.subtitle),
    culturalWording: asNullableString(row.cultural_wording),
    language: asLanguage(row.language),
    visibleSections: asVisibleSections(row.visible_sections),
    isIndexable: Boolean(row.is_indexable),
    primaryEventDate: asNullableString(row.primary_event_date),
    timezone: asString(row.timezone, "Asia/Karachi"),
    rsvpWhatsappNumber: asNullableString(row.rsvp_whatsapp_number),
    showGuestCount: Boolean(row.show_guest_count),
    expiresAt: asNullableString(row.expires_at),
  };
}

export function mapEventRow(row: Row): ShadiEvent {
  return {
    id: asString(row.id),
    invitationId: asString(row.invitation_id),
    title: asString(row.title),
    eventDate: asString(row.event_date),
    startTime: asNullableString(row.start_time),
    endTime: asNullableString(row.end_time),
    timezone: asString(row.timezone, "Asia/Karachi"),
    venueName: asString(row.venue_name),
    venueAddress: asNullableString(row.venue_address),
    googleMapsUrl: asNullableString(row.google_maps_url),
    sortOrder: typeof row.sort_order === "number" ? row.sort_order : Number(row.sort_order) || 0,
    eventConfig:
      row.event_config && typeof row.event_config === "object"
        ? (row.event_config as Record<string, unknown>)
        : {},
  };
}

export function mapPackageRow(row: Row): ShadiPackage {
  return {
    id: asString(row.id),
    packageKey: asString(row.package_key),
    name: asString(row.name),
    description: asNullableString(row.description),
    maxEvents: typeof row.max_events === "number" ? row.max_events : Number(row.max_events) || 1,
    allowedThemes: asStringArray(row.allowed_themes),
    features: asStringArray(row.features),
    isActive: Boolean(row.is_active),
    sortOrder: typeof row.sort_order === "number" ? row.sort_order : Number(row.sort_order) || 0,
  };
}

export function mapMarketRow(row: Row): ShadiMarket {
  return {
    id: asString(row.id),
    marketCode: asString(row.market_code),
    name: asString(row.name),
    currency: asString(row.currency),
    defaultTimezone: asString(row.default_timezone, "Asia/Karachi"),
    extraEventPrice: asNullableNumber(row.extra_event_price),
    isEnabled: Boolean(row.is_enabled),
    sortOrder: typeof row.sort_order === "number" ? row.sort_order : Number(row.sort_order) || 0,
  };
}

export function mapMarketPriceRow(row: Row): ShadiMarketPrice {
  return {
    id: asString(row.id),
    marketId: asString(row.market_id),
    packageId: asString(row.package_id),
    priceAmount: asNullableNumber(row.price_amount),
    isActive: Boolean(row.is_active),
  };
}

export function isSchemaMissingError(err: { code?: string; message?: string } | null): boolean {
  if (!err) return false;
  const code = err.code || "";
  const msg = (err.message || "").toLowerCase();
  return (
    code === "PGRST205" ||
    code === "42P01" ||
    code === "42703" ||
    msg.includes("does not exist") ||
    msg.includes("could not find the table") ||
    msg.includes("schema cache")
  );
}
