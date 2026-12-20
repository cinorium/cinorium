"use client";

import React, { useEffect, useState } from "react";

interface EventCountdownProps {
  targetUtcMs: number;
  primaryColor: string;
  surfaceColor: string;
  borderColor: string;
  textColor: string;
  mutedColor: string;
}

interface TimeParts {
  days: number;
  hours: number;
  minutes: number;
  seconds: number;
  started: boolean;
}

function computeParts(targetUtcMs: number): TimeParts {
  const diff = targetUtcMs - Date.now();
  if (diff <= 0) {
    return { days: 0, hours: 0, minutes: 0, seconds: 0, started: true };
  }
  const totalSec = Math.floor(diff / 1000);
  const days = Math.floor(totalSec / 86400);
  const hours = Math.floor((totalSec % 86400) / 3600);
  const minutes = Math.floor((totalSec % 3600) / 60);
  const seconds = totalSec % 60;
  return { days, hours, minutes, seconds, started: false };
}

export default function EventCountdown({
  targetUtcMs,
  primaryColor,
  surfaceColor,
  borderColor,
  textColor,
  mutedColor,
}: EventCountdownProps) {
  const [parts, setParts] = useState<TimeParts | null>(null);

  useEffect(() => {
    const update = () => setParts(computeParts(targetUtcMs));
    update();
    const timer = setInterval(update, 1000);
    return () => clearInterval(timer);
  }, [targetUtcMs]);

  if (!parts) {
    return (
      <div
        className="grid grid-cols-4 gap-2 sm:gap-3"
        aria-label="Countdown loading"
      >
        {["Days", "Hours", "Mins", "Secs"].map((label) => (
          <div
            key={label}
            className="rounded-xl border px-2 py-3 text-center"
            style={{ backgroundColor: surfaceColor, borderColor }}
          >
            <div className="text-xl sm:text-2xl font-bold" style={{ color: primaryColor }}>
              --
            </div>
            <div className="text-[10px] uppercase tracking-wider" style={{ color: mutedColor }}>
              {label}
            </div>
          </div>
        ))}
      </div>
    );
  }

  if (parts.started) {
    return (
      <div
        className="rounded-2xl border px-5 py-4 text-center text-sm font-medium"
        style={{ backgroundColor: surfaceColor, borderColor, color: textColor }}
      >
        The celebration is underway.
      </div>
    );
  }

  const items = [
    { label: "Days", value: parts.days },
    { label: "Hours", value: parts.hours },
    { label: "Mins", value: parts.minutes },
    { label: "Secs", value: parts.seconds },
  ];

  return (
    <div
      className="grid grid-cols-4 gap-2 sm:gap-3"
      role="timer"
      aria-live="off"
    >
      {items.map((item) => (
        <div
          key={item.label}
          className="rounded-xl border px-2 py-3 text-center"
          style={{ backgroundColor: surfaceColor, borderColor }}
        >
          <div
            className="font-heading text-xl sm:text-2xl font-bold tabular-nums"
            style={{ color: primaryColor }}
          >
            {String(item.value).padStart(2, "0")}
          </div>
          <div
            className="text-[10px] uppercase tracking-wider"
            style={{ color: mutedColor }}
          >
            {item.label}
          </div>
        </div>
      ))}
    </div>
  );
}
