export type ShadiInvitationType =
  | "wedding"
  | "baat_pakki"
  | "engagement"
  | "custom";

export type ShadiPackageTier = string;

export type ShadiPublicationStatus =
  | "draft"
  | "published"
  | "expired"
  | "archived";

export type ShadiInquiryStatus =
  | "new"
  | "contacted"
  | "confirmed"
  | "paid"
  | "in_progress"
  | "live"
  | "completed"
  | "declined"
  | "cancelled";

export type ShadiDiscountCodeType = "promo" | "referral";
export type ShadiDiscountValueType = "percent" | "fixed";
export type ShadiRedemptionStatus = "reserved" | "redeemed" | "released";

export type ShadiPaymentStatus =
  | "unpaid"
  | "partial"
  | "paid"
  | "refunded";

export interface ShadiThemeConfig {
  primaryColor?: string;
  accentColor?: string;
  backgroundColor?: string;
  surfaceColor?: string;
  textColor?: string;
  mutedTextColor?: string;
  borderColor?: string;
  buttonTextColor?: string;
  headingFont?: string;
  bodyFont?: string;
  [key: string]: unknown;
}

export type ShadiInvitationLanguage = "en" | "ur" | "bilingual";

export interface ShadiVisibleSections {
  countdown: boolean;
  parents: boolean;
  culturalWording: boolean;
  events: boolean;
  maps: boolean;
  calendar: boolean;
  rsvp: boolean;
  qr: boolean;
}

export const DEFAULT_VISIBLE_SECTIONS: ShadiVisibleSections = {
  countdown: true,
  parents: true,
  culturalWording: true,
  events: true,
  maps: true,
  calendar: true,
  rsvp: true,
  qr: true,
};

export interface ShadiInvitation {
  id: string;
  slug: string;
  invitationType: ShadiInvitationType;
  packageTier: ShadiPackageTier;
  themeKey: string;
  themeConfig: ShadiThemeConfig;
  coupleNames: string;
  parentsNames: string | null;
  heading: string;
  subtitle: string | null;
  culturalWording: string | null;
  language: ShadiInvitationLanguage;
  visibleSections: ShadiVisibleSections;
  isIndexable: boolean;
  referenceImageUrl: string | null;
  primaryEventDate: string | null;
  timezone: string;
  rsvpWhatsappNumber: string | null;
  showGuestCount: boolean;
  allowedEventsOverride: number | null;
  expiresAt: string | null;
  publicationStatus: ShadiPublicationStatus;
  createdAt: string;
  updatedAt: string;
}

export interface ShadiInvitationListItem extends ShadiInvitation {
  eventCount: number;
  linkedCustomerName: string | null;
  linkedInquiryCode: string | null;
}

/**
 * Subset of fields safe to return on public /shadi/[slug] pages.
 * Excludes internal audit timestamps and administrative metadata.
 */
export interface ShadiPublicInvitation {
  id: string;
  slug: string;
  invitationType: ShadiInvitationType;
  packageTier: ShadiPackageTier;
  themeKey: string;
  themeConfig: ShadiThemeConfig;
  coupleNames: string;
  parentsNames: string | null;
  heading: string;
  subtitle: string | null;
  culturalWording: string | null;
  language: ShadiInvitationLanguage;
  visibleSections: ShadiVisibleSections;
  isIndexable: boolean;
  primaryEventDate: string | null;
  timezone: string;
  rsvpWhatsappNumber: string | null;
  showGuestCount: boolean;
  expiresAt: string | null;
}

export interface ShadiEvent {
  id: string;
  invitationId: string;
  title: string;
  eventDate: string;
  startTime: string | null;
  endTime: string | null;
  timezone: string;
  venueName: string;
  venueAddress: string | null;
  googleMapsUrl: string | null;
  sortOrder: number;
  eventConfig: Record<string, unknown>;
}

