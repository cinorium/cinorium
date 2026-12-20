import { NextRequest, NextResponse } from "next/server";
import { getPublicInvitationBySlug } from "@/lib/shadi/public-queries";
import { buildEventsIcs } from "@/lib/shadi/ics";

export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ slug: string }> }
) {
  const { slug } = await params;
  const { status, invitation, events } = await getPublicInvitationBySlug(slug);

  if (status !== "found" || !invitation) {
    return NextResponse.json({ error: "Invitation not found." }, { status: 404 });
  }

  const { searchParams } = new URL(req.url);
  const eventId = searchParams.get("eventId");
  const selected = eventId
    ? events.filter((e) => e.id === eventId)
    : events;

  if (selected.length === 0) {
    return NextResponse.json({ error: "Event not found." }, { status: 404 });
  }

  const canonicalUrl = `https://www.cinorium.com/manahil/digital-wedding-invitations/${invitation.slug}`;
  const ics = buildEventsIcs(selected, invitation.coupleNames, canonicalUrl);
  const fileName = eventId
    ? `${invitation.slug}-${selected[0].title.toLowerCase().replace(/[^a-z0-9]+/g, "-")}.ics`
    : `${invitation.slug}-events.ics`;

  return new NextResponse(ics, {
    status: 200,
    headers: {
      "Content-Type": "text/calendar; charset=utf-8",
      "Content-Disposition": `attachment; filename="${fileName}"`,
      "Cache-Control": "no-store",
    },
  });
}
