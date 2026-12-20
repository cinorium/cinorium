import { NextRequest, NextResponse } from "next/server";
import { getShadiAdminUser } from "@/lib/shadi/auth";
import { createShadiServerClient } from "@/lib/shadi/supabase/server";
import { updateInvitationStatusSchema } from "@/lib/shadi/schemas";
import { mapInvitationRow } from "@/lib/shadi/mappers";
import { isThemeAllowedForPackage } from "@/lib/shadi/themes";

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
    return NextResponse.json({ error: "Invalid invitation ID." }, { status: 400 });
  }

  const body = await req.json().catch(() => null);
  const parsed = updateInvitationStatusSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || "Invalid invitation update." },
      { status: 400 }
    );
  }

  const d = parsed.data;
  const patch: Record<string, unknown> = {};
  if (d.slug !== undefined) patch.slug = d.slug;
  if (d.invitationType !== undefined) patch.invitation_type = d.invitationType;
  if (d.packageTier !== undefined) patch.package_tier = d.packageTier;
  if (d.themeKey !== undefined) patch.theme_key = d.themeKey;
  if (d.themeConfig !== undefined) patch.theme_config = d.themeConfig;
  if (d.coupleNames !== undefined) patch.couple_names = d.coupleNames;
  if (d.parentsNames !== undefined) patch.parents_names = d.parentsNames;
  if (d.heading !== undefined) patch.heading = d.heading;
  if (d.subtitle !== undefined) patch.subtitle = d.subtitle;
  if (d.culturalWording !== undefined) patch.cultural_wording = d.culturalWording;
  if (d.language !== undefined) patch.language = d.language;
  if (d.visibleSections !== undefined) patch.visible_sections = d.visibleSections;
  if (d.isIndexable !== undefined) patch.is_indexable = d.isIndexable;
  if (d.referenceImageUrl !== undefined) patch.reference_image_url = d.referenceImageUrl;
  if (d.primaryEventDate !== undefined) patch.primary_event_date = d.primaryEventDate;
  if (d.rsvpWhatsappNumber !== undefined) patch.rsvp_whatsapp_number = d.rsvpWhatsappNumber;
  if (d.publicationStatus !== undefined) patch.publication_status = d.publicationStatus;
  if (d.expiresAt !== undefined) patch.expires_at = d.expiresAt;
  if (d.showGuestCount !== undefined) patch.show_guest_count = d.showGuestCount;
  if (d.allowedEventsOverride !== undefined) patch.allowed_events_override = d.allowedEventsOverride;
  if (d.timezone !== undefined) patch.timezone = d.timezone;

  if (Object.keys(patch).length === 0) {
    return NextResponse.json({ error: "No fields provided to update." }, { status: 400 });
  }

  try {
    const supabase = await createShadiServerClient();

    // Enforce package-specific theme & themeConfig restrictions server-side on update.
    if (
      d.packageTier !== undefined ||
      d.themeKey !== undefined ||
      d.themeConfig !== undefined
    ) {
      const { data: existing, error: existingErr } = await supabase
        .from("shadi_invitations")
        .select("package_tier, theme_key")
        .eq("id", id)
        .maybeSingle();

      if (existingErr || !existing) {
        return NextResponse.json(
          { error: "Invitation not found." },
          { status: 404 }
        );
      }

      const effectivePackageTier = d.packageTier ?? String(existing.package_tier);
      const effectiveThemeKey = d.themeKey ?? String(existing.theme_key);

      if (
        d.themeConfig !== undefined &&
        effectivePackageTier !== "signature" &&
        Object.keys(d.themeConfig).length > 0
      ) {
        return NextResponse.json(
          {
            error:
              "Custom theme configuration is only allowed for the Signature package.",
          },
          { status: 400 }
        );
      }

      if (d.packageTier !== undefined || d.themeKey !== undefined) {
        const { data: pkg } = await supabase
          .from("shadi_packages")
          .select("allowed_themes")
          .eq("package_key", effectivePackageTier)
          .maybeSingle();

        if (
          !isThemeAllowedForPackage(
            effectivePackageTier,
            effectiveThemeKey,
            pkg && Array.isArray(pkg.allowed_themes)
              ? (pkg.allowed_themes as string[])
              : null
          )
        ) {
          return NextResponse.json(
            {
              error:
                effectivePackageTier === "essential"
                  ? "Essential package must use the fixed Cinorium Signature Green theme."
                  : "Selected theme is not allowed for this package.",
            },
            { status: 400 }
          );
        }
      }
    }

    const { data, error } = await supabase
      .from("shadi_invitations")
      .update(patch)
      .eq("id", id)
      .select("*")
      .single();

    if (error || !data) {
      return NextResponse.json(
        { error: error?.message || "Failed to update invitation." },
        { status: 500 }
      );
    }

    return NextResponse.json({ invitation: mapInvitationRow(data) });
  } catch {
    return NextResponse.json({ error: "Unable to update invitation." }, { status: 500 });
  }
}
