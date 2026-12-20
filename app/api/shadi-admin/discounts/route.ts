import { NextRequest, NextResponse } from "next/server";
import { getShadiAdminUser } from "@/lib/shadi/auth";
import { createShadiServerClient } from "@/lib/shadi/supabase/server";
import { createDiscountCodeSchema } from "@/lib/shadi/schemas";
import { mapDiscountCodeRow } from "@/lib/shadi/mappers";

export async function GET() {
  const admin = await getShadiAdminUser();
  if (!admin) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const supabase = await createShadiServerClient();
    const { data, error } = await supabase
      .from("shadi_discount_codes")
      .select("*")
      .order("created_at", { ascending: false });

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    return NextResponse.json({
      discounts: (data || []).map(mapDiscountCodeRow),
    });
  } catch {
    return NextResponse.json(
      { error: "Unable to load discount codes." },
      { status: 500 }
    );
  }
}

export async function POST(req: NextRequest) {
  const admin = await getShadiAdminUser();
  if (!admin) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const body = await req.json().catch(() => null);
  const parsed = createDiscountCodeSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || "Invalid discount code." },
      { status: 400 }
    );
  }

  const d = parsed.data;
  try {
    const supabase = await createShadiServerClient();
    const { data, error } = await supabase
      .from("shadi_discount_codes")
      .insert({
        code: d.code,
        code_type: d.codeType,
        label: d.label,
        discount_type: d.discountType,
        discount_value: d.discountValue,
        currency: d.discountType === "fixed" ? d.currency : null,
        applicable_packages: d.applicablePackages,
        applicable_markets: d.applicableMarkets,
        starts_at: d.startsAt,
        expires_at: d.expiresAt,
        usage_limit: d.usageLimit,
        per_customer_limit: d.perCustomerLimit,
        is_active: d.isActive,
      })
      .select("*")
      .single();

    if (error || !data) {
      return NextResponse.json(
        { error: error?.code === "23505" ? "That discount code already exists." : error?.message || "Failed to create discount code." },
        { status: error?.code === "23505" ? 409 : 500 }
      );
    }

    return NextResponse.json(
      { discount: mapDiscountCodeRow(data) },
      { status: 201 }
    );
  } catch {
    return NextResponse.json(
      { error: "Unable to create discount code." },
      { status: 500 }
    );
  }
}
