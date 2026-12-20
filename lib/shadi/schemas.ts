import { z } from "zod";
import { isValidIanaTimezone } from "./timezones";

const optionalTrimmedString = (maxLen: number) =>
  z
    .string()
    .trim()
    .max(maxLen)
    .optional()
    .nullable()
    .transform((v) => (v && v.length > 0 ? v : null));

const optionalDateString = z
  .string()
  .trim()
  .optional()
  .nullable()
  .transform((v) => (v && v.length > 0 ? v : null))
  .refine(
    (v) => v === null || /^\d{4}-\d{2}-\d{2}$/.test(v),
    "Date must use YYYY-MM-DD format."
  );

const optionalTimeString = z
  .string()
  .trim()
  .optional()
  .nullable()
  .transform((v) => (v && v.length > 0 ? v : null))
  .refine(
    (v) => v === null || /^\d{2}:\d{2}(:\d{2})?$/.test(v),
    "Time must use HH:MM format."
  );

const optionalNullableAmount = z
  .union([z.number(), z.string(), z.null(), z.undefined()])
  .transform((val) => {
    if (val === null || val === undefined || val === "") return null;
    const parsed = typeof val === "number" ? val : Number(val);
    return Number.isFinite(parsed) ? parsed : Number.NaN;
  })
  .refine(
    (v) => v === null || (Number.isFinite(v) && v >= 0 && v <= 999999999),
    "Amount must be a valid non-negative number."
  );

const ianaTimezoneSchema = z
  .string()
  .trim()
  .min(1, "Timezone is required.")
  .max(80)
  .refine(isValidIanaTimezone, "Must be a valid IANA timezone identifier.");

export const invitationTypeSchema = z.enum([
  "wedding",
  "baat_pakki",
  "engagement",
  "custom",
]);

export const inquiryStatusSchema = z.enum([
  "new",
  "contacted",
  "confirmed",
  "paid",
  "in_progress",
  "live",
  "completed",
  "declined",
  "cancelled",
]);

const safeCssColorSchema = z
  .string()
  .trim()
  .refine(
    (v) =>
      /^#(?:[0-9a-fA-F]{3}|[0-9a-fA-F]{4}|[0-9a-fA-F]{6}|[0-9a-fA-F]{8})$/.test(v) ||
      /^rgba?\(\s*\d{1,3}\s*,\s*\d{1,3}\s*,\s*\d{1,3}(?:\s*,\s*(?:0|1|0?\.\d+))?\s*\)$/.test(v),
    "Color must be a valid hex (#RGB/#RRGGBB/#RRGGBBAA) or rgb()/rgba() value."
  );

export const themeConfigSchema = z
  .object({
    primaryColor: safeCssColorSchema.optional(),
    accentColor: safeCssColorSchema.optional(),
    backgroundColor: safeCssColorSchema.optional(),
    surfaceColor: safeCssColorSchema.optional(),
    textColor: safeCssColorSchema.optional(),
    mutedTextColor: safeCssColorSchema.optional(),
    borderColor: safeCssColorSchema.optional(),
    buttonTextColor: safeCssColorSchema.optional(),
    headingFont: z.enum(["serif", "sans"]).optional(),
    bodyFont: z.enum(["serif", "sans"]).optional(),
  })
  .strict();

export const discountCodeFormatSchema = z
  .string()
  .trim()
  .toUpperCase()
  .regex(
    /^[A-Z0-9_-]{3,40}$/,
    "Discount code must be 3–40 characters (letters, numbers, hyphen, or underscore)."
  );

