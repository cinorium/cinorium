import { NextRequest, NextResponse } from "next/server";
import { getShadiAdminUser } from "@/lib/shadi/auth";
import { createShadiServerClient } from "@/lib/shadi/supabase/server";
import { updateDiscountCodeSchema } from "@/lib/shadi/schemas";
import { mapDiscountCodeRow } from "@/lib/shadi/mappers";

const UUID_REGEX =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export async function PATCH(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const admin = await getShadiAdminUser();
  if (!admin) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { id } = await params;
  if (!UUID_REGEX.test(id)) {
    return NextResponse.json({ error: "Invalid discount code ID." }, { status: 400 });
  }

  const body = await req.json().catch(() => null);
  const parsed = updateDiscountCodeSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || "Invalid discount update." },
      { status: 400 }
    );
  }

  const d = parsed.data;
  const patch: Record<string, unknown> = {};
  if (d.codeType !== undefined) patch.code_type = d.codeType;
  if (d.label !== undefined) patch.label = d.label;
  if (d.discountType !== undefined) patch.discount_type = d.discountType;
  if (d.discountValue !== undefined) patch.discount_value = d.discountValue;
  if (d.currency !== undefined) patch.currency = d.currency;
  if (d.applicablePackages !== undefined) patch.applicable_packages = d.applicablePackages;
  if (d.applicableMarkets !== undefined) patch.applicable_markets = d.applicableMarkets;
  if (d.startsAt !== undefined) patch.starts_at = d.startsAt;
  if (d.expiresAt !== undefined) patch.expires_at = d.expiresAt;
  if (d.usageLimit !== undefined) patch.usage_limit = d.usageLimit;
  if (d.perCustomerLimit !== undefined) patch.per_customer_limit = d.perCustomerLimit;
  if (d.isActive !== undefined) patch.is_active = d.isActive;
  if (d.archived !== undefined) {
    patch.archived_at = d.archived ? new Date().toISOString() : null;
    if (d.archived) patch.is_active = false;
  }

  if (Object.keys(patch).length === 0) {
    return NextResponse.json({ error: "No fields provided to update." }, { status: 400 });
  }

  try {
    const supabase = await createShadiServerClient();

    // Load existing discount record for cross-field validation
    const { data: existing, error: existingErr } = await supabase
      .from("shadi_discount_codes")
      .select("*")
      .eq("id", id)
      .maybeSingle();

    if (existingErr) {
      return NextResponse.json({ error: existingErr.message }, { status: 500 });
    }
    if (!existing) {
      return NextResponse.json({ error: "Discount code not found." }, { status: 404 });
    }

    const effectiveType = d.discountType ?? String(existing.discount_type);
    const effectiveValue =
      d.discountValue !== undefined
        ? d.discountValue
        : Number(existing.discount_value);
    const effectiveCurrency =
      effectiveType === "percent"
        ? null
        : d.currency !== undefined
          ? d.currency
          : (existing.currency as string | null);
    const effectiveStartsAt =
      d.startsAt !== undefined
        ? d.startsAt
        : (existing.starts_at as string | null);
    const effectiveExpiresAt =
      d.expiresAt !== undefined
        ? d.expiresAt
        : (existing.expires_at as string | null);
    const effectiveUsageLimit =
      d.usageLimit !== undefined
        ? d.usageLimit
        : existing.usage_limit !== null
          ? Number(existing.usage_limit)
          : null;
    const committedCount =
      (Number(existing.reserved_count) || 0) +
      (Number(existing.redeemed_count) || 0);

    if (effectiveType === "percent" && effectiveValue > 100) {
      return NextResponse.json(
        { error: "Percentage discount cannot exceed 100%." },
        { status: 400 }
      );
    }

    if (effectiveType === "fixed" && !effectiveCurrency) {
      return NextResponse.json(
        { error: "Fixed-amount discounts must specify a 3-letter ISO currency." },
        { status: 400 }
      );
    }

    if (
      effectiveStartsAt &&
      effectiveExpiresAt &&
      Date.parse(effectiveExpiresAt) <= Date.parse(effectiveStartsAt)
    ) {
      return NextResponse.json(
        { error: "Expiry date must be after start date." },
        { status: 400 }
      );
    }

    if (effectiveUsageLimit !== null && effectiveUsageLimit < committedCount) {
      return NextResponse.json(
        {
          error: `Usage limit cannot be lower than current committed usage (${committedCount} reserved/redeemed).`,
        },
        { status: 400 }
      );
    }

    if (effectiveType === "percent") {
      patch.currency = null;
    }

    const { data, error } = await supabase
      .from("shadi_discount_codes")
      .update(patch)
      .eq("id", id)
      .select("*")
      .single();

    if (error || !data) {
      const status = error?.code === "23514" ? 400 : 500;
      return NextResponse.json(
        { error: error?.message || "Failed to update discount code." },
        { status }
      );
    }

    return NextResponse.json({ discount: mapDiscountCodeRow(data) });
  } catch {
    return NextResponse.json(
      { error: "Unable to update discount code." },
      { status: 500 }
    );
  }
}

export async function DELETE(
  _req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const admin = await getShadiAdminUser();
  if (!admin) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { id } = await params;
  if (!UUID_REGEX.test(id)) {
    return NextResponse.json({ error: "Invalid discount code ID." }, { status: 400 });
  }

  try {
    const supabase = await createShadiServerClient();

    const [{ count: redCount }, { count: inqCount }] = await Promise.all([
      supabase
        .from("shadi_discount_redemptions")
        .select("id", { count: "exact", head: true })
        .eq("discount_code_id", id),
      supabase
        .from("shadi_inquiries")
        .select("id", { count: "exact", head: true })
        .eq("discount_code_id", id),
    ]);

    if ((redCount ?? 0) > 0 || (inqCount ?? 0) > 0) {
      return NextResponse.json(
        {
          error:
            "This code has historical inquiry/redemption records and cannot be permanently deleted. Deactivate or archive it instead to preserve audit history.",
        },
        { status: 409 }
      );
    }

    const { error } = await supabase
      .from("shadi_discount_codes")
      .delete()
      .eq("id", id);

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    return NextResponse.json({ deleted: true });
  } catch {
    return NextResponse.json(
      { error: "Unable to delete discount code." },
      { status: 500 }
    );
  }
}
