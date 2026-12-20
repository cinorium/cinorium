"use client";

import React, { useState } from "react";
import Link from "next/link";
import { ArrowLeft, ExternalLink, Eye, Plus, Trash2 } from "lucide-react";
import {
  INVITATION_TYPE_LABELS,
  PUBLICATION_STATUS_LABELS,
  type ShadiEvent,
  type ShadiInquiry,
  type ShadiInvitation,
  type ShadiInvitationLanguage,
  type ShadiInvitationType,
  type ShadiPackage,
  type ShadiPublicationStatus,
  type ShadiThemeConfig,
  type ShadiVisibleSections,
} from "@/lib/shadi/types";
import { COMMON_TIMEZONES, DEFAULT_TIMEZONE } from "@/lib/shadi/timezones";
import {
  resolveAllowedThemesForPackage,
  SHADI_THEME_LIST,
} from "@/lib/shadi/themes";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Button } from "@/components/ui/button";
import QrCodeCard from "@/components/shadi/QrCodeCard";
import { InquiryStatusBadge, PublicationStatusBadge } from "./StatusBadge";

interface InvitationDetailViewProps {
  initialInvitation: ShadiInvitation;
  initialEvents: ShadiEvent[];
  linkedInquiries: ShadiInquiry[];
  packages?: ShadiPackage[];
}

