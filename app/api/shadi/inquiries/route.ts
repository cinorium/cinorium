import { NextRequest, NextResponse } from "next/server";
import { createShadiAdminClient } from "@/lib/shadi/supabase/admin";
import { isSupabasePublicConfigured } from "@/lib/shadi/supabase/env";
import { generateInquiryCode } from "@/lib/shadi/inquiry-code";
import { publicInquirySchema } from "@/lib/shadi/schemas";
import { isThemeAllowedForPackage } from "@/lib/shadi/themes";
import { computeDiscountCustomerKey, isDiscountHmacConfigured } from "@/lib/shadi/discount-key";
import { checkRateLimit, getClientIp } from "@/lib/shadi/rate-limit";
import {
  buildInquiryWhatsAppMessage,
  buildWhatsAppUrl,
  CINORIUM_WHATSAPP_NUMBER,
} from "@/lib/shadi/whatsapp";

export async function POST(req: NextRequest) {
  const ip = getClientIp(req.headers);
  const ipLimit = checkRateLimit(`inquiry-submit-ip:${ip}`, 10, 60_000);
  if (!ipLimit.allowed) {
    return NextResponse.json(
      { error: "Too many inquiry submissions. Please wait a minute and try again." },
      {
        status: 429,
        headers: { "Retry-After": String(ipLimit.retryAfterSec) },
      }
    );
  }

  const body = await req.json().catch(() => null);
  const parsed = publicInquirySchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || "Please check your inquiry details." },
      { status: 400 }
    );
  }

  const input = parsed.data;

  // Code-specific abuse protection when a discount code is supplied
  const precheckCode = input.discountCode ? input.discountCode.trim().toUpperCase() : null;
  if (precheckCode) {
    const codeLimit = checkRateLimit(
      `inquiry-submit-code:${ip}:${precheckCode}`,
      5,
      60_000
    );
    if (!codeLimit.allowed) {
      return NextResponse.json(
        { error: "Too many attempts with this discount code. Please wait a moment." },
        {
          status: 429,
          headers: { "Retry-After": String(codeLimit.retryAfterSec) },
        }
      );
    }
  }

  // Honeypot spam mitigation
  if (input.websiteHp && input.websiteHp.trim().length > 0) {
    return NextResponse.json({
      success: true,
      inquiryCode: "SHD-RECEIVED",
      whatsappUrl: buildWhatsAppUrl(
        CINORIUM_WHATSAPP_NUMBER,
        "Hi Cinorium, I would like to inquire about a Smart Digital Invitation."
      ),
    });
  }

  const hasServiceKey = Boolean(
    process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.SUPABASE_SECRET_KEY
  );
  if (!isSupabasePublicConfigured() || !hasServiceKey) {
    return NextResponse.json(
      { error: "Inquiry service is temporarily unavailable. Please message us directly on WhatsApp." },
      { status: 503 }
    );
  }

  // Fail closed when a discount code is submitted without HMAC secret configured
  const normalizedCode = input.discountCode ? input.discountCode.trim().toUpperCase() : null;
  if (normalizedCode && !isDiscountHmacConfigured()) {
    return NextResponse.json(
      { error: "Discount code processing is temporarily unavailable. Please remove the code or contact us on WhatsApp." },
      { status: 503 }
    );
  }

  try {
    const supabase = createShadiAdminClient();

    // Validate package & theme rules server-side before creating inquiry
    const { data: pkgData, error: pkgError } = await supabase
      .from("shadi_packages")
      .select("package_key, allowed_themes, is_active")
      .eq("package_key", input.packageKey)
      .eq("is_active", true)
      .maybeSingle();

    if (pkgError || !pkgData) {
      return NextResponse.json(
        { error: "Selected package is not available." },
        { status: 400 }
      );
    }

    if (
      !isThemeAllowedForPackage(
        String(pkgData.package_key),
        input.themeKey,
        Array.isArray(pkgData.allowed_themes)
          ? (pkgData.allowed_themes as string[])
          : null
      )
    ) {
      return NextResponse.json(
        {
          error:
            pkgData.package_key === "essential"
              ? "The Essential package uses the fixed Cinorium Signature Green theme."
              : "Selected theme is not included in this package.",
        },
        { status: 400 }
      );
    }

    const inquiryCode = generateInquiryCode();
    const customerKey = normalizedCode
      ? computeDiscountCustomerKey(input.whatsappNumber)
      : null;

    // Atomic transaction: validates market/price/extra events + locks & reserves discount code
    const { data: rpcResult, error: rpcError } = await supabase.rpc(
      "shadi_create_inquiry_with_discount",
      {
        p_inquiry_code: inquiryCode,
        p_customer_name: input.customerName,
        p_whatsapp_number: input.whatsappNumber,
        p_customer_email: input.customerEmail,
        p_customer_key: customerKey,
        p_invitation_type: input.invitationType,
        p_package_key: input.packageKey,
        p_theme_key: input.themeKey,
        p_market_code: input.marketCode,
        p_event_date: input.eventDate,
        p_requested_events: input.totalEvents ?? null,
        p_preferred_language: input.preferredLanguage,
        p_message: input.message,
        p_referral_source: input.referralSource,
        p_discount_code: normalizedCode,
        p_transactional_consent: input.transactionalConsent,
        p_marketing_consent: input.marketingConsent ?? false,
        p_reservation_hours: 72,
      }
    );

    if (rpcError || !rpcResult) {
      const msg = rpcError?.message || "";
      if (msg.includes("SHADI_ERR:")) {
        return NextResponse.json(
          { error: msg.split("SHADI_ERR:")[1]?.trim() || "Unable to submit inquiry." },
          { status: 400 }
        );
      }
      return NextResponse.json(
        { error: "Unable to save your inquiry right now. Please try again." },
        { status: 500 }
      );
    }

    const r = rpcResult as Record<string, unknown>;
    const currency = String(r.currency || "PKR");
    const baseAmount = Number(r.base_amount ?? 0);
    const includedEvents = Number(r.included_events ?? 1);
    const requestedEvents = Number(r.requested_events ?? includedEvents);
    const extraEventCount = Number(r.extra_event_count ?? 0);
    const extraEventUnitPrice =
      r.extra_event_unit_price !== null && r.extra_event_unit_price !== undefined
        ? Number(r.extra_event_unit_price)
        : null;
    const extraEventTotal = Number(r.extra_event_total ?? 0);
    const originalAmount = Number(r.original_amount ?? baseAmount);
    const discountCode = r.discount_code ? String(r.discount_code) : null;
    const discountAmount = Number(r.discount_amount ?? 0);
    const quotedAmount = Number(r.quoted_amount ?? originalAmount);

    const whatsappText = buildInquiryWhatsAppMessage({
      inquiryCode,
      customerName: input.customerName,
      invitationType: input.invitationType,
      packageName: String(r.package_name || input.packageKey),
      themeKey: input.themeKey,
      marketName: String(r.market_name || input.marketCode),
      currency,
      quotedAmount,
      baseAmount,
      originalAmount,
      discountCode,
      discountAmount,
      totalEvents: requestedEvents,
      extraEventCount,
      extraEventUnitPrice,
      extraEventTotal,
      eventDate: input.eventDate,
      language: input.preferredLanguage,
      message: input.message,
    });

    return NextResponse.json(
      {
        success: true,
        inquiryCode,
        currency,
        baseAmount,
        includedEvents,
        requestedEvents,
        extraEventCount,
        extraEventUnitPrice,
        extraEventTotal,
        originalAmount,
        discountCode,
        discountAmount,
        quotedAmount,
        reservedUntil: r.reserved_until ? String(r.reserved_until) : null,
        whatsappUrl: buildWhatsAppUrl(CINORIUM_WHATSAPP_NUMBER, whatsappText),
      },
      { status: 201 }
    );
  } catch {
    return NextResponse.json(
      { error: "Unable to process your inquiry. Please try again." },
      { status: 500 }
    );
  }
}
