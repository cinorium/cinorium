import { NextRequest, NextResponse } from "next/server";
import { getShadiAdminUser } from "@/lib/shadi/auth";
import { createShadiServerClient } from "@/lib/shadi/supabase/server";
import { createShadiAdminClient } from "@/lib/shadi/supabase/admin";
import { updateInquirySchema } from "@/lib/shadi/schemas";
import { mapInquiryRow } from "@/lib/shadi/mappers";

const UUID_REGEX =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export async function GET(
  _req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const admin = await getShadiAdminUser();
  if (!admin) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { id } = await params;
  if (!UUID_REGEX.test(id)) {
    return NextResponse.json({ error: "Invalid inquiry ID." }, { status: 400 });
  }

  try {
    const supabase = await createShadiServerClient();
    const { data, error } = await supabase
      .from("shadi_inquiries")
      .select("*")
      .eq("id", id)
      .maybeSingle();

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }
    if (!data) {
      return NextResponse.json({ error: "Inquiry not found." }, { status: 404 });
    }

    return NextResponse.json({ inquiry: mapInquiryRow(data) });
  } catch {
    return NextResponse.json({ error: "Unable to load inquiry." }, { status: 500 });
  }
}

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
    return NextResponse.json({ error: "Invalid inquiry ID." }, { status: 400 });
  }

  const body = await req.json().catch(() => null);
  const parsed = updateInquirySchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || "Invalid inquiry update." },
      { status: 400 }
    );
  }

  const d = parsed.data;
  const patch: Record<string, unknown> = {};
  if (d.customerName !== undefined) patch.customer_name = d.customerName;
  if (d.whatsappNumber !== undefined) patch.whatsapp_number = d.whatsappNumber;
  if (d.customerEmail !== undefined) patch.customer_email = d.customerEmail;
  if (d.invitationType !== undefined) patch.invitation_type = d.invitationType;
  if (d.packageTier !== undefined) patch.package_tier = d.packageTier;
  if (d.themeKey !== undefined) patch.theme_key = d.themeKey;
  if (d.eventDate !== undefined) patch.event_date = d.eventDate;
  if (d.marketCode !== undefined) patch.market_code = d.marketCode;
  if (d.preferredCurrency !== undefined) patch.preferred_currency = d.preferredCurrency;
  if (d.quotedAmount !== undefined) patch.quoted_amount = d.quotedAmount;
  if (d.finalAgreedAmount !== undefined) patch.final_agreed_amount = d.finalAgreedAmount;
  if (d.inquiryStatus !== undefined) {
    patch.inquiry_status = d.inquiryStatus;
    if (["confirmed", "declined", "cancelled"].includes(d.inquiryStatus)) {
      patch.decision_at = new Date().toISOString();
    }
  }
  if (d.paymentStatus !== undefined) patch.payment_status = d.paymentStatus;
  if (d.paymentAmount !== undefined) patch.payment_amount = d.paymentAmount;
  if (d.currency !== undefined) patch.currency = d.currency;
  if (d.referralSource !== undefined) patch.referral_source = d.referralSource;
  if (d.discountNote !== undefined) patch.discount_note = d.discountNote;
  if (d.adminNotes !== undefined) patch.admin_notes = d.adminNotes;
  if (d.invitationId !== undefined) patch.invitation_id = d.invitationId || null;

  if (Object.keys(patch).length === 0) {
    return NextResponse.json({ error: "No fields provided to update." }, { status: 400 });
  }

  try {
    const adminClient = createShadiAdminClient();

    // Only explicit order confirmation / decline / cancel triggers discount redemption transitions.
    // Payment status (paid, partial, refunded) NEVER independently confirms an order,
    // redeems a discount, or releases a discount.
    let targetRedemptionStatus: "redeemed" | "released" | null = null;
    let releaseReason: string | null = null;

    if (d.inquiryStatus === "confirmed") {
      targetRedemptionStatus = "redeemed";
    } else if (d.inquiryStatus === "declined" || d.inquiryStatus === "cancelled") {
      targetRedemptionStatus = "released";
      releaseReason =
        d.inquiryStatus === "declined" ? "order_declined" : "order_cancelled";
    }

    // Single atomic Postgres transaction: both redemption transition and inquiry update
    // succeed together or roll back together. Fail closed on EVERY RPC error.
    const { data: rpcData, error: rpcError } = await adminClient.rpc(
      "shadi_update_inquiry_with_redemption",
      {
        p_inquiry_id: id,
        p_patch: patch,
        p_target_redemption_status: targetRedemptionStatus,
        p_release_reason: releaseReason,
      }
    );

    if (rpcError || !rpcData) {
      const msg = rpcError?.message || "";
      if (msg.includes("SHADI_ERR:")) {
        const cleanMsg =
          msg.split("SHADI_ERR:")[1]?.trim() ||
          "Unable to update inquiry status.";
        const status = cleanMsg.toLowerCase().includes("not found") ? 404 : 409;
        return NextResponse.json({ error: cleanMsg }, { status });
      }
      return NextResponse.json(
        { error: "Unable to update inquiry right now. No changes were saved." },
        { status: 500 }
      );
    }

    // Fetch latest redemption record (excluding customer_key) for immediate UI sync
    const { data: redRow } = await adminClient
      .from("shadi_discount_redemptions")
      .select(
        "id, discount_code_id, inquiry_id, code_snapshot, market_code, package_key, currency, original_amount, discount_amount, final_amount, status, reserved_at, reserved_until, redeemed_at, released_at, release_reason, created_at"
      )
      .eq("inquiry_id", id)
      .maybeSingle();

    return NextResponse.json({
      inquiry: mapInquiryRow(rpcData as Record<string, unknown>),
      redemption: redRow ?? null,
    });
  } catch {
    return NextResponse.json({ error: "Unable to update inquiry." }, { status: 500 });
  }
}
