export interface TimezoneOption {
  value: string;
  label: string;
}

export const COMMON_TIMEZONES: TimezoneOption[] = [
  { value: "Asia/Karachi", label: "Pakistan — Karachi (PKT, UTC+5)" },
  { value: "America/New_York", label: "United States — New York (ET)" },
  { value: "America/Chicago", label: "United States — Chicago (CT)" },
  { value: "America/Denver", label: "United States — Denver (MT)" },
  { value: "America/Los_Angeles", label: "United States — Los Angeles (PT)" },
  { value: "Europe/London", label: "United Kingdom — London (GMT/BST)" },
  { value: "Asia/Singapore", label: "Singapore (SGT, UTC+8)" },
  { value: "Asia/Shanghai", label: "China — Shanghai (CST, UTC+8)" },
  { value: "Asia/Dubai", label: "UAE — Dubai (GST, UTC+4)" },
  { value: "Asia/Kolkata", label: "India — Kolkata (IST, UTC+5:30)" },
  { value: "Asia/Kuala_Lumpur", label: "Malaysia — Kuala Lumpur (MYT, UTC+8)" },
  { value: "Australia/Sydney", label: "Australia — Sydney (AET)" },
  { value: "Europe/Paris", label: "Europe — Paris (CET/CEST)" },
  { value: "America/Toronto", label: "Canada — Toronto (ET)" },
  { value: "UTC", label: "UTC" },
];

export const DEFAULT_TIMEZONE = "Asia/Karachi";

/**
 * Validates that a string is a recognized IANA timezone identifier
 * using the runtime Intl API. Never silently coerces invalid values.
 */
export function isValidIanaTimezone(timeZone: string): boolean {
  if (!timeZone || typeof timeZone !== "string" || timeZone.trim() === "") {
    return false;
  }
  try {
    Intl.DateTimeFormat(undefined, { timeZone: timeZone.trim() });
    return true;
  } catch {
    return false;
  }
}

/**
 * Normalizes a phone/WhatsApp number to digits only for customer lookup matching.
 */
export function normalizePhoneKey(value: string): string {
  return value.replace(/\D/g, "");
}
