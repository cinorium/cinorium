import { NextRequest, NextResponse } from "next/server";
import { createShadiAdminClient } from "@/lib/shadi/supabase/admin";
import { isSupabasePublicConfigured } from "@/lib/shadi/supabase/env";
import { validateDiscountSchema } from "@/lib/shadi/schemas";
import { checkRateLimit, getClientIp } from "@/lib/shadi/rate-limit";
import { computeDiscountCustomerKey, isDiscountHmacConfigured } from "@/lib/shadi/discount-key";

/**
 * Public discount code preview endpoint.
 * Rate-limited; never exposes usage counts, partner labels, or internal admin data.
 * Final validation and reservation ALWAYS occur atomically during inquiry submission.
 */
export async function POST(req: NextRequest) {
  const ip = getClientIp(req.headers);
  const ipLimit = checkRateLimit(`discount-val-ip:${ip}`, 20, 60_000);
  if (!ipLimit.allowed) {
    return NextResponse.json(
      { valid: false, error: "Too many attempts. Please wait a moment and try again." },
      {
        status: 429,
        headers: { "Retry-After": String(ipLimit.retryAfterSec) },
      }
    );
  }

  const body = await req.json().catch(() => null);
  const parsed = validateDiscountSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { valid: false, error: parsed.error.issues[0]?.message || "Invalid discount code." },
      { status: 400 }
    );
  }

  const input = parsed.data;
  const codeLimit = checkRateLimit(`discount-val-code:${ip}:${input.code}`, 8, 60_000);
  if (!codeLimit.allowed) {
    return NextResponse.json(
      { valid: false, error: "Too many checks for this code. Please wait a moment." },
      {
        status: 429,
        headers: { "Retry-After": String(codeLimit.retryAfterSec) },
      }
    );
  }

  const hasServiceKey = Boolean(
    process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.SUPABASE_SECRET_KEY
  );
  if (!isSupabasePublicConfigured() || !hasServiceKey) {
    return NextResponse.json(
      { valid: false, error: "Discount validation is temporarily unavailable." },
      { status: 503 }
    );
  }

  try {
    const supabase = createShadiAdminClient();

    const [pkgRes, mktRes, codeRes] = await Promise.all([
      supabase
        .from("shadi_packages")
        .select("id, package_key, max_events, is_active")
        .eq("package_key", input.packageKey)
        .eq("is_active", true)
        .maybeSingle(),
      supabase
        .from("shadi_markets")
        .select("id, market_code, currency, extra_event_price, is_enabled")
        .eq("market_code", input.marketCode)
        .maybeSingle(),
      supabase
        .from("shadi_discount_codes")
        .select(
          "id, code, code_type, discount_type, discount_value, currency, applicable_packages, applicable_markets, starts_at, expires_at, usage_limit, per_customer_limit, reserved_count, redeemed_count, is_active, archived_at"
        )
        .eq("code", input.code)
        .maybeSingle(),
    ]);

    if (pkgRes.error || !pkgRes.data) {
      return NextResponse.json(
        { valid: false, error: "Selected package is not available." },
        { status: 400 }
      );
    }

    if (mktRes.error || !mktRes.data || !mktRes.data.is_enabled) {
      return NextResponse.json(
        { valid: false, error: "Selected market is not currently available." },
        { status: 400 }
      );
    }

    const { data: priceRow } = await supabase
      .from("shadi_market_prices")
      .select("price_amount, is_active")
      .eq("market_id", mktRes.data.id)
      .eq("package_id", pkgRes.data.id)
      .maybeSingle();

    if (!priceRow || !priceRow.is_active || priceRow.price_amount === null) {
      return NextResponse.json(
        { valid: false, error: "Pricing for this package and market is not configured." },
        { status: 400 }
      );
    }

    if (codeRes.error || !codeRes.data) {
      return NextResponse.json(
        { valid: false, error: "This discount code is invalid." },
        { status: 400 }
      );
    }

    const code = codeRes.data;
    // Best-effort release of expired reservations before checking availability
    await supabase.rpc("shadi_release_expired_reservations", {
      p_discount_code_id: code.id,
    });

    if (code.archived_at || !code.is_active) {
      return NextResponse.json(
        { valid: false, error: "This discount code is no longer active." },
        { status: 400 }
      );
    }

    const now = Date.now();
    if (code.starts_at && Date.parse(String(code.starts_at)) > now) {
      return NextResponse.json(
        { valid: false, error: "This discount code is not active yet." },
        { status: 400 }
      );
    }

    if (code.expires_at && Date.parse(String(code.expires_at)) <= now) {
      return NextResponse.json(
        { valid: false, error: "This discount code has expired." },
        { status: 400 }
      );
    }

    const applicablePackages = Array.isArray(code.applicable_packages)
      ? (code.applicable_packages as string[])
      : [];
    if (
      applicablePackages.length > 0 &&
      !applicablePackages.includes(String(pkgRes.data.package_key))
    ) {
      return NextResponse.json(
        { valid: false, error: "This discount code is not valid for the selected package." },
        { status: 400 }
      );
    }

    const applicableMarkets = Array.isArray(code.applicable_markets)
      ? (code.applicable_markets as string[])
      : [];
    if (
      applicableMarkets.length > 0 &&
      !applicableMarkets.includes(String(mktRes.data.market_code))
    ) {
      return NextResponse.json(
        { valid: false, error: "This discount code is not valid in the selected market." },
        { status: 400 }
      );
    }

    const marketCurrency = String(mktRes.data.currency || "PKR");
    if (code.discount_type === "fixed" && code.currency !== marketCurrency) {
      return NextResponse.json(
        { valid: false, error: "This fixed discount code is not valid for the selected currency." },
        { status: 400 }
      );
    }

    const committed =
      (Number(code.reserved_count) || 0) + (Number(code.redeemed_count) || 0);
    if (code.usage_limit !== null && committed >= Number(code.usage_limit)) {
      return NextResponse.json(
        { valid: false, error: "This discount code has reached its usage limit." },
        { status: 400 }
      );
    }

    if (
      code.per_customer_limit !== null &&
      input.whatsappNumber &&
      input.whatsappNumber.trim().length >= 7 &&
      isDiscountHmacConfigured()
    ) {
      const customerKey = computeDiscountCustomerKey(input.whatsappNumber);
      const { count } = await supabase
        .from("shadi_discount_redemptions")
        .select("id", { count: "exact", head: true })
        .eq("discount_code_id", code.id)
        .eq("customer_key", customerKey)
        .in("status", ["reserved", "redeemed"]);

      if (typeof count === "number" && count >= Number(code.per_customer_limit)) {
        return NextResponse.json(
          {
            valid: false,
            error: "You have already used this discount code the maximum number of times.",
          },
          { status: 400 }
        );
      }
    }

    const baseAmount = Number(priceRow.price_amount);
    const includedEvents = Math.max(1, Number(pkgRes.data.max_events) || 1);
    const requestedEvents = input.totalEvents ?? includedEvents;
    const extraCount = Math.max(0, requestedEvents - includedEvents);
    const extraUnit =
      mktRes.data.extra_event_price !== null &&
      mktRes.data.extra_event_price !== undefined
        ? Number(mktRes.data.extra_event_price)
        : null;

    if (extraCount > 0 && extraUnit === null) {
      return NextResponse.json(
        { valid: false, error: "Extra-event pricing is not configured for this market." },
        { status: 400 }
      );
    }

    const extraTotal = extraCount > 0 && extraUnit !== null ? extraCount * extraUnit : 0;
    const originalAmount = baseAmount + extraTotal;

    const rawDiscount =
      code.discount_type === "percent"
        ? Math.round(((originalAmount * Number(code.discount_value)) / 100) * 100) / 100
        : Number(code.discount_value);
    const discountAmount = Math.min(originalAmount, Math.max(0, rawDiscount));
    const finalAmount = Math.max(0, originalAmount - discountAmount);

    // Return ONLY safe customer-facing preview fields (no usage counts, labels, or admin notes).
    return NextResponse.json({
      valid: true,
      code: String(code.code),
      codeType: String(code.code_type),
      discountType: String(code.discount_type),
      discountValue: Number(code.discount_value),
      currency: marketCurrency,
      originalAmount,
      discountAmount,
      finalAmount,
    });
  } catch {
    return NextResponse.json(
      { valid: false, error: "Unable to validate discount code right now." },
      { status: 500 }
    );
  }
}
