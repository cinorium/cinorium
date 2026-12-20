import { isValidIanaTimezone } from "./timezones";

/**
 * Computes the UTC offset in milliseconds for a given UTC instant in an IANA timezone.
 * Correctly handles DST transitions (e.g. America/New_York, Europe/London).
 */
function getTimezoneOffsetMs(utcMs: number, timeZone: string): number {
  const dtf = new Intl.DateTimeFormat("en-US", {
    timeZone,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
    hourCycle: "h23",
  });

  const parts = dtf.formatToParts(new Date(utcMs));
  const map: Record<string, number> = {};
  for (const part of parts) {
    if (part.type !== "literal") {
      map[part.type] = Number(part.value);
    }
  }

  const asUtc = Date.UTC(
    map.year,
    map.month - 1,
    map.day,
    map.hour === 24 ? 0 : map.hour,
    map.minute,
    map.second
  );
  return asUtc - utcMs;
}

/**
 * Converts a venue-local date (YYYY-MM-DD), time (HH:MM or HH:MM:SS), and IANA timezone
 * into the exact UTC instant (epoch milliseconds).
 * Independent of the server or browser local timezone.
 * Performs a two-pass offset adjustment to handle DST boundaries accurately.
 */
export function zonedDateTimeToUtcMs(
  dateStr: string,
  timeStr: string | null | undefined,
  timeZone: string
): number | null {
  const dateMatch = dateStr.match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (!dateMatch) return null;

  const year = Number(dateMatch[1]);
  const month = Number(dateMatch[2]);
  const day = Number(dateMatch[3]);

  let hour = 18;
  let minute = 0;
  let second = 0;
  if (timeStr) {
    const timeMatch = timeStr.match(/^(\d{2}):(\d{2})(?::(\d{2}))?/);
    if (timeMatch) {
      hour = Number(timeMatch[1]);
      minute = Number(timeMatch[2]);
      second = timeMatch[3] ? Number(timeMatch[3]) : 0;
    }
  }

  const tz = isValidIanaTimezone(timeZone) ? timeZone : "UTC";
  const naiveUtc = Date.UTC(year, month - 1, day, hour, minute, second);

  const offset1 = getTimezoneOffsetMs(naiveUtc, tz);
  const candidate1 = naiveUtc - offset1;
  const offset2 = getTimezoneOffsetMs(candidate1, tz);

  return naiveUtc - offset2;
}

export function formatVenueDate(
  dateStr: string,
  timeStr: string | null | undefined,
  timeZone: string
): string {
  const utcMs = zonedDateTimeToUtcMs(dateStr, timeStr, timeZone);
  if (utcMs === null) return dateStr;
  const tz = isValidIanaTimezone(timeZone) ? timeZone : "UTC";
  return new Intl.DateTimeFormat("en-US", {
    timeZone: tz,
    weekday: "long",
    year: "numeric",
    month: "long",
    day: "numeric",
  }).format(new Date(utcMs));
}

export function formatVenueTime(
  dateStr: string,
  timeStr: string | null | undefined,
  timeZone: string
): string | null {
  if (!timeStr) return null;
  const utcMs = zonedDateTimeToUtcMs(dateStr, timeStr, timeZone);
  if (utcMs === null) return timeStr.slice(0, 5);
  const tz = isValidIanaTimezone(timeZone) ? timeZone : "UTC";
  return new Intl.DateTimeFormat("en-US", {
    timeZone: tz,
    hour: "numeric",
    minute: "2-digit",
    hour12: true,
    timeZoneName: "short",
  }).format(new Date(utcMs));
}

export function formatGuestLocalTime(
  utcMs: number,
  guestTimeZone: string
): string {
  const tz = isValidIanaTimezone(guestTimeZone) ? guestTimeZone : "UTC";
  return new Intl.DateTimeFormat("en-US", {
    timeZone: tz,
    weekday: "short",
    month: "short",
    day: "numeric",
    hour: "numeric",
    minute: "2-digit",
    hour12: true,
    timeZoneName: "short",
  }).format(new Date(utcMs));
}
