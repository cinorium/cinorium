import { NextRequest, NextResponse } from "next/server";
import { getShadiAdminUser } from "@/lib/shadi/auth";
import { createShadiServerClient } from "@/lib/shadi/supabase/server";
import {
  updateMarketPriceSchema,
  updateMarketSchema,
  updatePackageSchema,
} from "@/lib/shadi/schemas";
import {
  mapMarketPriceRow,
  mapMarketRow,
  mapPackageRow,
} from "@/lib/shadi/mappers";

export async function PATCH(req: NextRequest) {
  const admin = await getShadiAdminUser();
  if (!admin) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const body = await req.json().catch(() => null);
  const kind = body?.kind;

  try {
    const supabase = await createShadiServerClient();

    if (kind === "package") {
      const parsed = updatePackageSchema.safeParse(body.payload);
      if (!parsed.success) {
        return NextResponse.json(
          { error: parsed.error.issues[0]?.message || "Invalid package data." },
          { status: 400 }
        );
      }
      const p = parsed.data;
      const { data, error } = await supabase
        .from("shadi_packages")
        .update({
          name: p.name,
          description: p.description,
          max_events: p.maxEvents,
          is_active: p.isActive,
        })
        .eq("id", p.id)
        .select("*")
        .single();

      if (error || !data) {
        return NextResponse.json(
          { error: error?.message || "Failed to update package." },
          { status: 500 }
        );
      }
      return NextResponse.json({ package: mapPackageRow(data) });
    }

    if (kind === "market") {
      const parsed = updateMarketSchema.safeParse(body.payload);
      if (!parsed.success) {
        return NextResponse.json(
          { error: parsed.error.issues[0]?.message || "Invalid market data." },
          { status: 400 }
        );
      }
      const m = parsed.data;
      const payload = {
        market_code: m.marketCode,
        name: m.name,
        currency: m.currency,
        default_timezone: m.defaultTimezone,
        extra_event_price: m.extraEventPrice,
        is_enabled: m.isEnabled,
      };

      const query = m.id
        ? supabase.from("shadi_markets").update(payload).eq("id", m.id).select("*").single()
        : supabase.from("shadi_markets").insert(payload).select("*").single();

      const { data, error } = await query;
      if (error || !data) {
        return NextResponse.json(
          { error: error?.message || "Failed to save market." },
          { status: 500 }
        );
      }
      return NextResponse.json({ market: mapMarketRow(data) });
    }

    if (kind === "price") {
      const parsed = updateMarketPriceSchema.safeParse(body.payload);
      if (!parsed.success) {
        return NextResponse.json(
          { error: parsed.error.issues[0]?.message || "Invalid price data." },
          { status: 400 }
        );
      }
      const pr = parsed.data;
      const { data, error } = await supabase
        .from("shadi_market_prices")
        .upsert(
          {
            market_id: pr.marketId,
            package_id: pr.packageId,
            price_amount: pr.priceAmount,
            is_active: pr.isActive,
          },
          { onConflict: "market_id,package_id" }
        )
        .select("*")
        .single();

      if (error || !data) {
        return NextResponse.json(
          { error: error?.message || "Failed to save market price." },
          { status: 500 }
        );
      }
      return NextResponse.json({ price: mapMarketPriceRow(data) });
    }

    return NextResponse.json({ error: "Unknown pricing update kind." }, { status: 400 });
  } catch {
    return NextResponse.json({ error: "Unable to update pricing config." }, { status: 500 });
  }
}