export interface ShadiInquiry {
  id: string;
  inquiryCode: string;
  customerName: string;
  whatsappNumber: string;
  customerEmail: string | null;
  invitationType: ShadiInvitationType;
  packageTier: ShadiPackageTier;
  themeKey: string;
  inquiryDate: string;
  eventDate: string | null;
  marketCode: string;
  preferredCurrency: string;
  includedEvents: number | null;
  extraEventCount: number;
  requestedEvents: number | null;
  originalAmount: number | null;
  discountAmount: number;
  quotedAmount: number | null;
  finalAgreedAmount: number | null;
  discountCode: string | null;
  discountCodeId: string | null;
  inquiryStatus: ShadiInquiryStatus;
  paymentAmount: number | null;
  paymentStatus: ShadiPaymentStatus | null;
  currency: string;
  referralSource: string | null;
  preferredLanguage: ShadiInvitationLanguage;
  message: string | null;
  discountNote: string | null;
  adminNotes: string | null;
  transactionalConsent: boolean;
  marketingConsent: boolean;
  decisionAt: string | null;
  invitationId: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface ShadiDiscountCode {
  id: string;
  code: string;
  codeType: ShadiDiscountCodeType;
  label: string | null;
  discountType: ShadiDiscountValueType;
  discountValue: number;
  currency: string | null;
  applicablePackages: string[];
  applicableMarkets: string[];
  startsAt: string | null;
  expiresAt: string | null;
  usageLimit: number | null;
  perCustomerLimit: number | null;
  reservedCount: number;
  redeemedCount: number;
  isActive: boolean;
  archivedAt: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface ShadiDiscountRedemption {
  id: string;
  discountCodeId: string;
  inquiryId: string;
  codeSnapshot: string;
  marketCode: string;
  packageKey: string;
  currency: string;
  originalAmount: number;
  discountAmount: number;
  finalAmount: number;
  status: ShadiRedemptionStatus;
  reservedAt: string;
  reservedUntil: string | null;
  redeemedAt: string | null;
  releasedAt: string | null;
  releaseReason: string | null;
  createdAt: string;
}

export interface ShadiPackage {
  id: string;
  packageKey: string;
  name: string;
  description: string | null;
  maxEvents: number;
  allowedThemes: string[];
  features: string[];
  isActive: boolean;
  sortOrder: number;
}

export interface ShadiMarket {
  id: string;
  marketCode: string;
  name: string;
  currency: string;
  defaultTimezone: string;
  extraEventPrice: number | null;
  isEnabled: boolean;
  sortOrder: number;
}

export interface ShadiMarketPrice {
  id: string;
  marketId: string;
  packageId: string;
  priceAmount: number | null;
  isActive: boolean;
}

export interface RevenueByCurrency {
  currency: string;
  recordedPaid: number;
  unpaidQuoted: number;
}

export interface ShadiDashboardMetrics {
  totalInquiries: number;
  newInquiries: number;
  confirmedOrders: number;
  paidOrders: number;
  activeInvitations: number;
  expiringInvitations: number;
  revenueByCurrency: RevenueByCurrency[];
}

export type ShadiDbState = "ready" | "schema_missing" | "unconfigured" | "error";

export const INVITATION_TYPE_LABELS: Record<ShadiInvitationType, string> = {
  wedding: "Wedding",
  baat_pakki: "Baat Pakki",
  engagement: "Engagement",
  custom: "Custom",
};

export const INQUIRY_STATUS_LABELS: Record<ShadiInquiryStatus, string> = {
  new: "New Inquiry (Pending)",
  contacted: "Contacted",
  confirmed: "Confirmed",
  paid: "Paid",
  in_progress: "In Progress",
  live: "Live",
  completed: "Completed",
  declined: "Declined",
  cancelled: "Cancelled",
};

export const PAYMENT_STATUS_LABELS: Record<ShadiPaymentStatus, string> = {
  unpaid: "Unpaid",
  partial: "Partially Paid",
  paid: "Paid",
  refunded: "Refunded",
};

export const PUBLICATION_STATUS_LABELS: Record<ShadiPublicationStatus, string> = {
  draft: "Draft",
  published: "Published",
  expired: "Expired",
  archived: "Archived",
};
