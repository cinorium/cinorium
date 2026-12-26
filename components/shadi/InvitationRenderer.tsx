import React from "react";
import Link from "next/link";
import { Calendar, MapPin, MessageCircle } from "lucide-react";
import type { ShadiEvent, ShadiPublicInvitation } from "@/lib/shadi/types";
import { resolveShadiTheme, type ShadiThemeDefinition } from "@/lib/shadi/themes";
import {
  formatVenueDate,
  formatVenueTime,
  zonedDateTimeToUtcMs,
} from "@/lib/shadi/datetime";
import { buildCinoriumInvitationCtaUrl } from "@/lib/shadi/whatsapp";
import EventCountdown from "./EventCountdown";
import GuestLocalTime from "./GuestLocalTime";
import WhatsAppRsvpModal from "./WhatsAppRsvpModal";
import QrCodeCard from "./QrCodeCard";

interface InvitationRendererProps {
  invitation: ShadiPublicInvitation;
  events: ShadiEvent[];
  /**
   * When true, renders as an embedded card inside the showroom or modal
   * rather than a full-viewport page, and avoids duplicate <h1> tags.
   */
  embedded?: boolean;
  /** Compact mode trims secondary sections (QR/extra events) for side-by-side showroom cards. */
  compact?: boolean;
  /** Optional height class override for the fixed outer invitation frame. */
  frameHeightClass?: string;
}

type CornerPosition = "top-left" | "top-right" | "bottom-left" | "bottom-right";

function CornerOrnament({
  ornament,
  color,
  position,
}: {
  ornament: ShadiThemeDefinition["ornament"];
  color: string;
  position: CornerPosition;
}) {
  if (ornament === "hairline") {
    return null;
  }

  const posClass =
    ornament === "floral" || ornament === "botanical"
      ? position === "top-left"
        ? "-top-4 -left-5"
        : position === "top-right"
          ? "-top-4 -right-5 scale-x-[-1]"
          : position === "bottom-left"
            ? "-bottom-4 -left-5 scale-y-[-1]"
            : "-bottom-4 -right-5 scale-x-[-1] scale-y-[-1]"
      : position === "top-left"
        ? "-top-6 -left-6"
        : position === "top-right"
          ? "-top-6 -right-6 scale-x-[-1]"
          : position === "bottom-left"
            ? "-bottom-6 -left-6 scale-y-[-1]"
            : "-bottom-6 -right-6 scale-x-[-1] scale-y-[-1]";

  if (ornament === "floral") {
    return (
      <svg
        className={`pointer-events-none absolute z-20 ${posClass} h-28 w-28 opacity-28`}
        viewBox="0 0 120 120"
        fill="none"
        aria-hidden="true"
        style={{ color }}
      >
        <path
          d="M8 70 C 25 40, 48 22, 92 10"
          stroke="currentColor"
          strokeWidth="1"
        />
        <ellipse
          cx="34"
          cy="34"
          rx="11"
          ry="5"
          transform="rotate(-38 34 34)"
          fill="currentColor"
          opacity="0.35"
        />
        <ellipse
          cx="58"
          cy="20"
          rx="9"
          ry="4.2"
          transform="rotate(-24 58 20)"
          fill="currentColor"
          opacity="0.28"
        />
        <circle cx="24" cy="52" r="5" fill="currentColor" opacity="0.25" />
        <circle cx="72" cy="14" r="3.5" fill="currentColor" opacity="0.22" />
      </svg>
    );
  }

  if (ornament === "botanical") {
    return (
      <svg
        className={`pointer-events-none absolute z-20 ${posClass} h-28 w-28 opacity-22`}
        viewBox="0 0 100 100"
        fill="none"
        aria-hidden="true"
        style={{ color }}
      >
        <path d="M0 64 Q 32 32 64 0" stroke="currentColor" strokeWidth="0.9" />
        <path
          d="M14 48 C 12 34, 24 26, 32 32 C 28 42, 20 48, 14 48 Z"
          stroke="currentColor"
          strokeWidth="0.7"
          fill="currentColor"
          fillOpacity="0.16"
        />
        <path
          d="M34 28 C 34 14, 46 8, 52 14 C 48 24, 40 28, 34 28 Z"
          stroke="currentColor"
          strokeWidth="0.7"
          fill="currentColor"
          fillOpacity="0.16"
        />
      </svg>
    );
  }

  // Royal Gold exact reference SVG geometric corner arcs
  return (
    <svg
      className={`pointer-events-none absolute z-20 ${posClass} h-32 w-32 opacity-20`}
      viewBox="0 0 100 100"
      fill="none"
      aria-hidden="true"
      style={{ color }}
    >
      <circle cx="20" cy="20" r="45" stroke="currentColor" strokeWidth="0.6" />
      <circle
        cx="20"
        cy="20"
        r="34"
        stroke="currentColor"
        strokeWidth="0.6"
        strokeDasharray="2 3"
      />
      <path d="M0 55 Q 35 35 55 0" stroke="currentColor" strokeWidth="0.8" />
    </svg>
  );
}

