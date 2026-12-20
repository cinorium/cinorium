import { ImageResponse } from "next/og";
import { getPublicInvitationBySlug } from "@/lib/shadi/public-queries";
import { resolveShadiTheme } from "@/lib/shadi/themes";
import { formatVenueDate } from "@/lib/shadi/datetime";
import { INVITATION_TYPE_LABELS } from "@/lib/shadi/types";

export const size = {
  width: 1200,
  height: 630,
};
export const contentType = "image/png";

export default async function OpenGraphImage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const { status, invitation, events } = await getPublicInvitationBySlug(slug);

  if (status !== "found" || !invitation) {
    return new ImageResponse(
      (
        <div
          style={{
            width: "100%",
            height: "100%",
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            justifyContent: "center",
            backgroundColor: "#0b131e",
            color: "#fdfbf7",
            fontFamily: "sans-serif",
          }}
        >
          <div style={{ fontSize: 28, color: "#ffb703", letterSpacing: 4 }}>
            CINORIUM
          </div>
          <div style={{ fontSize: 48, fontWeight: 700, marginTop: 16 }}>
            Smart Digital Invitation
          </div>
        </div>
      ),
      { ...size }
    );
  }

  const theme = resolveShadiTheme(invitation.themeKey, invitation.themeConfig);
  const firstEvent = events[0];
  const dateLabel = firstEvent
    ? formatVenueDate(firstEvent.eventDate, firstEvent.startTime, firstEvent.timezone)
    : invitation.primaryEventDate
      ? invitation.primaryEventDate.slice(0, 10)
      : "";
  const typeLabel =
    invitation.heading ||
    INVITATION_TYPE_LABELS[invitation.invitationType] ||
    "Digital Invitation";

  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          justifyContent: "space-between",
          backgroundColor: theme.background,
          color: theme.text,
          padding: 64,
          border: `8px solid ${theme.primary}`,
          fontFamily: "serif",
        }}
      >
        <div
          style={{
            fontSize: 22,
            letterSpacing: 6,
            textTransform: "uppercase",
            color: theme.primary,
          }}
        >
          {typeLabel}
        </div>

        <div
          style={{
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            textAlign: "center",
          }}
        >
          <div style={{ fontSize: 78, fontWeight: 700, lineHeight: 1.1 }}>
            {invitation.coupleNames}
          </div>
          {dateLabel && (
            <div
              style={{
                fontSize: 30,
                color: theme.mutedText,
                marginTop: 24,
              }}
            >
              {dateLabel}
            </div>
          )}
        </div>

        <div
          style={{
            fontSize: 18,
            letterSpacing: 4,
            textTransform: "uppercase",
            color: theme.primary,
          }}
        >
          Made by Cinorium
        </div>
      </div>
    ),
    { ...size }
  );
}
