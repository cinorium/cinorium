import type { ShadiInquiry } from "./types";
import {
  INQUIRY_STATUS_LABELS,
  INVITATION_TYPE_LABELS,
  PAYMENT_STATUS_LABELS,
} from "./types";

/**
 * Escapes a single value for RFC-4180 CSV and mitigates Excel formula injection.
 */
function escapeCsvCell(value: unknown): string {
  if (value === null || value === undefined) return "";
  let str = String(value);
  if (/^[=+\-@\t\r]/.test(str)) {
    str = `'${str}`;
  }
  if (/[",\r\n]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

const CSV_HEADERS = [
  "Inquiry Code",
  "Customer Name",
  "WhatsApp Number",
  "Customer Email",
  "Invitation Type",
  "Package",
  "Theme",
  "Market",
  "Preferred Currency",
  "Included Events",
  "Extra Events",
  "Requested Events",
  "Original Quote",
  "Discount Code",
  "Discount Amount",
  "Final Quoted Amount",
  "Final Agreed Amount",
  "Order Status",
  "Payment Status",
  "Payment Amount",
  "Payment Currency",
  "Inquiry Date",
  "Event Date",
  "Referral Source",
  "Marketing Consent",
  "Discount / Repeat Note",
  "Admin Notes",
  "Linked Invitation ID",
];

/**
 * Generates an Excel-compatible UTF-8 CSV (with BOM) from inquiry records.
 */
export function buildInquiriesCsv(inquiries: ShadiInquiry[]): string {
  const rows = inquiries.map((inq) => [
    inq.inquiryCode,
    inq.customerName,
    inq.whatsappNumber,
    inq.customerEmail ?? "",
    INVITATION_TYPE_LABELS[inq.invitationType] ?? inq.invitationType,
    inq.packageTier,
    inq.themeKey,
    inq.marketCode,
    inq.preferredCurrency,
    inq.includedEvents ?? "",
    inq.extraEventCount ?? 0,
    inq.requestedEvents ?? "",
    inq.originalAmount ?? "",
    inq.discountCode ?? "",
    inq.discountAmount ?? 0,
    inq.quotedAmount ?? "",
    inq.finalAgreedAmount ?? "",
    INQUIRY_STATUS_LABELS[inq.inquiryStatus] ?? inq.inquiryStatus,
    inq.paymentStatus ? (PAYMENT_STATUS_LABELS[inq.paymentStatus] ?? inq.paymentStatus) : "",
    inq.paymentAmount ?? "",
    inq.currency,
    inq.inquiryDate ? inq.inquiryDate.slice(0, 10) : "",
    inq.eventDate ?? "",
    inq.referralSource ?? "",
    inq.marketingConsent ? "Yes" : "No",
    inq.discountNote ?? "",
    inq.adminNotes ?? "",
    inq.invitationId ?? "",
  ]);

  const lines = [
    CSV_HEADERS.map(escapeCsvCell).join(","),
    ...rows.map((r) => r.map(escapeCsvCell).join(",")),
  ];

  // UTF-8 BOM ensures Excel opens Unicode characters cleanly.
  return `\uFEFF${lines.join("\r\n")}`;
}
