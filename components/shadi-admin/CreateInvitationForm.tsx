"use client";

import React, { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import {
  INVITATION_TYPE_LABELS,
  PUBLICATION_STATUS_LABELS,
  type ShadiInquiry,
  type ShadiInvitationLanguage,
  type ShadiInvitationType,
  type ShadiPackage,
  type ShadiPublicationStatus,
} from "@/lib/shadi/types";
import { DEFAULT_PACKAGE_ALLOWED_THEMES, SHADI_THEME_LIST } from "@/lib/shadi/themes";
import { COMMON_TIMEZONES, DEFAULT_TIMEZONE } from "@/lib/shadi/timezones";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Button } from "@/components/ui/button";

interface CreateInvitationFormProps {
  inquiries: ShadiInquiry[];
  packages: ShadiPackage[];
}

function slugify(value: string): string {
  return value
    .toLowerCase()
    .replace(/&/g, "and")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 100);
}

const FALLBACK_PACKAGE_OPTIONS: ShadiPackage[] = [
  { id: "ess", packageKey: "essential", name: "Essential", allowedThemes: ["signature-green"], maxEvents: 1, features: [], description: null, isActive: true, sortOrder: 1 },
  { id: "cls", packageKey: "classic", name: "Classic", allowedThemes: ["royal-gold", "minimal", "floral"], maxEvents: 3, features: [], description: null, isActive: true, sortOrder: 2 },
  { id: "sig", packageKey: "signature", name: "Signature", allowedThemes: ["signature-green", "royal-gold", "minimal", "floral", "custom"], maxEvents: 5, features: [], description: null, isActive: true, sortOrder: 3 },
];