export default function InvitationDetailView({
  initialInvitation,
  initialEvents,
  linkedInquiries,
  packages = [],
}: InvitationDetailViewProps) {
  const [invitation, setInvitation] = useState<ShadiInvitation>(initialInvitation);
  const [events, setEvents] = useState<ShadiEvent[]>(initialEvents);
  const [nowTs] = useState(() => Date.now());

  // Invitation editor form state
  const [coupleNames, setCoupleNames] = useState(initialInvitation.coupleNames);
  const [parentsNames, setParentsNames] = useState(
    initialInvitation.parentsNames || ""
  );
  const [heading, setHeading] = useState(initialInvitation.heading);
  const [subtitle, setSubtitle] = useState(initialInvitation.subtitle || "");
  const [culturalWording, setCulturalWording] = useState(
    initialInvitation.culturalWording || ""
  );
  const [invitationType, setInvitationType] = useState<ShadiInvitationType>(
    initialInvitation.invitationType
  );
  const [themeKey, setThemeKey] = useState(initialInvitation.themeKey);
  const [themeConfig, setThemeConfig] = useState<ShadiThemeConfig>(
    initialInvitation.themeConfig || {}
  );
  const [referenceImageUrl, setReferenceImageUrl] = useState(
    initialInvitation.referenceImageUrl || ""
  );
  const [language, setLanguage] = useState<ShadiInvitationLanguage>(
    initialInvitation.language || "en"
  );
  const [rsvpWhatsappNumber, setRsvpWhatsappNumber] = useState(
    initialInvitation.rsvpWhatsappNumber || ""
  );
  const [visibleSections, setVisibleSections] = useState<ShadiVisibleSections>(
    initialInvitation.visibleSections
  );
  const [isIndexable, setIsIndexable] = useState(initialInvitation.isIndexable);
  const [publicationStatus, setPublicationStatus] =
    useState<ShadiPublicationStatus>(initialInvitation.publicationStatus);
  const [expiresAt, setExpiresAt] = useState(
    initialInvitation.expiresAt ? initialInvitation.expiresAt.slice(0, 10) : ""
  );
  const [timezone, setTimezone] = useState(
    initialInvitation.timezone || DEFAULT_TIMEZONE
  );
  const [showGuestCount, setShowGuestCount] = useState(
    initialInvitation.showGuestCount
  );
  const [allowedEventsOverride, setAllowedEventsOverride] = useState(
    initialInvitation.allowedEventsOverride !== null
      ? String(initialInvitation.allowedEventsOverride)
      : ""
  );
  const [isSavingInv, setIsSavingInv] = useState(false);
  const [invMessage, setInvMessage] = useState<{
    type: "ok" | "err";
    text: string;
  } | null>(null);

  // New Event form (timezone-aware foundation)
  const [evTitle, setEvTitle] = useState("");
  const [evDate, setEvDate] = useState("");
  const [evStartTime, setEvStartTime] = useState("");
  const [evEndTime, setEvEndTime] = useState("");
  const [evTimezone, setEvTimezone] = useState(
    initialInvitation.timezone || DEFAULT_TIMEZONE
  );
  const [evVenueName, setEvVenueName] = useState("");
  const [evVenueAddress, setEvVenueAddress] = useState("");
  const [evMapsUrl, setEvMapsUrl] = useState("");
  const [isAddingEvent, setIsAddingEvent] = useState(false);
  const [evMessage, setEvMessage] = useState<{
    type: "ok" | "err";
    text: string;
  } | null>(null);

  const matchingPackage = packages.find(
    (p) => p.packageKey === invitation.packageTier
  );
  const allowedThemeKeys = resolveAllowedThemesForPackage(
    invitation.packageTier,
    matchingPackage?.allowedThemes
  );
  const effectiveThemeKey = allowedThemeKeys.includes(themeKey)
    ? themeKey
    : allowedThemeKeys[0] || "signature-green";
  const isSignatureCustom =
    invitation.packageTier === "signature" || effectiveThemeKey === "custom";

  const handleSaveInvitation = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSavingInv(true);
    setInvMessage(null);

    try {
      const cleanedThemeConfig: ShadiThemeConfig = {};
      if (isSignatureCustom) {
        const stringKeys = [
          "primaryColor",
          "accentColor",
          "backgroundColor",
          "surfaceColor",
          "textColor",
          "headingFont",
          "bodyFont",
        ] as const;
        for (const key of stringKeys) {
          const val = themeConfig[key];
          if (typeof val === "string" && val.trim()) {
            cleanedThemeConfig[key] = val.trim();
          }
        }
      }

      const res = await fetch(`/api/shadi-admin/invitations/${invitation.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          coupleNames,
          parentsNames: parentsNames || null,
          heading,
          subtitle: subtitle || null,
          culturalWording: culturalWording || null,
          invitationType,
          themeKey: effectiveThemeKey,
          themeConfig: isSignatureCustom ? cleanedThemeConfig : themeConfig,
          referenceImageUrl: isSignatureCustom
            ? referenceImageUrl.trim() || null
            : invitation.referenceImageUrl,
          language,
          rsvpWhatsappNumber: rsvpWhatsappNumber || null,
          visibleSections,
          isIndexable,
          publicationStatus,
          expiresAt: expiresAt ? `${expiresAt}T23:59:59.000Z` : null,
          timezone,
          showGuestCount,
          allowedEventsOverride:
            allowedEventsOverride === "" ? null : Number(allowedEventsOverride),
        }),
      });
      const data = await res.json();
      if (!res.ok || !data.invitation) {
        setInvMessage({
          type: "err",
          text: data.error || "Failed to update invitation.",
        });
        return;
      }
      setInvitation(data.invitation);
      setInvMessage({ type: "ok", text: "Invitation settings updated." });
    } catch {
      setInvMessage({
        type: "err",
        text: "Network error while updating invitation.",
      });
    } finally {
      setIsSavingInv(false);
    }
  };

  const handleAddEvent = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsAddingEvent(true);
    setEvMessage(null);

    try {
      const res = await fetch(
        `/api/shadi-admin/invitations/${invitation.id}/events`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            title: evTitle,
            eventDate: evDate,
            startTime: evStartTime || null,
            endTime: evEndTime || null,
            timezone: evTimezone,
            venueName: evVenueName,
            venueAddress: evVenueAddress || null,
            googleMapsUrl: evMapsUrl || null,
            sortOrder: events.length,
          }),
        }
      );
      const data = await res.json();
      if (!res.ok || !data.event) {
        setEvMessage({
          type: "err",
          text: data.error || "Failed to add event.",
        });
        return;
      }
      setEvents((prev) => [...prev, data.event]);
      setEvTitle("");
      setEvDate("");
      setEvStartTime("");
      setEvEndTime("");
      setEvVenueName("");
      setEvVenueAddress("");
      setEvMapsUrl("");
      setEvMessage({ type: "ok", text: "Event added with timezone preserved." });
    } catch {
      setEvMessage({ type: "err", text: "Network error while adding event." });
    } finally {
      setIsAddingEvent(false);
    }
  };

  const handleUpdateEventTimezone = async (
    eventId: string,
    newTimezone: string
  ) => {
    setEvMessage(null);
    try {
      const res = await fetch(
        `/api/shadi-admin/invitations/${invitation.id}/events`,
        {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ id: eventId, timezone: newTimezone }),
        }
      );
      const data = await res.json();
      if (!res.ok || !data.event) {
        setEvMessage({
          type: "err",
          text: data.error || "Failed to update event timezone.",
        });
        return;
      }
      setEvents((prev) =>
        prev.map((item) => (item.id === eventId ? data.event : item))
      );
      setEvMessage({ type: "ok", text: "Event timezone updated." });
    } catch {
      setEvMessage({ type: "err", text: "Network error updating timezone." });
    }
  };

  const handleDeleteEvent = async (eventId: string) => {
    setEvMessage(null);
    try {
      const res = await fetch(
        `/api/shadi-admin/invitations/${invitation.id}/events?eventId=${encodeURIComponent(eventId)}`,
        { method: "DELETE" }
      );
      if (!res.ok) {
        const data = await res.json().catch(() => null);
        setEvMessage({
          type: "err",
          text: data?.error || "Failed to delete event.",
        });
        return;
      }
      setEvents((prev) => prev.filter((item) => item.id !== eventId));
      setEvMessage({ type: "ok", text: "Event removed." });
    } catch {
      setEvMessage({ type: "err", text: "Network error deleting event." });
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Link
          href="/shadi-admin/invitations"
          className="inline-flex items-center gap-1.5 text-xs sm:text-sm font-semibold text-gray-700 hover:text-[#0b131e]"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          <span>Back to Invitations</span>
        </Link>

        <div className="flex flex-wrap items-center gap-2.5">
          <Link
            href={`/shadi-admin/invitations/${invitation.id}/preview`}
            className="inline-flex items-center gap-1.5 rounded-full border-2 border-black bg-[#ffb703] px-3.5 py-1.5 text-xs font-semibold text-[#0b131e] transition-colors hover:bg-amber-400"
          >
            <Eye className="h-3.5 w-3.5" aria-hidden="true" />
            <span>
              {invitation.publicationStatus === "draft"
                ? "Preview Draft"
                : "Preview Invitation"}
            </span>
          </Link>
          <PublicationStatusBadge
            status={invitation.publicationStatus}
            isExpired={
              Boolean(invitation.expiresAt) &&
              Date.parse(invitation.expiresAt as string) <= nowTs
            }
          />
        </div>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        {/* Settings Form */}
        <div className="lg:col-span-2 space-y-6">
          <form
            onSubmit={handleSaveInvitation}
            className="rounded-2xl border-2 border-black bg-white p-5 sm:p-6 shadow-2xs space-y-5"
          >
            <div className="border-b border-gray-100 pb-4">
              <p className="font-mono text-xs text-amber-800 font-semibold">
                /manahil/digital-wedding-invitations/{invitation.slug}
              </p>
              <h1 className="font-heading text-xl sm:text-2xl font-bold text-[#0b131e]">
                {invitation.coupleNames}
              </h1>
              <p className="mt-1 text-xs text-gray-600">
                {INVITATION_TYPE_LABELS[invitation.invitationType]} ·{" "}
                <span className="capitalize">{invitation.packageTier}</span> ·{" "}
                {invitation.themeKey}
              </p>
            </div>

            {invMessage && (
              <div
                className={`rounded-xl border px-4 py-2.5 text-xs font-medium ${
                  invMessage.type === "ok"
                    ? "border-emerald-300 bg-emerald-50 text-emerald-900"
                    : "border-red-200 bg-red-50 text-red-800"
                }`}
              >
                {invMessage.text}
              </div>
            )}

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label className="mb-1 block text-xs font-semibold text-gray-700">
                  Couple / Event Names
                </label>
                <Input
                  required
                  value={coupleNames}
                  onChange={(e) => setCoupleNames(e.target.value)}
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold text-gray-700">
                  Invitation Type
                </label>
                <select
                  value={invitationType}
                  onChange={(e) =>
                    setInvitationType(e.target.value as ShadiInvitationType)
                  }
                  className="h-12 w-full rounded-2xl border-2 border-gray-200 bg-[#fdfbf7]/60 px-3 text-sm"
                >
                  {Object.entries(INVITATION_TYPE_LABELS).map(([k, label]) => (
                    <option key={k} value={k}>
                      {label}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold text-gray-700">
                  Heading
                </label>
                <Input
                  required
                  value={heading}
                  onChange={(e) => setHeading(e.target.value)}
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold text-gray-700">
                  Language
                </label>
                <select
                  value={language}
                  onChange={(e) =>
                    setLanguage(e.target.value as ShadiInvitationLanguage)
                  }
                  className="h-12 w-full rounded-2xl border-2 border-gray-200 bg-[#fdfbf7]/60 px-3 text-sm"
                >
                  <option value="en">English</option>
                  <option value="ur">Urdu</option>
                  <option value="bilingual">Bilingual (English + Urdu)</option>
                </select>
              </div>

              <div className="sm:col-span-2">
                <label className="mb-1 block text-xs font-semibold text-gray-700">
                  Subtitle (optional)
                </label>
                <Textarea
                  value={subtitle}
                  onChange={(e) => setSubtitle(e.target.value)}
                  className="min-h-[72px]"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold text-gray-700">
                  Parents&apos; Names (optional)
                </label>
                <Input
                  value={parentsNames}
                  onChange={(e) => setParentsNames(e.target.value)}
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold text-gray-700">
                  Cultural / Religious Wording (optional)
                </label>
                <Input
                  value={culturalWording}
                  onChange={(e) => setCulturalWording(e.target.value)}
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold text-gray-700">
                  Theme
                </label>
                <select
                  value={effectiveThemeKey}
                  onChange={(e) => setThemeKey(e.target.value)}
                  disabled={
                    invitation.packageTier === "essential" ||
                    allowedThemeKeys.length <= 1
                  }
                  className="h-12 w-full rounded-2xl border-2 border-gray-200 bg-[#fdfbf7]/60 px-3 text-sm disabled:opacity-60"
                >
                  {allowedThemeKeys.map((key) => {
                    const found = SHADI_THEME_LIST.find((t) => t.key === key);
                    return (
                      <option key={key} value={key}>
                        {key === "custom" ? "Custom Theme" : found?.name || key}
                      </option>
                    );
                  })}
                </select>
                <p className="mt-1 text-[11px] text-gray-500">
                  Filtered by the <span className="capitalize">{invitation.packageTier}</span>{" "}
                  package&apos;s allowed themes.
                </p>
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold text-gray-700">
                  Host RSVP WhatsApp Number
                </label>
                <Input
                  value={rsvpWhatsappNumber}
                  onChange={(e) => setRsvpWhatsappNumber(e.target.value)}
                  placeholder="+92 300 1234567"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold text-gray-700">
                  Publication Status
                </label>
                <select
                  value={publicationStatus}
                  onChange={(e) =>
                    setPublicationStatus(e.target.value as ShadiPublicationStatus)
                  }
                  className="h-12 w-full rounded-2xl border-2 border-gray-200 bg-[#fdfbf7]/60 px-3 text-sm"
                >
                  {(
                    Object.keys(
                      PUBLICATION_STATUS_LABELS
                    ) as ShadiPublicationStatus[]
                  ).map((st) => (
                    <option key={st} value={st}>
                      {PUBLICATION_STATUS_LABELS[st]}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold text-gray-700">
                  Expiry Date (optional)
                </label>
                <Input
                  type="date"
                  value={expiresAt}
                  onChange={(e) => setExpiresAt(e.target.value)}
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold text-gray-700">
                  Approved Event Allowance (optional override)
                </label>
                <Input
                  type="number"
                  min="1"
                  max="50"
                  step="1"
                  value={allowedEventsOverride}
                  onChange={(e) => setAllowedEventsOverride(e.target.value)}
                  placeholder={`Default: ${matchingPackage?.maxEvents ?? 1} (or linked quote)`}
                />
              </div>

              <div className="sm:col-span-2">
                <label className="mb-1 block text-xs font-semibold text-gray-700">
                  Default Invitation Timezone (IANA)
                </label>
                <select
                  value={timezone}
                  onChange={(e) => setTimezone(e.target.value)}
                  className="h-12 w-full rounded-2xl border-2 border-gray-200 bg-[#fdfbf7]/60 px-3 text-sm"
                >
                  {!COMMON_TIMEZONES.some((tz) => tz.value === timezone) && (
                    <option value={timezone}>{timezone}</option>
                  )}
                  {COMMON_TIMEZONES.map((tz) => (
                    <option key={tz.value} value={tz.value}>
                      {tz.label}
                    </option>
                  ))}
                </select>
              </div>

              {isSignatureCustom && (
                <div className="sm:col-span-2 space-y-4 rounded-xl border border-amber-200 bg-amber-50/40 p-4">
                  <div>
                    <p className="text-[11px] font-semibold uppercase tracking-wider text-amber-900">
                      Signature Theme Customization
                    </p>
                    <p className="text-xs text-gray-600">
                      Override colors and heading typography for this Signature
                      invitation. Leave blank to inherit the selected base theme.
                    </p>
                  </div>
                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                    <div>
                      <label className="mb-1 block text-xs font-semibold text-gray-700">
                        Primary Color
                      </label>
                      <Input
                        value={
                          typeof themeConfig.primaryColor === "string"
                            ? themeConfig.primaryColor
                            : ""
                        }
                        onChange={(e) =>
                          setThemeConfig((prev) => ({
                            ...prev,
                            primaryColor: e.target.value,
                          }))
                        }
                        placeholder="#d8b46c"
                      />
                    </div>
                    <div>
                      <label className="mb-1 block text-xs font-semibold text-gray-700">
                        Accent Color
                      </label>
                      <Input
                        value={
                          typeof themeConfig.accentColor === "string"
                            ? themeConfig.accentColor
                            : ""
                        }
                        onChange={(e) =>
                          setThemeConfig((prev) => ({
                            ...prev,
                            accentColor: e.target.value,
                          }))
                        }
                        placeholder="#e8cf96"
                      />
                    </div>
                    <div>
                      <label className="mb-1 block text-xs font-semibold text-gray-700">
                        Background Color
                      </label>
                      <Input
                        value={
                          typeof themeConfig.backgroundColor === "string"
                            ? themeConfig.backgroundColor
                            : ""
                        }
                        onChange={(e) =>
                          setThemeConfig((prev) => ({
                            ...prev,
                            backgroundColor: e.target.value,
                          }))
                        }
                        placeholder="#0f241c"
                      />
                    </div>
                    <div>
                      <label className="mb-1 block text-xs font-semibold text-gray-700">
                        Card Surface Color
                      </label>
                      <Input
                        value={
                          typeof themeConfig.surfaceColor === "string"
                            ? themeConfig.surfaceColor
                            : ""
                        }
                        onChange={(e) =>
                          setThemeConfig((prev) => ({
                            ...prev,
                            surfaceColor: e.target.value,
                          }))
                        }
                        placeholder="#153126"
                      />
                    </div>
                    <div>
                      <label className="mb-1 block text-xs font-semibold text-gray-700">
                        Text Color
                      </label>
                      <Input
                        value={
                          typeof themeConfig.textColor === "string"
                            ? themeConfig.textColor
                            : ""
                        }
                        onChange={(e) =>
                          setThemeConfig((prev) => ({
                            ...prev,
                            textColor: e.target.value,
                          }))
                        }
                        placeholder="#f7f4ec"
                      />
                    </div>
                    <div>
                      <label className="mb-1 block text-xs font-semibold text-gray-700">
                        Heading Typography
                      </label>
                      <select
                        value={
                          themeConfig.headingFont === "sans" ? "sans" : "serif"
                        }
                        onChange={(e) =>
                          setThemeConfig((prev) => ({
                            ...prev,
                            headingFont: e.target.value,
                          }))
                        }
                        className="h-12 w-full rounded-2xl border-2 border-gray-200 bg-white px-3 text-sm"
                      >
                        <option value="serif">Serif (Classic Editorial)</option>
                        <option value="sans">Sans-Serif (Modern Clean)</option>
                      </select>
                    </div>
                    <div className="sm:col-span-2">
                      <label className="mb-1 block text-xs font-semibold text-gray-700">
                        Reference Image URL (optional, HTTPS only)
                      </label>
                      <Input
                        type="url"
                        value={referenceImageUrl}
                        onChange={(e) => setReferenceImageUrl(e.target.value)}
                        placeholder="https://..."
                      />
                      <p className="mt-1 text-[11px] text-gray-500">
                        Direct file upload is not yet enabled (no dedicated
                        Supabase Storage bucket configured).
                      </p>
                    </div>
                  </div>
                </div>
              )}

              <div className="sm:col-span-2 space-y-2 rounded-xl border border-gray-200 bg-[#fdfbf7] p-4">
                <p className="text-[11px] font-semibold uppercase tracking-wider text-gray-500">
                  Visible Sections
                </p>
                <div className="grid grid-cols-2 gap-2 sm:grid-cols-4 text-xs text-gray-700">
                  {(Object.keys(visibleSections) as (keyof ShadiVisibleSections)[]).map(
                    (sec) => (
                      <label key={sec} className="flex items-center gap-1.5 capitalize">
                        <input
                          type="checkbox"
                          checked={visibleSections[sec]}
                          onChange={(e) =>
                            setVisibleSections((prev) => ({
                              ...prev,
                              [sec]: e.target.checked,
                            }))
                          }
                        />
                        <span>{sec}</span>
                      </label>
                    )
                  )}
                </div>
              </div>

              <label className="sm:col-span-2 flex items-center gap-2.5 text-xs sm:text-sm text-gray-800">
                <input
                  type="checkbox"
                  checked={showGuestCount}
                  onChange={(e) => setShowGuestCount(e.target.checked)}
                  className="h-4 w-4 rounded border-gray-300"
                />
                <span>
                  Show optional self-reported guest count (recommended only for
                  Pakistan/India; hidden by default internationally)
                </span>
              </label>

              <label className="sm:col-span-2 flex items-center gap-2.5 text-xs sm:text-sm text-gray-800">
                <input
                  type="checkbox"
                  checked={isIndexable}
                  onChange={(e) => setIsIndexable(e.target.checked)}
                  className="h-4 w-4 rounded border-gray-300"
                />
                <span>
                  Allow search indexing when published (off by default for guest
                  privacy)
                </span>
              </label>
            </div>

            <div className="flex justify-end">
              <Button type="submit" variant="dark" disabled={isSavingInv}>
                {isSavingInv ? "Saving..." : "Save Settings"}
              </Button>
            </div>
          </form>

          {/* Events (Timezone-aware data foundation) */}
          <section className="rounded-2xl border-2 border-black bg-white p-5 sm:p-6 shadow-2xs space-y-5">
            <div>
              <h2 className="font-heading text-lg font-bold text-[#0b131e]">
                Events ({events.length})
              </h2>
              <p className="text-xs text-gray-600">
                Venue-local date, time, and explicit IANA timezone are stored
                without converting to server time.
              </p>
            </div>

            {evMessage && (
              <div
                className={`rounded-xl border px-4 py-2.5 text-xs font-medium ${
                  evMessage.type === "ok"
                    ? "border-emerald-300 bg-emerald-50 text-emerald-900"
                    : "border-red-200 bg-red-50 text-red-800"
                }`}
              >
                {evMessage.text}
              </div>
            )}

            {events.length === 0 ? (
              <p className="rounded-xl border border-dashed border-gray-200 bg-[#faf8f5] p-4 text-xs text-gray-600">
                No events recorded for this invitation yet.
              </p>
            ) : (
              <div className="space-y-3">
                {events.map((ev) => (
                  <div
                    key={ev.id}
                    className="rounded-xl border border-gray-200 bg-[#fdfbf7] p-4 space-y-2"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <p className="font-semibold text-sm text-[#0b131e]">
                          {ev.title}
                        </p>
                        <p className="text-xs text-gray-600">
                          {ev.eventDate}
                          {ev.startTime ? ` · ${ev.startTime.slice(0, 5)}` : ""}
                          {ev.endTime ? `–${ev.endTime.slice(0, 5)}` : ""} ·{" "}
                          {ev.venueName}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => handleDeleteEvent(ev.id)}
                        className="rounded-lg p-1.5 text-red-600 hover:bg-red-50"
                        aria-label={`Delete ${ev.title}`}
                      >
                        <Trash2 className="h-4 w-4" aria-hidden="true" />
                      </button>
                    </div>
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-[11px] font-semibold uppercase tracking-wider text-gray-500">
                        Event Timezone:
                      </span>
                      <select
                        value={ev.timezone}
                        onChange={(e) =>
                          handleUpdateEventTimezone(ev.id, e.target.value)
                        }
                        aria-label={`Timezone for ${ev.title}`}
                        className="rounded-lg border border-gray-300 bg-white px-2 py-1 text-xs font-mono"
                      >
                        {!COMMON_TIMEZONES.some(
                          (tz) => tz.value === ev.timezone
                        ) && <option value={ev.timezone}>{ev.timezone}</option>}
                        {COMMON_TIMEZONES.map((tz) => (
                          <option key={tz.value} value={tz.value}>
                            {tz.label}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>
                ))}
              </div>
            )}

            <form
              onSubmit={handleAddEvent}
              className="border-t border-gray-100 pt-5 space-y-4"
            >
              <h3 className="text-xs font-semibold uppercase tracking-wider text-gray-500">
                Add Event
              </h3>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <Input
                  required
                  value={evTitle}
                  onChange={(e) => setEvTitle(e.target.value)}
                  placeholder="Event title (e.g. Nikah, Barat, Walima)"
                />
                <Input
                  required
                  type="date"
                  value={evDate}
                  onChange={(e) => setEvDate(e.target.value)}
                />
                <Input
                  type="time"
                  value={evStartTime}
                  onChange={(e) => setEvStartTime(e.target.value)}
                  aria-label="Start time"
                />
                <Input
                  type="time"
                  value={evEndTime}
                  onChange={(e) => setEvEndTime(e.target.value)}
                  aria-label="End time"
                />
                <select
                  value={evTimezone}
                  onChange={(e) => setEvTimezone(e.target.value)}
                  aria-label="New event timezone"
                  className="h-12 w-full rounded-2xl border-2 border-gray-200 bg-[#fdfbf7]/60 px-3 text-sm sm:col-span-2"
                >
                  {COMMON_TIMEZONES.map((tz) => (
                    <option key={tz.value} value={tz.value}>
                      {tz.label}
                    </option>
                  ))}
                </select>
                <Input
                  required
                  value={evVenueName}
                  onChange={(e) => setEvVenueName(e.target.value)}
                  placeholder="Venue name"
                />
                <Input
                  value={evVenueAddress}
                  onChange={(e) => setEvVenueAddress(e.target.value)}
                  placeholder="Venue address (optional)"
                />
                <Input
                  value={evMapsUrl}
                  onChange={(e) => setEvMapsUrl(e.target.value)}
                  placeholder="Google Maps URL (optional)"
                  className="sm:col-span-2"
                />
              </div>

              <div className="flex justify-end">
                <Button
                  type="submit"
                  variant="secondary"
                  disabled={isAddingEvent}
                  className="gap-1.5 border border-black"
                >
                  <Plus className="h-4 w-4" aria-hidden="true" />
                  <span>{isAddingEvent ? "Adding..." : "Add Event"}</span>
                </Button>
              </div>
            </form>
          </section>
        </div>

        {/* Right Sidebar: QR Preview & Linked Inquiries */}
        <aside className="space-y-6">
          <div className="rounded-2xl border-2 border-black bg-white p-5 shadow-2xs space-y-3">
            <div className="flex items-center justify-between gap-2">
              <h2 className="font-heading text-base font-bold text-[#0b131e]">
                QR Code &amp; Link
              </h2>
              <div className="flex items-center gap-3">
                <Link
                  href={`/shadi-admin/invitations/${invitation.id}/preview`}
                  className="text-xs font-semibold text-[#0b131e] hover:underline"
                >
                  Preview
                </Link>
                {invitation.publicationStatus === "published" && (
                  <Link
                    href={`/manahil/digital-wedding-invitations/${invitation.slug}`}
                    target="_blank"
                    className="inline-flex items-center gap-1 text-xs font-semibold text-amber-800 hover:underline"
                  >
                    <span>Live</span>
                    <ExternalLink className="h-3 w-3" aria-hidden="true" />
                  </Link>
                )}
              </div>
            </div>
            <QrCodeCard
              url={`https://www.cinorium.com/manahil/digital-wedding-invitations/${invitation.slug}`}
              slug={invitation.slug}
              compact
            />
          </div>

          <div className="rounded-2xl border-2 border-black bg-white p-5 shadow-2xs space-y-3">
            <h2 className="font-heading text-base font-bold text-[#0b131e]">
              Linked Inquiries ({linkedInquiries.length})
            </h2>
            {linkedInquiries.length === 0 ? (
              <p className="text-xs text-gray-600">
                No inquiries linked to this invitation yet. Link one from the
                Inquiry Detail view.
              </p>
            ) : (
              <ul className="space-y-2.5">
                {linkedInquiries.map((inq) => (
                  <li
                    key={inq.id}
                    className="rounded-xl border border-gray-200 bg-[#fdfbf7] p-3 text-xs space-y-1.5"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <Link
                        href={`/shadi-admin/inquiries/${inq.id}`}
                        className="font-mono font-semibold text-[#0b131e] hover:underline"
                      >
                        {inq.inquiryCode}
                      </Link>
                      <InquiryStatusBadge status={inq.inquiryStatus} />
                    </div>
                    <div className="font-medium text-gray-900">
                      {inq.customerName}
                    </div>
                    <div className="text-gray-600">{inq.whatsappNumber}</div>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </aside>
      </div>
    </div>
  );
}
