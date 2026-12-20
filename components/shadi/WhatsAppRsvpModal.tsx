"use client";

import React, { useEffect, useState } from "react";
import { MessageCircle, X } from "lucide-react";
import type { ShadiEvent } from "@/lib/shadi/types";
import {
  buildRsvpWhatsAppMessage,
  buildWhatsAppUrl,
} from "@/lib/shadi/whatsapp";

interface WhatsAppRsvpModalProps {
  coupleNames: string;
  hostWhatsappNumber: string;
  events: ShadiEvent[];
  showGuestCount: boolean;
  buttonBg: string;
  buttonText: string;
}

/**
 * WhatsApp-only RSVP flow.
 * Does NOT send or store any RSVP data in the database.
 */
export default function WhatsAppRsvpModal({
  coupleNames,
  hostWhatsappNumber,
  events,
  showGuestCount,
  buttonBg,
  buttonText,
}: WhatsAppRsvpModalProps) {
  const [open, setOpen] = useState(false);
  const [attending, setAttending] = useState<boolean>(true);
  const [selectedEventIds, setSelectedEventIds] = useState<string[]>(() =>
    events.map((e) => e.id)
  );
  const [guestName, setGuestName] = useState("");
  const [guestCount, setGuestCount] = useState("");
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [open]);

  const toggleEvent = (eventId: string) => {
    setSelectedEventIds((prev) =>
      prev.includes(eventId)
        ? prev.filter((id) => id !== eventId)
        : [...prev, eventId]
    );
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!guestName.trim()) {
      setError("Please enter your name.");
      return;
    }

    if (attending && events.length > 0 && selectedEventIds.length === 0) {
      setError("Please select at least one event you plan to attend.");
      return;
    }

    const selectedTitles = events
      .filter((ev) => selectedEventIds.includes(ev.id))
      .map((ev) => ev.title);

    const text = buildRsvpWhatsAppMessage({
      coupleNames,
      attending,
      guestName,
      selectedEvents: selectedTitles,
      guestCount: showGuestCount && attending ? guestCount : null,
    });

    const url = buildWhatsAppUrl(hostWhatsappNumber, text);
    window.open(url, "_blank", "noopener,noreferrer");
    setOpen(false);
  };

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="inline-flex w-full sm:w-auto items-center justify-center gap-2 rounded-full px-8 py-3.5 text-sm font-semibold shadow-sm transition-opacity hover:opacity-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2"
        style={{ backgroundColor: buttonBg, color: buttonText }}
      >
        <MessageCircle className="h-4 w-4" aria-hidden="true" />
        <span>Confirm Attendance</span>
      </button>

      {open && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-xs"
          onClick={(e) => {
            if (e.target === e.currentTarget) setOpen(false);
          }}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="rsvp-modal-title"
            className="relative w-full max-w-md rounded-2xl border-2 border-black bg-white p-6 text-left text-gray-900 shadow-2xl"
          >
            <button
              type="button"
              onClick={() => setOpen(false)}
              aria-label="Close RSVP dialog"
              className="absolute right-4 top-4 rounded-full p-1.5 text-gray-500 hover:bg-gray-100 hover:text-black"
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </button>

            <h2
              id="rsvp-modal-title"
              className="font-heading text-xl font-bold text-[#0b131e]"
            >
              Confirm Attendance
            </h2>
            <p className="mt-1 text-xs text-gray-600">
              Opens WhatsApp with a prefilled RSVP message to the host. You
              press Send manually.
            </p>

            <form onSubmit={handleSubmit} className="mt-5 space-y-4">
              {error && (
                <div
                  role="alert"
                  className="rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-800"
                >
                  {error}
                </div>
              )}

              {/* Yes / No */}
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => setAttending(true)}
                  aria-pressed={attending}
                  className={`rounded-xl border-2 py-2.5 text-xs font-semibold transition-colors ${
                    attending
                      ? "border-black bg-[#0b131e] text-white"
                      : "border-gray-200 bg-white text-gray-700"
                  }`}
                >
                  Yes, Attending
                </button>
                <button
                  type="button"
                  onClick={() => setAttending(false)}
                  aria-pressed={!attending}
                  className={`rounded-xl border-2 py-2.5 text-xs font-semibold transition-colors ${
                    !attending
                      ? "border-black bg-[#0b131e] text-white"
                      : "border-gray-200 bg-white text-gray-700"
                  }`}
                >
                  No, Unable
                </button>
              </div>

              {/* Event selection (shown only if Yes) */}
              {attending && events.length > 0 && (
                <div className="space-y-2">
                  <p className="text-xs font-semibold text-gray-700">
                    Select Event(s)
                  </p>
                  <div className="space-y-1.5">
                    {events.map((ev) => (
                      <label
                        key={ev.id}
                        className="flex items-center gap-2 rounded-xl border border-gray-200 bg-[#fdfbf7] px-3 py-2 text-xs text-gray-800"
                      >
                        <input
                          type="checkbox"
                          checked={selectedEventIds.includes(ev.id)}
                          onChange={() => toggleEvent(ev.id)}
                        />
                        <span>
                          <strong>{ev.title}</strong> ({ev.eventDate})
                        </span>
                      </label>
                    ))}
                  </div>
                </div>
              )}

              {/* Guest Name */}
              <div>
                <label
                  htmlFor="rsvp-guest-name"
                  className="mb-1 block text-xs font-semibold text-gray-700"
                >
                  Your Name *
                </label>
                <input
                  id="rsvp-guest-name"
                  type="text"
                  required
                  value={guestName}
                  onChange={(e) => setGuestName(e.target.value)}
                  placeholder="Enter your full name"
                  className="h-11 w-full rounded-xl border-2 border-gray-200 px-3 text-sm focus:border-black focus:outline-none"
                />
              </div>

              {/* Optional self-reported guest count (hidden by default internationally) */}
              {attending && showGuestCount && (
                <div>
                  <label
                    htmlFor="rsvp-guest-count"
                    className="mb-1 block text-xs font-semibold text-gray-700"
                  >
                    Number of Guests (optional)
                  </label>
                  <input
                    id="rsvp-guest-count"
                    type="number"
                    min="1"
                    inputMode="numeric"
                    value={guestCount}
                    onChange={(e) => setGuestCount(e.target.value)}
                    placeholder="e.g. 2"
                    className="h-11 w-full rounded-xl border-2 border-gray-200 px-3 text-sm focus:border-black focus:outline-none"
                  />
                </div>
              )}

              <button
                type="submit"
                className="inline-flex w-full items-center justify-center gap-2 rounded-xl border-2 border-black bg-[#ffb703] py-3 text-sm font-semibold text-[#0b131e] hover:bg-amber-400 transition-colors"
              >
                <MessageCircle className="h-4 w-4" aria-hidden="true" />
                <span>Continue to WhatsApp</span>
              </button>
            </form>
          </div>
        </div>
      )}
    </>
  );
}