export default function CreateInvitationForm({
  inquiries,
  packages,
}: CreateInvitationFormProps) {
  const router = useRouter();

  const packageOptions = useMemo(
    () => (packages.length > 0 ? packages : FALLBACK_PACKAGE_OPTIONS),
    [packages]
  );

  const [linkInquiryId, setLinkInquiryId] = useState("");
  const [coupleNames, setCoupleNames] = useState("");
  const [slug, setSlug] = useState("");
  const [parentsNames, setParentsNames] = useState("");
  const [heading, setHeading] = useState("Wedding Celebration");
  const [subtitle, setSubtitle] = useState("");
  const [culturalWording, setCulturalWording] = useState("");
  const [invitationType, setInvitationType] =
    useState<ShadiInvitationType>("wedding");
  const [packageTier, setPackageTier] = useState(
    packageOptions[0]?.packageKey || "essential"
  );
  const [themeKey, setThemeKey] = useState("signature-green");
  const [language, setLanguage] = useState<ShadiInvitationLanguage>("en");
  const [timezone, setTimezone] = useState(DEFAULT_TIMEZONE);
  const [rsvpWhatsappNumber, setRsvpWhatsappNumber] = useState("");
  const [showGuestCount, setShowGuestCount] = useState(false);
  const [expiresAt, setExpiresAt] = useState("");
  const [publicationStatus, setPublicationStatus] =
    useState<ShadiPublicationStatus>("draft");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const selectedPackage = useMemo(
    () => packageOptions.find((p) => p.packageKey === packageTier),
    [packageOptions, packageTier]
  );

  const allowedThemeKeys = useMemo(() => {
    if (selectedPackage && selectedPackage.allowedThemes.length > 0) {
      return selectedPackage.allowedThemes;
    }
    return DEFAULT_PACKAGE_ALLOWED_THEMES[packageTier] || ["signature-green"];
  }, [selectedPackage, packageTier]);

  const effectiveTheme = allowedThemeKeys.includes(themeKey)
    ? themeKey
    : allowedThemeKeys[0] || "signature-green";

  const handleInquirySelect = (inqId: string) => {
    setLinkInquiryId(inqId);
    const inq = inquiries.find((i) => i.id === inqId);
    if (!inq) return;
    setInvitationType(inq.invitationType);
    setPackageTier(inq.packageTier);
    setThemeKey(inq.themeKey);
    setLanguage(inq.preferredLanguage || "en");
    if (!rsvpWhatsappNumber) {
      setRsvpWhatsappNumber(inq.whatsappNumber);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setIsSubmitting(true);

    try {
      const res = await fetch("/api/shadi-admin/invitations", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          slug: slug.trim() || slugify(coupleNames),
          coupleNames,
          parentsNames: parentsNames || null,
          heading,
          subtitle: subtitle || null,
          culturalWording: culturalWording || null,
          invitationType,
          packageTier,
          themeKey: effectiveTheme,
          language,
          timezone,
          rsvpWhatsappNumber: rsvpWhatsappNumber || null,
          showGuestCount,
          expiresAt: expiresAt ? `${expiresAt}T23:59:59.000Z` : null,
          publicationStatus,
          linkInquiryId: linkInquiryId || null,
        }),
      });
      const data = await res.json();
      if (!res.ok || !data.invitation) {
        setError(data.error || "Unable to create invitation.");
        return;
      }
      router.push(`/shadi-admin/invitations/${data.invitation.id}`);
      router.refresh();
    } catch {
      setError("Network error while creating invitation.");
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <form
      onSubmit={handleSubmit}
      className="rounded-2xl border-2 border-black bg-white p-5 sm:p-7 shadow-2xs space-y-6"
    >
      {error && (
        <div
          role="alert"
          className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-xs text-red-800"
        >
          {error}
        </div>
      )}

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div className="sm:col-span-2">
          <label className="mb-1 block text-xs font-semibold text-gray-700">
            Link Existing Inquiry / Customer (optional)
          </label>
          <select
            value={linkInquiryId}
            onChange={(e) => handleInquirySelect(e.target.value)}
            className="h-12 w-full rounded-2xl border-2 border-gray-200 bg-[#fdfbf7]/60 px-3 text-sm"
          >
            <option value="">None (create standalone)</option>
            {inquiries.map((inq) => (
              <option key={inq.id} value={inq.id}>
                {inq.inquiryCode} — {inq.customerName} ({inq.packageTier})
              </option>
            ))}
          </select>
        </div>

        <div>
          <label className="mb-1 block text-xs font-semibold text-gray-700">
            Couple / Event Names *
          </label>
          <Input
            required
            value={coupleNames}
            onChange={(e) => {
              setCoupleNames(e.target.value);
              if (!slug) setSlug(slugify(e.target.value));
            }}
            placeholder="e.g. Ayesha & Bilal"
          />
        </div>

        <div>
          <label className="mb-1 block text-xs font-semibold text-gray-700">
            URL Slug *
          </label>
          <Input
            required
            value={slug}
            onChange={(e) => setSlug(slugify(e.target.value))}
            placeholder="ayesha-and-bilal"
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
            Package
          </label>
          <select
            value={packageTier}
            onChange={(e) => setPackageTier(e.target.value)}
            className="h-12 w-full rounded-2xl border-2 border-gray-200 bg-[#fdfbf7]/60 px-3 text-sm"
          >
            {packageOptions.map((pkg) => (
              <option key={pkg.id} value={pkg.packageKey}>
                {pkg.name} (Up to {pkg.maxEvents})
              </option>
            ))}
          </select>
        </div>

        <div>
          <label className="mb-1 block text-xs font-semibold text-gray-700">
            Theme
          </label>
          <select
            value={effectiveTheme}
            onChange={(e) => setThemeKey(e.target.value)}
            className="h-12 w-full rounded-2xl border-2 border-gray-200 bg-[#fdfbf7]/60 px-3 text-sm"
          >
            {allowedThemeKeys.map((k) => {
              const def = SHADI_THEME_LIST.find((t) => t.key === k);
              return (
                <option key={k} value={k}>
                  {k === "custom" ? "Custom Theme" : def?.name || k}
                </option>
              );
            })}
          </select>
        </div>

        <div>
          <label className="mb-1 block text-xs font-semibold text-gray-700">
            Invitation Language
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

        <div>
          <label className="mb-1 block text-xs font-semibold text-gray-700">
            Heading *
          </label>
          <Input
            required
            value={heading}
            onChange={(e) => setHeading(e.target.value)}
            placeholder="Wedding Celebration"
          />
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

        <div className="sm:col-span-2">
          <label className="mb-1 block text-xs font-semibold text-gray-700">
            Subtitle (optional)
          </label>
          <Textarea
            value={subtitle}
            onChange={(e) => setSubtitle(e.target.value)}
            placeholder="Together with their families, request the pleasure of your company."
            className="min-h-[80px]"
          />
        </div>

        <div>
          <label className="mb-1 block text-xs font-semibold text-gray-700">
            Parents&apos; Names (optional)
          </label>
          <Input
            value={parentsNames}
            onChange={(e) => setParentsNames(e.target.value)}
            placeholder="Optional"
          />
        </div>

        <div>
          <label className="mb-1 block text-xs font-semibold text-gray-700">
            Cultural / Religious Wording (optional)
          </label>
          <Input
            value={culturalWording}
            onChange={(e) => setCulturalWording(e.target.value)}
            placeholder="Optional customer-supplied wording"
          />
        </div>

        <div>
          <label className="mb-1 block text-xs font-semibold text-gray-700">
            Default Timezone (IANA)
          </label>
          <select
            value={timezone}
            onChange={(e) => setTimezone(e.target.value)}
            className="h-12 w-full rounded-2xl border-2 border-gray-200 bg-[#fdfbf7]/60 px-3 text-sm"
          >
            {COMMON_TIMEZONES.map((tz) => (
              <option key={tz.value} value={tz.value}>
                {tz.label}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label className="mb-1 block text-xs font-semibold text-gray-700">
            Expiry Date (defaults to +90 days)
          </label>
          <Input
            type="date"
            value={expiresAt}
            onChange={(e) => setExpiresAt(e.target.value)}
          />
        </div>

        <div>
          <label className="mb-1 block text-xs font-semibold text-gray-700">
            Initial Status
          </label>
          <select
            value={publicationStatus}
            onChange={(e) =>
              setPublicationStatus(e.target.value as ShadiPublicationStatus)
            }
            className="h-12 w-full rounded-2xl border-2 border-gray-200 bg-[#fdfbf7]/60 px-3 text-sm"
          >
            {(Object.keys(PUBLICATION_STATUS_LABELS) as ShadiPublicationStatus[]).map(
              (st) => (
                <option key={st} value={st}>
                  {PUBLICATION_STATUS_LABELS[st]}
                </option>
              )
            )}
          </select>
        </div>

        <label className="flex items-center gap-2 text-xs text-gray-700 pt-5">
          <input
            type="checkbox"
            checked={showGuestCount}
            onChange={(e) => setShowGuestCount(e.target.checked)}
          />
          <span>Enable optional self-reported guest count</span>
        </label>
      </div>

      <div className="flex justify-end gap-2">
        <Button type="submit" variant="dark" size="lg" disabled={isSubmitting}>
          {isSubmitting ? "Creating..." : "Create Invitation"}
        </Button>
      </div>
    </form>
  );
}