export const createDiscountCodeSchema = z
  .object({
    code: discountCodeFormatSchema,
    codeType: z.enum(["promo", "referral"]).default("promo"),
    label: optionalTrimmedString(150),
    discountType: z.enum(["percent", "fixed"]),
    discountValue: z.coerce
      .number()
      .finite()
      .positive("Discount value must be greater than 0."),
    currency: z
      .string()
      .trim()
      .toUpperCase()
      .regex(/^[A-Z]{3}$/, "Currency must be a 3-letter ISO code.")
      .optional()
      .nullable()
      .transform((v) => (v && v.length > 0 ? v : null)),
    applicablePackages: z.array(z.string().trim().min(1).max(40)).optional().default([]),
    applicableMarkets: z
      .array(z.string().trim().toUpperCase().regex(/^[A-Z]{2,5}$/))
      .optional()
      .default([]),
    startsAt: z
      .string()
      .trim()
      .optional()
      .nullable()
      .transform((v) => (v && v.length > 0 ? v : null))
      .refine((v) => v === null || !Number.isNaN(Date.parse(v)), "Invalid start date."),
    expiresAt: z
      .string()
      .trim()
      .optional()
      .nullable()
      .transform((v) => (v && v.length > 0 ? v : null))
      .refine((v) => v === null || !Number.isNaN(Date.parse(v)), "Invalid expiry date."),
    usageLimit: z
      .union([z.number(), z.string(), z.null(), z.undefined()])
      .transform((v) => (v === null || v === undefined || v === "" ? null : Number(v)))
      .refine(
        (v) => v === null || (Number.isInteger(v) && v >= 1 && v <= 1000000),
        "Usage limit must be a positive whole number."
      ),
    perCustomerLimit: z
      .union([z.number(), z.string(), z.null(), z.undefined()])
      .transform((v) => (v === null || v === undefined || v === "" ? null : Number(v)))
      .refine(
        (v) => v === null || (Number.isInteger(v) && v >= 1 && v <= 1000),
        "Per-customer limit must be a positive whole number."
      ),
    isActive: z.boolean().optional().default(true),
  })
  .superRefine((val, ctx) => {
    if (val.discountType === "percent") {
      if (val.discountValue > 100) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: "Percentage discount cannot exceed 100%.",
          path: ["discountValue"],
        });
      }
      if (val.currency !== null) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: "Percentage discounts must leave currency empty.",
          path: ["currency"],
        });
      }
    } else if (val.discountType === "fixed" && !val.currency) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: "Fixed-amount discounts must specify a currency (e.g., PKR, USD).",
        path: ["currency"],
      });
    }
    if (
      val.startsAt &&
      val.expiresAt &&
      Date.parse(val.expiresAt) <= Date.parse(val.startsAt)
    ) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: "Expiry date must be after start date.",
        path: ["expiresAt"],
      });
    }
  });

export const updateDiscountCodeSchema = z.object({
  codeType: z.enum(["promo", "referral"]).optional(),
  label: optionalTrimmedString(150),
  discountType: z.enum(["percent", "fixed"]).optional(),
  discountValue: z.coerce.number().finite().positive().optional(),
  currency: z
    .string()
    .trim()
    .toUpperCase()
    .regex(/^[A-Z]{3}$/)
    .optional()
    .nullable()
    .transform((v) => (v === undefined ? undefined : v && v.length > 0 ? v : null)),
  applicablePackages: z.array(z.string().trim().min(1).max(40)).optional(),
  applicableMarkets: z
    .array(z.string().trim().toUpperCase().regex(/^[A-Z]{2,5}$/))
    .optional(),
  startsAt: z
    .string()
    .trim()
    .optional()
    .nullable()
    .transform((v) => (v === undefined ? undefined : v && v.length > 0 ? v : null)),
  expiresAt: z
    .string()
    .trim()
    .optional()
    .nullable()
    .transform((v) => (v === undefined ? undefined : v && v.length > 0 ? v : null)),
  usageLimit: z
    .union([z.number(), z.string(), z.null(), z.undefined()])
    .transform((v) =>
      v === undefined ? undefined : v === null || v === "" ? null : Number(v)
    )
    .refine(
      (v) => v === undefined || v === null || (Number.isInteger(v) && v >= 1 && v <= 1000000),
      "Usage limit must be a positive whole number."
    ),
  perCustomerLimit: z
    .union([z.number(), z.string(), z.null(), z.undefined()])
    .transform((v) =>
      v === undefined ? undefined : v === null || v === "" ? null : Number(v)
    )
    .refine(
      (v) => v === undefined || v === null || (Number.isInteger(v) && v >= 1 && v <= 1000),
      "Per-customer limit must be a positive whole number."
    ),
  isActive: z.boolean().optional(),
  archived: z.boolean().optional(),
});

export const validateDiscountSchema = z.object({
  code: discountCodeFormatSchema,
  marketCode: z
    .string()
    .trim()
    .toUpperCase()
    .regex(/^[A-Z]{2,5}$/, "Invalid market selection."),
  packageKey: z.string().trim().min(1).max(40),
  totalEvents: z.number().int().min(1).max(20).optional(),
  whatsappNumber: z.string().trim().max(40).optional().nullable(),
});

