import { NextRequest, NextResponse } from "next/server";
import { getShadiAdminUser } from "@/lib/shadi/auth";
import { createShadiServerClient } from "@/lib/shadi/supabase/server";
import { generateInquiryCode } from "@/lib/shadi/inquiry-code";
import { createInquirySchema } from "@/lib/shadi/schemas";
import { mapInquiryRow } from "@/lib/shadi/mappers";

export async function GET() {
  const admin = await getShadiAdminUser();
  if (!admin) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const supabase = await createShadiServerClient();
    const { data, error } = await supabase
      .from("shadi_inquiries")
      .select("*")
      .order("inquiry_date", { ascending: false });

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    return NextResponse.json({ inquiries: (data || []).map(mapInquiryRow) });
  } catch {
    return NextResponse.json({ error: "Unable to load inquiries." }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  const admin = await getShadiAdminUser();
  if (!admin) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const body = await req.json().catch(() => null);
  const parsed = createInquirySchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || "Invalid inquiry data." },
      { status: 400 }
    );
  }

  const input = parsed.data;
  const inquiryCode = generateInquiryCode();

  try {
    const supabase = await createShadiServerClient();
    const { data, error } = await supabase
      .from("shadi_inquiries")
      .insert({
        inquiry_code: inquiryCode,
        customer_name: input.customerName,
        whatsapp_number: input.whatsappNumber,
        invitation_type: input.invitationType,
        package_tier: input.packageTier,
        theme_key: input.themeKey,
        event_date: input.eventDate,
        market_code: input.marketCode,
        preferred_currency: input.preferredCurrency,
        quoted_amount: input.quotedAmount,
        inquiry_status: input.inquiryStatus,
        payment_status: input.paymentStatus,
        payment_amount: input.paymentAmount,
        currency: input.currency,
        referral_source: input.referralSource,
        discount_note: input.discountNote,
        admin_notes: input.adminNotes,
        invitation_id: input.invitationId || null,
      })
      .select("*")
      .single();

    if (error || !data) {
      return NextResponse.json(
        { error: error?.message || "Failed to create inquiry." },
        { status: 500 }
      );
    }

    return NextResponse.json({ inquiry: mapInquiryRow(data) }, { status: 201 });
  } catch {
    return NextResponse.json({ error: "Unable to create inquiry." }, { status: 500 });
  }
}
