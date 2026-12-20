"use client";

import React, { useSyncExternalStore } from "react";
import { formatGuestLocalTime } from "@/lib/shadi/datetime";

interface GuestLocalTimeProps {
  utcMs: number;
  venueTimezone: string;
  mutedColor: string;
}

const emptySubscribe = () => () => {};

function getGuestTimezoneSnapshot(): string | null {
  try {
    return Intl.DateTimeFormat().resolvedOptions().timeZone || null;
  } catch {
    return null;
  }
}

function getServerTimezoneSnapshot(): string | null {
  return null;
}

/**
 * Displays the event time in the guest's browser timezone when it differs
 * from the venue's IANA timezone, without replacing the venue-local time.
 */
export default function GuestLocalTime({
  utcMs,
  venueTimezone,
  mutedColor,
}: GuestLocalTimeProps) {
  const guestTz = useSyncExternalStore(
    emptySubscribe,
    getGuestTimezoneSnapshot,
    getServerTimezoneSnapshot
  );

  if (!guestTz || guestTz === venueTimezone) return null;

  let label: string | null = null;
  try {
    label = formatGuestLocalTime(utcMs, guestTz);
  } catch {
    return null;
  }

  if (!label) return null;

  return (
    <p className="text-xs italic" style={{ color: mutedColor }}>
      Your local time: {label}
    </p>
  );
}