export const paymentStatusSchema = z.enum([
  "unpaid",
  "partial",
  "paid",
  "refunded",
]);

export const publicationStatusSchema = z.enum([
  "draft",
  "published",
  "expired",
  "archived",
]);

export const createInquirySchema = z.object({
  customerName: z.string().trim().min(2, "Customer name is required.").max(150),
  whatsappNumber: z.string().trim().min(6, "WhatsApp number is required.").max(40),
  invitationType: invitationTypeSchema.default("wedding"),
  packageTier: z.string().trim().min(1, "Package is required.").max(50),
  themeKey: z.string().trim().min(1, "Theme is required.").max(80),
  eventDate: optionalDateString,
  marketCode: z
    .string()
    .trim()
    .toUpperCase()
    .regex(/^[A-Z]{2,5}$/, "Invalid market code.")
    .default("PK"),
  preferredCurrency: z
    .string()
    .trim()
    .toUpperCase()
    .regex(/^[A-Z]{3}$/, "Currency must be a 3-letter ISO code.")
    .default("PKR"),
  quotedAmount: optionalNullableAmount,
  finalAgreedAmount: optionalNullableAmount,
  customerEmail: z
    .string()
    .trim()
    .max(180)
    .optional()
    .nullable()
    .transform((v) => (v && v.length > 0 ? v : null))
    .refine(
      (v) => v === null || /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v),
      "Please enter a valid email address."
    ),
  inquiryStatus: inquiryStatusSchema.default("new"),
  paymentStatus: paymentStatusSchema.nullable().optional().default("unpaid"),
  paymentAmount: optionalNullableAmount,
  currency: z
    .string()
    .trim()
    .toUpperCase()
    .regex(/^[A-Z]{3}$/, "Currency must be a 3-letter ISO code.")
    .default("PKR"),
  referralSource: optionalTrimmedString(120),
  discountNote: optionalTrimmedString(500),
  adminNotes: optionalTrimmedString(4000),
  invitationId: z.string().uuid().optional().nullable(),
});

export const updateInquirySchema = createInquirySchema.partial();

export const invitationLanguageSchema = z.enum(["en", "ur", "bilingual"]);

export const visibleSectionsSchema = z.object({
  countdown: z.boolean().default(true),
  parents: z.boolean().default(true),
  culturalWording: z.boolean().default(true),
  events: z.boolean().default(true),
  maps: z.boolean().default(true),
  calendar: z.boolean().default(true),
  rsvp: z.boolean().default(true),
  qr: z.boolean().default(true),
});

export const publicInquirySchema = z.object({
  customerName: z.string().trim().min(2, "Please enter your name.").max(150),
  whatsappNumber: z
    .string()
    .trim()
    .min(7, "Please enter a valid WhatsApp number with country code.")
    .max(40),
  customerEmail: z
    .string()
    .trim()
    .max(180)
    .optional()
    .nullable()
    .transform((v) => (v && v.length > 0 ? v : null))
    .refine(
      (v) => v === null || /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v),
      "Please enter a valid email address."
    ),
  marketCode: z
    .string()
    .trim()
    .toUpperCase()
    .regex(/^[A-Z]{2,5}$/, "Invalid market selection."),
  invitationType: invitationTypeSchema,
  packageKey: z.string().trim().min(1, "Please select a package.").max(40),
  themeKey: z.string().trim().min(1, "Please select a theme.").max(60),
  totalEvents: z.number().int().min(1).max(20).optional(),
  eventDate: optionalDateString,
  preferredLanguage: invitationLanguageSchema.default("en"),
  discountCode: z
    .string()
    .trim()
    .toUpperCase()
    .max(40)
    .optional()
    .nullable()
    .transform((v) => (v && v.length > 0 ? v : null))
    .refine(
      (v) => v === null || /^[A-Z0-9_-]{3,40}$/.test(v),
      "Discount code must be 3–40 characters (letters, numbers, hyphen, or underscore)."
    ),
  message: optionalTrimmedString(2000),
  referralSource: optionalTrimmedString(120),
  transactionalConsent: z
    .boolean()
    .refine((v) => v === true, "Please confirm consent to contact you about your inquiry."),
  marketingConsent: z.boolean().optional().default(false),
  websiteHp: z.string().optional().default(""),
});

