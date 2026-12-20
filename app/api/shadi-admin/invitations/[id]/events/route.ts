import { NextRequest, NextResponse } from "next/server";
import { getShadiAdminUser } from "@/lib/shadi/auth";
import { createShadiServerClient } from "@/lib/shadi/supabase/server";
import { eventSchema, updateEventSchema } from "@/lib/shadi/schemas";
import { mapEventRow } from "@/lib/shadi/mappers";

const UUID_REGEX =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const admin = await getShadiAdminUser();
  if (!admin) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { id: invitationId } = await params;
  if (!UUID_REGEX.test(invitationId)) {
    return NextResponse.json({ error: "Invalid invitation ID." }, { status: 400 });
  }

  const body = await req.json().catch(() => null);
  const parsed = eventSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || "Invalid event data." },
      { status: 400 }
    );
  }

  const ev = parsed.data;
  try {
    const supabase = await createShadiServerClient();

    // Server-side event allowance check:
    // max_events is the package's included count, NOT a hard ceiling on paid extra events.
    // Respect allowed_events_override or linked accepted quote's requested_events.
    const { data: inv } = await supabase
      .from("shadi_invitations")
      .select("package_tier, allowed_events_override")
      .eq("id", invitationId)
      .maybeSingle();

    if (inv?.package_tier) {
      const [{ data: pkg }, { count }, { data: linkedInqs }] = await Promise.all([
        supabase
          .from("shadi_packages")
          .select("max_events")
          .eq("package_key", inv.package_tier)
          .maybeSingle(),
        supabase
          .from("shadi_events")
          .select("id", { count: "exact", head: true })
          .eq("invitation_id", invitationId),
        supabase
          .from("shadi_inquiries")
          .select("requested_events, inquiry_status")
          .eq("invitation_id", invitationId),
      ]);

      const includedEvents = Math.max(1, Number(pkg?.max_events) || 1);
      const overrideCap =
        typeof inv.allowed_events_override === "number" &&
        inv.allowed_events_override >= 1
          ? inv.allowed_events_override
          : null;

      const CONFIRMED_ORDER_STATUSES = new Set([
        "confirmed",
        "paid",
        "in_progress",
        "live",
        "completed",
      ]);

      let maxLinkedRequested: number | null = null;
      for (const row of linkedInqs || []) {
        const reqCount =
          typeof row.requested_events === "number" ? row.requested_events : null;
        if (
          reqCount !== null &&
          CONFIRMED_ORDER_STATUSES.has(String(row.inquiry_status))
        ) {
          maxLinkedRequested =
            maxLinkedRequested === null
              ? reqCount
              : Math.max(maxLinkedRequested, reqCount);
        }
      }

      const effectiveAllowedEvents =
        overrideCap ??
        (maxLinkedRequested !== null
          ? Math.max(includedEvents, maxLinkedRequested)
          : includedEvents);

      if (typeof count === "number" && count >= effectiveAllowedEvents) {
        return NextResponse.json(
          {
            error: `This invitation is approved for up to ${effectiveAllowedEvents} event(s) (${includedEvents} included in ${inv.package_tier}). Update the Approved Event Allowance or link a confirmed quote with paid extra events before adding more.`,
          },
          { status: 400 }
        );
      }
    }

    const { data, error } = await supabase
      .from("shadi_events")
      .insert({
        invitation_id: invitationId,
        title: ev.title,
        event_date: ev.eventDate,
        start_time: ev.startTime,
        end_time: ev.endTime,
        timezone: ev.timezone,
        venue_name: ev.venueName,
        venue_address: ev.venueAddress,
        google_maps_url: ev.googleMapsUrl,
        sort_order: ev.sortOrder,
      })
      .select("*")
      .single();

    if (error || !data) {
      return NextResponse.json(
        { error: error?.message || "Failed to add event." },
        { status: 500 }
      );
    }

    return NextResponse.json({ event: mapEventRow(data) }, { status: 201 });
  } catch {
    return NextResponse.json({ error: "Unable to add event." }, { status: 500 });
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

  const { id: invitationId } = await params;
  if (!UUID_REGEX.test(invitationId)) {
    return NextResponse.json({ error: "Invalid invitation ID." }, { status: 400 });
  }

  const body = await req.json().catch(() => null);
  const parsed = updateEventSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || "Invalid event update." },
      { status: 400 }
    );
  }

  const ev = parsed.data;
  const patch: Record<string, unknown> = {};
  if (ev.title !== undefined) patch.title = ev.title;
  if (ev.eventDate !== undefined) patch.event_date = ev.eventDate;
  if (ev.startTime !== undefined) patch.start_time = ev.startTime;
  if (ev.endTime !== undefined) patch.end_time = ev.endTime;
  if (ev.timezone !== undefined) patch.timezone = ev.timezone;
  if (ev.venueName !== undefined) patch.venue_name = ev.venueName;
  if (ev.venueAddress !== undefined) patch.venue_address = ev.venueAddress;
  if (ev.googleMapsUrl !== undefined) patch.google_maps_url = ev.googleMapsUrl;
  if (ev.sortOrder !== undefined) patch.sort_order = ev.sortOrder;

  if (Object.keys(patch).length === 0) {
    return NextResponse.json({ error: "No fields provided to update." }, { status: 400 });
  }

  try {
    const supabase = await createShadiServerClient();
    const { data, error } = await supabase
      .from("shadi_events")
      .update(patch)
      .eq("id", ev.id)
      .eq("invitation_id", invitationId)
      .select("*")
      .single();

    if (error || !data) {
      return NextResponse.json(
        { error: error?.message || "Failed to update event." },
        { status: 500 }
      );
    }

    return NextResponse.json({ event: mapEventRow(data) });
  } catch {
    return NextResponse.json({ error: "Unable to update event." }, { status: 500 });
  }
}

export async function DELETE(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const admin = await getShadiAdminUser();
  if (!admin) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { id: invitationId } = await params;
  const { searchParams } = new URL(req.url);
  const eventId = searchParams.get("eventId") || "";

  if (!UUID_REGEX.test(invitationId) || !UUID_REGEX.test(eventId)) {
    return NextResponse.json({ error: "Invalid ID." }, { status: 400 });
  }

  try {
    const supabase = await createShadiServerClient();
    const { error } = await supabase
      .from("shadi_events")
      .delete()
      .eq("id", eventId)
      .eq("invitation_id", invitationId);

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    return NextResponse.json({ success: true });
  } catch {
    return NextResponse.json({ error: "Unable to delete event." }, { status: 500 });
  }
}