function OrnateDivider({
  theme,
  className = "",
}: {
  theme: ShadiThemeDefinition;
  className?: string;
}) {
  return (
    <div
      className={`flex items-center justify-center gap-3 ${className}`}
      aria-hidden="true"
    >
      <div
        className="h-px flex-1 max-w-[75px] opacity-65"
        style={{
          background: `linear-gradient(90deg, transparent, ${theme.primary}, transparent)`,
        }}
      />
      <span className="text-sm leading-none" style={{ color: theme.primary }}>
        {theme.dividerSymbol}
      </span>
      <div
        className="h-px flex-1 max-w-[75px] opacity-65"
        style={{
          background: `linear-gradient(90deg, transparent, ${theme.primary}, transparent)`,
        }}
      />
    </div>
  );
}

export default function InvitationRenderer({
  invitation,
  events,
  embedded = false,
  compact = false,
  frameHeightClass,
}: InvitationRendererProps) {
  const theme = resolveShadiTheme(invitation.themeKey, invitation.themeConfig);
  const vis = invitation.visibleSections;
  const canonicalUrl = `https://www.cinorium.com/manahil/digital-wedding-invitations/${invitation.slug}`;
  const isRtl = invitation.language === "ur";

  const primaryEvent = events[1] ?? events[0];
  const countdownTargetUtc = primaryEvent
    ? zonedDateTimeToUtcMs(
      primaryEvent.eventDate,
      primaryEvent.startTime,
      primaryEvent.timezone
    )
    : invitation.primaryEventDate
      ? Date.parse(invitation.primaryEventDate)
      : null;

  const serifFamily = "var(--font-shadi-serif), 'Playfair Display', Georgia, serif";
  const scriptFamily = "var(--font-shadi-script), 'Great Vibes', cursive";
  const sansFamily = "var(--font-shadi-sans), 'Inter', sans-serif";

  const isSans = theme.headingStyle === "sans";
  const headingFontStyle = {
    fontFamily: isSans ? sansFamily : serifFamily,
  };

  const nameParts = invitation.coupleNames
    .split(/\s*&\s*/)
    .map((s) => s.trim())
    .filter(Boolean);
  const hasTwoNames = nameParts.length === 2;

  const dateBadgeText = primaryEvent
    ? formatVenueDate(
      primaryEvent.eventDate,
      primaryEvent.startTime,
      primaryEvent.timezone
    )
    : null;

  const visibleEvents = compact ? events.slice(0, 2) : events;
  const cinoriumCtaUrl = buildCinoriumInvitationCtaUrl(invitation.coupleNames);
  const NameTag = embedded ? "h3" : "h1";

  const resolvedHeightClass =
    frameHeightClass ??
    (embedded
      ? compact
        ? "h-[600px]"
        : "h-[calc(100dvh-7.5rem)] max-h-[820px]"
      : "h-[calc(100dvh-1.5rem)] sm:h-[calc(100dvh-2.5rem)] max-h-[920px]");

  const cardInner = (
    <article
      dir={isRtl ? "rtl" : "ltr"}
      className={`relative mx-auto flex w-full max-w-[480px] flex-col overflow-hidden ${resolvedHeightClass}`}
      style={{
        fontFamily: sansFamily,
        background: theme.heroGradient,
        backgroundColor: theme.background,
        color: theme.text,
        borderColor: theme.border,
        borderWidth: "1px",
        borderStyle: "solid",
        borderRadius: theme.cardRadius,
        boxShadow: theme.shadowGlow,
      }}
    >
      {/* Fixed 4-corner theme ornaments (never scroll with inner content) */}
      <CornerOrnament ornament={theme.ornament} color={theme.primary} position="top-left" />
      <CornerOrnament ornament={theme.ornament} color={theme.primary} position="top-right" />
      <CornerOrnament ornament={theme.ornament} color={theme.primary} position="bottom-left" />
      <CornerOrnament ornament={theme.ornament} color={theme.primary} position="bottom-right" />

      {/* Fixed architectural hairline frame strictly for Minimal theme */}
      {theme.ornament === "hairline" && (
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-3 z-20 border opacity-60"
          style={{ borderColor: theme.border }}
        />
      )}

      {/* Scrollable Inner Content ONLY */}
      <div className="relative z-10 flex-1 overflow-y-auto overscroll-contain no-scrollbar">
        {/* HERO SECTION */}
        <header
          className={`relative text-center ${compact ? "px-5 pt-10 pb-6" : "px-6 pt-14 pb-10 sm:pt-16"
            }`}
        >
          <div className="relative z-10">
            {vis.culturalWording && invitation.culturalWording && (() => {
              const hasArabicScript = /[\u0600-\u06FF]/.test(invitation.culturalWording);
              return (
                <p
                  className={
                    hasArabicScript
                      ? "mb-3 text-xl sm:text-2xl tracking-wide"
                      : "mb-3 text-[10px] sm:text-xs uppercase tracking-[0.24em]"
                  }
                  style={
                    hasArabicScript
                      ? { color: theme.primary, fontFamily: "Georgia, serif" }
                      : { color: theme.mutedText }
                  }
                >
                  {invitation.culturalWording}
                </p>
              );
            })()}

            {vis.parents && invitation.parentsNames && (
              <p
                className="text-[10px] sm:text-xs uppercase tracking-[0.24em]"
                style={{ color: theme.mutedText }}
              >
                {invitation.parentsNames}
              </p>
            )}

            <OrnateDivider theme={theme} className={compact ? "my-4" : "my-5"} />

            {/* Couple Names */}
            {hasTwoNames ? (
              <div className="my-3 space-y-0.5">
                <NameTag
                  className={
                    theme.coupleNameStyle === "script"
                      ? compact
                        ? "text-4xl sm:text-5xl leading-[1.08]"
                        : "text-6xl sm:text-[68px] leading-[1.06]"
                      : theme.coupleNameStyle === "sans"
                        ? compact
                          ? "text-[26px] font-medium uppercase tracking-[0.14em] leading-tight"
                          : "text-3xl sm:text-4xl font-medium uppercase tracking-[0.16em] leading-tight"
                        : compact
                          ? "text-3xl font-semibold tracking-tight leading-tight"
                          : "text-4xl sm:text-5xl font-semibold tracking-tight leading-tight"
                  }
                  style={{
                    color: theme.primary,
                    fontFamily:
                      theme.coupleNameStyle === "script"
                        ? scriptFamily
                        : theme.coupleNameStyle === "sans"
                          ? sansFamily
                          : serifFamily,
                  }}
                >
                  {nameParts[0]}
                </NameTag>
                <p
                  className={
                    theme.coupleNameStyle === "sans"
                      ? "text-xs font-medium uppercase tracking-[0.3em] py-0.5"
                      : "italic text-lg sm:text-xl"
                  }
                  style={{
                    color: theme.mutedText,
                    fontFamily:
                      theme.coupleNameStyle === "sans" ? sansFamily : serifFamily,
                  }}
                >
                  &amp;
                </p>
                <p
                  className={
                    theme.coupleNameStyle === "script"
                      ? compact
                        ? "text-4xl sm:text-5xl leading-[1.08]"
                        : "text-6xl sm:text-[68px] leading-[1.06]"
                      : theme.coupleNameStyle === "sans"
                        ? compact
                          ? "text-[26px] font-medium uppercase tracking-[0.14em] leading-tight"
                          : "text-3xl sm:text-4xl font-medium uppercase tracking-[0.16em] leading-tight"
                        : compact
                          ? "text-3xl font-semibold tracking-tight leading-tight"
                          : "text-4xl sm:text-5xl font-semibold tracking-tight leading-tight"
                  }
                  style={{
                    color: theme.primary,
                    fontFamily:
                      theme.coupleNameStyle === "script"
                        ? scriptFamily
                        : theme.coupleNameStyle === "sans"
                          ? sansFamily
                          : serifFamily,
                  }}
                >
                  {nameParts[1]}
                </p>
              </div>
            ) : (
              <NameTag
                className={
                  compact
                    ? "my-3 text-3xl font-semibold leading-tight"
                    : "my-4 text-5xl font-semibold leading-tight"
                }
                style={{
                  color: theme.primary,
                  fontFamily:
                    theme.coupleNameStyle === "script"
                      ? scriptFamily
                      : serifFamily,
                }}
              >
                {invitation.coupleNames}
              </NameTag>
            )}

            <p
              className={`mt-3 uppercase ${isSans
                  ? "text-[11px] sm:text-xs font-semibold tracking-[0.24em]"
                  : "text-xs sm:text-sm tracking-[0.28em]"
                }`}
              style={{ color: theme.text, ...headingFontStyle }}
            >
              {invitation.heading}
            </p>

            {dateBadgeText && (
              <div
                className="mt-4 inline-flex items-center gap-2 rounded-full border px-4 py-2 text-[10px] sm:text-xs font-medium uppercase tracking-[0.16em]"
                style={{
                  backgroundColor: theme.surface,
                  borderColor: theme.border,
                  color: theme.text,
                }}
              >
                <span>{dateBadgeText}</span>
              </div>
            )}

            {invitation.subtitle && (
              <p
                className="mx-auto mt-4 max-w-[300px] text-xs leading-relaxed"
                style={{ color: theme.mutedText }}
              >
                {invitation.subtitle}
              </p>
            )}
          </div>
        </header>

        {/* BODY */}
        <div className={compact ? "px-4 pb-6 pt-4 space-y-5" : "px-6 pb-10 pt-6 space-y-6"}>
          {/* Countdown */}
          {vis.countdown &&
            countdownTargetUtc &&
            !Number.isNaN(countdownTargetUtc) && (
              <section aria-label="Event countdown" className="text-center space-y-3">
                <p
                  className="text-[10px] uppercase tracking-[0.26em]"
                  style={{ color: theme.mutedText }}
                >
                  Counting Down To The Big Day
                </p>
                <EventCountdown
                  targetUtcMs={countdownTargetUtc}
                  primaryColor={theme.primary}
                  surfaceColor={theme.surface}
                  borderColor={theme.border}
                  textColor={theme.text}
                  mutedColor={theme.mutedText}
                />
              </section>
            )}

          {/* Events */}
          {vis.events && visibleEvents.length > 0 && (
            <section aria-label="Event schedule" className="space-y-3.5">
              <div className="text-center">
                <p
                  className="text-[10px] uppercase tracking-[0.26em]"
                  style={{ color: theme.mutedText }}
                >
                  {visibleEvents.length === 1 ? "Event Details" : "Celebration Events"}
                </p>
                <h4
                  className={compact ? "mt-0.5 text-lg font-semibold" : "mt-1 text-2xl font-semibold"}
                  style={{ color: theme.text, ...headingFontStyle }}
                >
                  {visibleEvents.length === 1 ? visibleEvents[0].title : "Wedding Itinerary"}
                </h4>
              </div>

              <div className="space-y-3">
                {visibleEvents.map((ev, idx) => {
                  const venueDate = formatVenueDate(
                    ev.eventDate,
                    ev.startTime,
                    ev.timezone
                  );
                  const venueStart = formatVenueTime(
                    ev.eventDate,
                    ev.startTime,
                    ev.timezone
                  );
                  const venueEnd = formatVenueTime(
                    ev.eventDate,
                    ev.endTime,
                    ev.timezone
                  );
                  const utcMs = zonedDateTimeToUtcMs(
                    ev.eventDate,
                    ev.startTime,
                    ev.timezone
                  );

                  return (
                    <div
                      key={ev.id}
                      className={`rounded-2xl border ${compact ? "p-4" : "p-5"} space-y-2`}
                      style={{
                        backgroundColor: theme.surface,
                        borderColor: theme.border,
                      }}
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <span
                            className="inline-block rounded-full border px-2.5 py-0.5 text-[9px] font-semibold uppercase tracking-[0.2em]"
                            style={{
                              backgroundColor: theme.background,
                              color: theme.primary,
                              borderColor: theme.border,
                            }}
                          >
                            Event {String(idx + 1).padStart(2, "0")}
                          </span>
                          <h5
                            className="mt-2 text-lg font-semibold"
                            style={{ color: theme.text, ...headingFontStyle }}
                          >
                            {ev.title}
                          </h5>
                        </div>
                      </div>

                      <p className="text-xs" style={{ color: theme.mutedText }}>
                        {venueDate}
                      </p>
                      {venueStart && (
                        <p className="text-xs font-medium" style={{ color: theme.primary }}>
                          {venueStart}
                          {venueEnd ? ` – ${venueEnd}` : ""} ({ev.timezone})
                        </p>
                      )}
                      {!compact && utcMs !== null && ev.startTime && (
                        <GuestLocalTime
                          utcMs={utcMs}
                          venueTimezone={ev.timezone}
                          mutedColor={theme.mutedText}
                        />
                      )}
                      <p
                        className="text-xs leading-relaxed"
                        style={{ color: theme.mutedText }}
                      >
                        {ev.venueName}
                        {ev.venueAddress ? `, ${ev.venueAddress}` : ""}
                      </p>

                      {!compact && (vis.maps || vis.calendar) && (
                        <div className="flex flex-wrap gap-2 pt-2">
                          {vis.maps && ev.googleMapsUrl && (
                            <a
                              href={ev.googleMapsUrl}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-flex items-center gap-1.5 rounded-full border px-3.5 py-1.5 text-[11px] font-medium transition-opacity hover:opacity-85"
                              style={{ borderColor: theme.border, color: theme.text }}
                            >
                              <MapPin className="h-3.5 w-3.5" aria-hidden="true" />
                              <span>Maps</span>
                            </a>
                          )}
                          {vis.calendar && (
                            <a
                              href={`/api/shadi/${encodeURIComponent(invitation.slug)}/ics?eventId=${encodeURIComponent(ev.id)}`}
                              className="inline-flex items-center gap-1.5 rounded-full border px-3.5 py-1.5 text-[11px] font-medium transition-opacity hover:opacity-85"
                              style={{ borderColor: theme.border, color: theme.primary }}
                            >
                              <Calendar className="h-3.5 w-3.5" aria-hidden="true" />
                              <span>Calendar</span>
                            </a>
                          )}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>

              {compact && events.length > 2 && (
                <p
                  className="text-center text-[11px]"
                  style={{ color: theme.mutedText }}
                >
                  + {events.length - 2} more{" "}
                  {events.length - 2 === 1 ? "event" : "events"} inside full preview
                </p>
              )}
            </section>
          )}

          {/* WhatsApp-Only RSVP */}
          {!compact && vis.rsvp && invitation.rsvpWhatsappNumber && (
            <section
              aria-label="RSVP"
              className="rounded-3xl border p-6 text-center space-y-3"
              style={{
                backgroundColor: theme.surface,
                borderColor: theme.border,
              }}
            >
              <h4
                className="text-xl font-semibold"
                style={{ color: theme.text, ...headingFontStyle }}
              >
                Kindly Respond (RSVP)
              </h4>
              <p
                className="mx-auto max-w-xs text-xs leading-relaxed"
                style={{ color: theme.mutedText }}
              >
                Please confirm your attendance on WhatsApp so we can welcome you
                warmly.
              </p>
              <div className="pt-1">
                <WhatsAppRsvpModal
                  coupleNames={invitation.coupleNames}
                  hostWhatsappNumber={invitation.rsvpWhatsappNumber}
                  events={events}
                  showGuestCount={invitation.showGuestCount}
                  buttonBg={theme.buttonBg}
                  buttonText={theme.buttonText}
                />
              </div>
            </section>
          )}

          {/* QR Code */}
          {!compact && vis.qr && (
            <section aria-label="Share QR code" className="space-y-3 text-center">
              <h4
                className="text-base font-semibold"
                style={{ color: theme.text, ...headingFontStyle }}
              >
                Share This Invitation
              </h4>
              <QrCodeCard
                url={canonicalUrl}
                slug={invitation.slug}
                primaryColor={theme.primary}
                borderColor={theme.border}
                textColor={theme.text}
                mutedColor={theme.mutedText}
                surfaceColor={theme.surface}
              />
            </section>
          )}

          {/* Footer Branding */}
          <footer
            dir="ltr"
            className="pt-4 text-center space-y-3 text-[11px]"
            style={{ color: theme.mutedText }}
          >
            <div
              className="h-px w-full opacity-60"
              style={{
                background: `linear-gradient(90deg, transparent, ${theme.primary}, transparent)`,
              }}
            />
            <div className="pt-2 space-y-1.5">
              <p className="text-xs font-medium" style={{ color: theme.text }}>
                Digital Wedding Invitations
              </p>
              <p className="text-[11px]" style={{ color: theme.mutedText }}>
                <Link
                  href="/manahil"
                  className="font-semibold tracking-wide underline underline-offset-4 transition-opacity hover:opacity-80"
                  style={{ color: theme.primary }}
                >
                  Manahil
                </Link>{" "}
                by{" "}
                <a
                  href="https://www.cinorium.com"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="font-semibold uppercase tracking-wider underline underline-offset-4 transition-opacity hover:opacity-80"
                  style={{ color: theme.primary }}
                >
                  Cinorium
                </a>
              </p>
            </div>
            {!compact && (
              <div className="pt-1">
                <a
                  href={cinoriumCtaUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 rounded-full border px-4 py-2 text-[11px] font-medium transition-opacity hover:opacity-85"
                  style={{
                    backgroundColor: theme.surface,
                    borderColor: theme.border,
                    color: theme.text,
                  }}
                >
                  <MessageCircle className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Create your invitation with Cinorium</span>
                </a>
              </div>
            )}
          </footer>
        </div>
      </div>
    </article>
  );

  if (embedded) {
    return cardInner;
  }

  return (
    <div
      className="h-[100dvh] w-full overflow-hidden p-3 sm:p-5 flex justify-center items-center"
      style={{ backgroundColor: theme.outerBackground }}
    >
      {cardInner}
    </div>
  );
}