export const createInvitationSchema = z.object({
  slug: z
    .string()
    .trim()
    .toLowerCase()
    .regex(
      /^[a-z0-9]+(?:-[a-z0-9]+)*$/,
      "Slug may only contain lowercase letters, numbers, and hyphens."
    )
    .min(2)
    .max(120),
  invitationType: invitationTypeSchema.default("wedding"),
  packageTier: z.string().trim().min(1).max(40),
  themeKey: z.string().trim().min(1).max(60),
  themeConfig: themeConfigSchema.optional().default({}),
  coupleNames: z.string().trim().min(2, "Couple/event names are required.").max(180),
  parentsNames: optionalTrimmedString(400),
  heading: z.string().trim().min(2, "Heading is required.").max(180),
  subtitle: optionalTrimmedString(400),
  culturalWording: optionalTrimmedString(400),
  language: invitationLanguageSchema.default("en"),
  visibleSections: visibleSectionsSchema.optional(),
  isIndexable: z.boolean().optional().default(false),
  referenceImageUrl: z
    .string()
    .trim()
    .max(500)
    .optional()
    .nullable()
    .transform((v) => (v && v.length > 0 ? v : null))
    .refine(
      (v) => v === null || /^https:\/\//i.test(v),
      "Reference image URL must start with https://."
    ),
  primaryEventDate: z
    .string()
    .trim()
    .optional()
    .nullable()
    .transform((v) => (v && v.length > 0 ? v : null)),
  timezone: ianaTimezoneSchema.default("Asia/Karachi"),
  rsvpWhatsappNumber: optionalTrimmedString(40),
  showGuestCount: z.boolean().default(false),
  allowedEventsOverride: z
    .union([z.number(), z.string(), z.null()])
    .optional()
    .transform((v) =>
      v === undefined ? undefined : v === null || v === "" ? null : Number(v)
    )
    .refine(
      (v) => v === undefined || v === null || (Number.isInteger(v) && v >= 1 && v <= 50),
      "Allowed event count must be between 1 and 50."
    ),
  expiresAt: z
    .string()
    .trim()
    .optional()
    .nullable()
    .transform((v) => (v && v.length > 0 ? v : null))
    .refine(
      (v) => v === null || !Number.isNaN(Date.parse(v)),
      "Expiry must be a valid date/time."
    ),
  publicationStatus: publicationStatusSchema.default("draft"),
  linkInquiryId: z.string().uuid().optional().nullable(),
});

export const updateInvitationStatusSchema = createInvitationSchema.partial();

export const eventSchema = z.object({
  title: z.string().trim().min(1, "Event title is required.").max(120),
  eventDate: z
    .string()
    .trim()
    .regex(/^\d{4}-\d{2}-\d{2}$/, "Event date must use YYYY-MM-DD format."),
  startTime: optionalTimeString,
  endTime: optionalTimeString,
  timezone: ianaTimezoneSchema,
  venueName: z.string().trim().min(1, "Venue name is required.").max(180),
  venueAddress: optionalTrimmedString(400),
  googleMapsUrl: z
    .string()
    .trim()
    .optional()
    .nullable()
    .transform((v) => (v && v.length > 0 ? v : null))
    .refine(
      (v) => v === null || /^https?:\/\//i.test(v),
      "Maps URL must start with http:// or https://."
    ),
  sortOrder: z.number().int().min(0).max(1000).default(0),
});

export const updateEventSchema = eventSchema.partial().extend({
  id: z.string().uuid(),
});

export const updatePackageSchema = z.object({
  id: z.string().uuid(),
  name: z.string().trim().min(1).max(80),
  description: optionalTrimmedString(500),
  maxEvents: z.number().int().min(1).max(50),
  isActive: z.boolean(),
});

export const updateMarketSchema = z.object({
  id: z.string().uuid().optional(),
  marketCode: z
    .string()
    .trim()
    .toUpperCase()
    .regex(/^[A-Z]{2,5}$/, "Market code must be 2–5 uppercase letters."),
  name: z.string().trim().min(2).max(100),
  currency: z
    .string()
    .trim()
    .toUpperCase()
    .regex(/^[A-Z]{3}$/, "Currency must be a 3-letter ISO code."),
  defaultTimezone: ianaTimezoneSchema,
  extraEventPrice: optionalNullableAmount,
  isEnabled: z.boolean(),
});

export const updateMarketPriceSchema = z.object({
  marketId: z.string().uuid(),
  packageId: z.string().uuid(),
  priceAmount: optionalNullableAmount,
  isActive: z.boolean(),
});
