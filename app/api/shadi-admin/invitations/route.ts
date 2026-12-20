import { NextRequest, NextResponse } from "next/server";
import { getShadiAdminUser } from "@/lib/shadi/auth";
import { createShadiServerClient } from "@/lib/shadi/supabase/server";
import { createInvitationSchema } from "@/lib/shadi/schemas";
import { mapInvitationRow } from "@/lib/shadi/mappers";
import { isThemeAllowedForPackage } from "@/lib/shadi/themes";
import { DEFAULT_VISIBLE_SECTIONS } from "@/lib/shadi/types";

export async function POST(req: NextRequest) {
  const admin = await getShadiAdminUser();
  if (!admin) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const body = await req.json().catch(() => null);
  const parsed = createInvitationSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || "Invalid invitation data." },
      { status: 400 }
    );
  }

  const d = parsed.data;

  try {
    const supabase = await createShadiServerClient();

    // Validate package & theme rules server-side
    const { data: pkg } = await supabase
      .from("shadi_packages")
      .select("package_key, max_events, allowed_themes")
      .eq("package_key", d.packageTier)
      .maybeSingle();

    if (
      !isThemeAllowedForPackage(
        d.packageTier,
        d.themeKey,
        pkg && Array.isArray(pkg.allowed_themes)
          ? (pkg.allowed_themes as string[])
          : null
      )
    ) {
      return NextResponse.json(
        {
          error:
            d.packageTier === "essential"
              ? "Essential package must use the fixed Cinorium Signature Green theme."
              : "Selected theme is not allowed for this package.",
        },
        { status: 400 }
      );
    }

    // Reject non-empty custom themeConfig for non-Signature packages
    const hasCustomThemeConfig =
      d.themeConfig && Object.keys(d.themeConfig).length > 0;
    if (d.packageTier !== "signature" && hasCustomThemeConfig) {
      return NextResponse.json(
        {
          error:
            "Custom theme configuration is only allowed for the Signature package.",
        },
        { status: 400 }
      );
    }

    // Default allowed_events_override ONLY from a confirmed/accepted linked inquiry
    const CONFIRMED_ORDER_STATUSES = [
      "confirmed",
      "paid",
      "in_progress",
      "live",
      "completed",
    ];
    let allowedEventsOverride: number | null = d.allowedEventsOverride ?? null;
    if (allowedEventsOverride === null && d.linkInquiryId) {
      const { data: linkedInq } = await supabase
        .from("shadi_inquiries")
        .select("requested_events, inquiry_status")
        .eq("id", d.linkInquiryId)
        .maybeSingle();
      const includedEvents = Math.max(1, Number(pkg?.max_events) || 1);
      if (
        linkedInq &&
        CONFIRMED_ORDER_STATUSES.includes(String(linkedInq.inquiry_status)) &&
        typeof linkedInq.requested_events === "number" &&
        linkedInq.requested_events > includedEvents
      ) {
        allowedEventsOverride = linkedInq.requested_events;
      }
    }

    // Default 3-month expiry when not specified
    const defaultExpiry = new Date(
      Date.now() + 90 * 24 * 60 * 60 * 1000
    ).toISOString();

    const { data, error } = await supabase
      .from("shadi_invitations")
      .insert({
        slug: d.slug,
        invitation_type: d.invitationType,
        package_tier: d.packageTier,
        theme_key: d.themeKey,
        theme_config: d.packageTier === "signature" ? d.themeConfig : {},
        couple_names: d.coupleNames,
        parents_names: d.parentsNames,
        heading: d.heading,
        subtitle: d.subtitle,
        cultural_wording: d.culturalWording,
        language: d.language,
        visible_sections: d.visibleSections ?? DEFAULT_VISIBLE_SECTIONS,
        is_indexable: d.isIndexable,
        reference_image_url: d.referenceImageUrl,
        primary_event_date: d.primaryEventDate,
        timezone: d.timezone,
        rsvp_whatsapp_number: d.rsvpWhatsappNumber,
        show_guest_count: d.showGuestCount,
        allowed_events_override: allowedEventsOverride,
        expires_at: d.expiresAt ?? defaultExpiry,
        publication_status: d.publicationStatus,
      })
      .select("*")
      .single();

    if (error || !data) {
      return NextResponse.json(
        { error: error?.message || "Failed to create invitation." },
        { status: error?.code === "23505" ? 409 : 500 }
      );
    }

    // Optionally link to an existing inquiry
    if (d.linkInquiryId) {
      await supabase
        .from("shadi_inquiries")
        .update({ invitation_id: data.id })
        .eq("id", d.linkInquiryId);
    }

    return NextResponse.json({ invitation: mapInvitationRow(data) }, { status: 201 });
  } catch {
    return NextResponse.json(
      { error: "Unable to create invitation." },
      { status: 500 }
    );
  }
}
