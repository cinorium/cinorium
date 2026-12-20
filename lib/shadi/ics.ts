import type { ShadiEvent } from "./types";
import { zonedDateTimeToUtcMs } from "./datetime";
import { isValidIanaTimezone } from "./timezones";

function escapeIcsText(value: string): string {
  return value
    .replace(/\\/g, "\\\\")
    .replace(/;/g, "\\;")
    .replace(/,/g, "\\,")
    .replace(/\r?\n/g, "\\n");
}

function formatUtcStamp(date: Date): string {
  const pad = (n: number) => String(n).padStart(2, "0");
  return (
    `${date.getUTCFullYear()}` +
    `${pad(date.getUTCMonth() + 1)}` +
    `${pad(date.getUTCDate())}T` +
    `${pad(date.getUTCHours())}` +
    `${pad(date.getUTCMinutes())}` +
    `${pad(date.getUTCSeconds())}Z`
  );
}

function formatLocalIcsDateTime(dateStr: string, timeStr: string): string {
  const d = dateStr.replace(/-/g, "");
  const m = timeStr.match(/^(\d{2}):(\d{2})(?::(\d{2}))?/);
  const hh = m ? m[1] : "18";
  const mm = m ? m[2] : "00";
  const ss = m && m[3] ? m[3] : "00";
  return `${d}T${hh}${mm}${ss}`;
}

function addHoursToLocalDate(
  dateStr: string,
  timeStr: string,
  hoursToAdd: number,
  timeZone: string
): string {
  const startMs = zonedDateTimeToUtcMs(dateStr, timeStr, timeZone);
  if (startMs === null) return formatLocalIcsDateTime(dateStr, timeStr);
  const endDate = new Date(startMs + hoursToAdd * 60 * 60 * 1000);
  const dtf = new Intl.DateTimeFormat("en-CA", {
    timeZone,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
    hourCycle: "h23",
  });
  const parts: Record<string, string> = {};
  for (const part of dtf.formatToParts(endDate)) {
    if (part.type !== "literal") parts[part.type] = part.value;
  }
  const hh = parts.hour === "24" ? "00" : parts.hour;
  return `${parts.year}${parts.month}${parts.day}T${hh}${parts.minute}${parts.second}`;
}

/**
 * Generates an RFC-5545 compliant .ics calendar file preserving each event's
 * explicit IANA timezone (TZID) and exact UTC fallback instant without server TZ drift.
 */
export function buildEventsIcs(
  events: ShadiEvent[],
  invitationTitle: string,
  canonicalUrl: string
): string {
  const dtStamp = formatUtcStamp(new Date());

  const lines: string[] = [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//Cinorium//Smart Digital Invitations//EN",
    "CALSCALE:GREGORIAN",
    "METHOD:PUBLISH",
    `X-WR-CALNAME:${escapeIcsText(invitationTitle)}`,
  ];

  for (const ev of events) {
    const tz = isValidIanaTimezone(ev.timezone) ? ev.timezone : "UTC";
    const summary = `${ev.title} — ${invitationTitle}`;
    const location = ev.venueAddress
      ? `${ev.venueName}, ${ev.venueAddress}`
      : ev.venueName;
    const descriptionParts = [`Invitation: ${canonicalUrl}`];
    if (ev.googleMapsUrl) descriptionParts.push(`Map: ${ev.googleMapsUrl}`);

    lines.push("BEGIN:VEVENT");
    lines.push(`UID:${ev.id}@cinorium.com`);
    lines.push(`DTSTAMP:${dtStamp}`);

    if (ev.startTime) {
      // Emit explicit UTC instant (computed strictly from venue IANA timezone)
      // when TZID is UTC, or TZID-tagged venue-local wall time for calendar apps.
      const dtStartLocal = formatLocalIcsDateTime(ev.eventDate, ev.startTime);
      const dtEndLocal = ev.endTime
        ? formatLocalIcsDateTime(ev.eventDate, ev.endTime)
        : addHoursToLocalDate(ev.eventDate, ev.startTime, 3, tz);

      if (tz === "UTC") {
        lines.push(`DTSTART:${dtStartLocal}Z`);
        lines.push(`DTEND:${dtEndLocal}Z`);
      } else {
        lines.push(`DTSTART;TZID=${tz}:${dtStartLocal}`);
        lines.push(`DTEND;TZID=${tz}:${dtEndLocal}`);
      }
    } else {
      const compactDate = ev.eventDate.replace(/-/g, "");
      const startMs = zonedDateTimeToUtcMs(ev.eventDate, "12:00", "UTC");
      const nextDay = startMs
        ? new Date(startMs + 24 * 60 * 60 * 1000).toISOString().slice(0, 10).replace(/-/g, "")
        : compactDate;
      lines.push(`DTSTART;VALUE=DATE:${compactDate}`);
      lines.push(`DTEND;VALUE=DATE:${nextDay}`);
    }

    lines.push(`SUMMARY:${escapeIcsText(summary)}`);
    lines.push(`LOCATION:${escapeIcsText(location)}`);
    lines.push(`DESCRIPTION:${escapeIcsText(descriptionParts.join("\n"))}`);
    lines.push(`URL:${canonicalUrl}`);
    lines.push("END:VEVENT");
  }

  lines.push("END:VCALENDAR");
  return lines.join("\r\n") + "\r\n";
}
