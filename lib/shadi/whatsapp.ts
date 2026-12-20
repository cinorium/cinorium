import { INVITATION_TYPE_LABELS, type ShadiInvitationType } from "./types";

/**
 * Cinorium's official business WhatsApp number for invitation orders & inquiries.
 * Distinct from any invitation host's personal RSVP WhatsApp number.
 */
export const CINORIUM_WHATSAPP_NUMBER =
  (process.env.NEXT_PUBLIC_CINORIUM_WHATSAPP || "923172149342").replace(/\D/g, "");

export function buildWhatsAppUrl(phoneNumber: string, message: string): string {
  const digits = phoneNumber.replace(/\D/g, "");
  return `https://wa.me/${digits}?text=${encodeURIComponent(message)}`;
}

export function buildInquiryWhatsAppMessage(params: {
  inquiryCode: string;
  customerName: string;
  invitationType: ShadiInvitationType;
  packageName: string;
  themeKey: string;
  marketName: string;
  currency: string;
  quotedAmount: number | null;
  baseAmount?: number | null;
  originalAmount?: number | null;
  discountCode?: string | null;
  discountAmount?: number | null;
  totalEvents?: number;
  extraEventCount?: number;
  extraEventUnitPrice?: number | null;
  extraEventTotal?: number;
  eventDate?: string | null;
  language: string;
  message?: string | null;
}): string {
  const typeLabel =
    INVITATION_TYPE_LABELS[params.invitationType] ?? params.invitationType;
  const priceLine =
    params.quotedAmount !== null
      ? `${params.currency} ${params.quotedAmount.toLocaleString("en-US")}`
      : `Quote requested (${params.currency})`;

  const lines = [
    `Hi Cinorium, I would like to request a Smart Digital Invitation.`,
    ``,
    `Inquiry Code: ${params.inquiryCode}`,
    `Name: ${params.customerName}`,
    `Event Type: ${typeLabel}`,
    `Package: ${params.packageName}`,
    `Theme: ${params.themeKey}`,
    `Market: ${params.marketName} (${params.currency})`,
  ];

  if (typeof params.totalEvents === "number" && params.totalEvents > 0) {
    lines.push(`Requested Events: ${params.totalEvents}`);
  }

  if (
    params.extraEventCount &&
    params.extraEventCount > 0 &&
    typeof params.baseAmount === "number" &&
    typeof params.extraEventUnitPrice === "number"
  ) {
    const extraTotal =
      typeof params.extraEventTotal === "number"
        ? params.extraEventTotal
        : params.extraEventCount * params.extraEventUnitPrice;
    lines.push(
      `Base Package Price: ${params.currency} ${params.baseAmount.toLocaleString("en-US")}`,
      `Additional Events: ${params.extraEventCount} x ${params.currency} ${params.extraEventUnitPrice.toLocaleString("en-US")} = ${params.currency} ${extraTotal.toLocaleString("en-US")}`
    );
  }

  if (
    typeof params.originalAmount === "number" &&
    params.discountCode &&
    typeof params.discountAmount === "number" &&
    params.discountAmount > 0
  ) {
    lines.push(
      `Original Quote: ${params.currency} ${params.originalAmount.toLocaleString("en-US")}`,
      `Discount Code: ${params.discountCode} (-${params.currency} ${params.discountAmount.toLocaleString("en-US")})`
    );
  }

  lines.push(`Final Quoted Amount: ${priceLine}`);
  lines.push(`Status: Pending Owner Confirmation`);
  lines.push(`Preferred Language: ${params.language.toUpperCase()}`);

  if (params.eventDate) {
    lines.push(`Event Date: ${params.eventDate}`);
  }
  if (params.message && params.message.trim()) {
    lines.push(`Details: ${params.message.trim()}`);
  }

  return lines.join("\n");
}

export function buildRsvpWhatsAppMessage(params: {
  coupleNames: string;
  attending: boolean;
  guestName: string;
  selectedEvents: string[];
  guestCount?: string | null;
}): string {
  const lines = [
    `RSVP for ${params.coupleNames}`,
    ``,
    `Guest Name: ${params.guestName.trim()}`,
    `Attendance: ${params.attending ? "Yes, I will attend" : "Unable to attend"}`,
  ];

  if (params.attending && params.selectedEvents.length > 0) {
    lines.push(`Events: ${params.selectedEvents.join(", ")}`);
  }

  if (params.attending && params.guestCount && params.guestCount.trim()) {
    lines.push(`Number of Guests: ${params.guestCount.trim()}`);
  }

  return lines.join("\n");
}

export function buildCinoriumInvitationCtaUrl(coupleNames?: string): string {
  const msg = coupleNames
    ? `Hi Cinorium, I saw the digital invitation for ${coupleNames} and would like to create one for my event.`
    : `Hi Cinorium, I would like to create a Smart Digital Invitation for my upcoming event.`;
  return buildWhatsAppUrl(CINORIUM_WHATSAPP_NUMBER, msg);
}
