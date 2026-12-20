"use client";

import React, { useMemo, useState } from "react";
import { CheckCircle2, ChevronDown, ExternalLink } from "lucide-react";
import {
  INVITATION_TYPE_LABELS,
  type ShadiInvitationLanguage,
  type ShadiInvitationType,
  type ShadiMarket,
  type ShadiMarketPrice,
  type ShadiPackage,
} from "@/lib/shadi/types";
import { DEFAULT_PACKAGE_ALLOWED_THEMES, SHADI_THEME_LIST } from "@/lib/shadi/themes";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Button } from "@/components/ui/button";

interface ShadiOrderFormProps {
  packages: ShadiPackage[];
  markets: ShadiMarket[];
  prices: ShadiMarketPrice[];
  suggestedMarketCode?: string;
  initialPackageKey?: string;
}

const COUNTRY_CODES = [
  { code: "+92", label: "PK (+92)" },
  { code: "+1", label: "US/CA (+1)" },
  { code: "+44", label: "UK (+44)" },
  { code: "+971", label: "UAE (+971)" },
  { code: "+966", label: "KSA (+966)" },
  { code: "+65", label: "SG (+65)" },
  { code: "+61", label: "AU (+61)" },
  { code: "+91", label: "IN (+91)" },
  { code: "+60", label: "MY (+60)" },
  { code: "+49", label: "DE (+49)" },
];

/**
 * Normalizes a customer's phone number into international E.164-like format (+<digits>).
 * - Strips spaces, dashes, dots, parentheses.
 * - Accepts local Pakistani input such as "03172149342" -> "+923172149342".
 * - Avoids duplicating the calling code when already typed with "+", "00", or digits.
 */
function normalizeInternationalPhone(dialCode: string, rawInput: string): string {
  const trimmed = rawInput.trim();
  if (!trimmed) return "";

  const dialDigits = dialCode.replace(/\D/g, "");
  const cleanedDigits = trimmed.replace(/\D/g, "");
  if (!cleanedDigits) return "";

  // Explicit international prefix (+ or 00)
  if (trimmed.startsWith("+")) {
    return `+${cleanedDigits}`;
  }
  if (cleanedDigits.startsWith("00") && cleanedDigits.length > 4) {
    return `+${cleanedDigits.slice(2)}`;
  }

  // Already includes the selected country code (avoid duplication)
  if (
    dialDigits &&
    cleanedDigits.startsWith(dialDigits) &&
    cleanedDigits.length >= dialDigits.length + 7
  ) {
    return `+${cleanedDigits}`;
  }

  // Local trunk prefix (e.g. 03172149342 -> 3172149342)
  const localDigits = cleanedDigits.replace(/^0+/, "");
  return `+${dialDigits}${localDigits}`;
}

export default function ShadiOrderForm({
  packages,
  markets,
  prices,
  suggestedMarketCode,
  initialPackageKey,
}: ShadiOrderFormProps) {
  const defaultMarket =
    markets.find((m) => m.marketCode === suggestedMarketCode) ||
    markets.find((m) => m.isEnabled) ||
    markets[0];

  const initialPackage =
    (initialPackageKey
      ? packages.find((p) => p.packageKey === initialPackageKey)
      : undefined) || packages[0];

  const [marketCode, setMarketCode] = useState(
    defaultMarket?.marketCode || "PK"
  );
  const [packageKey, setPackageKey] = useState(
    initialPackage?.packageKey || "essential"
  );
  const [themeKey, setThemeKey] = useState(() => {
    const allowed =
      initialPackage && initialPackage.allowedThemes.length > 0
        ? initialPackage.allowedThemes
        : DEFAULT_PACKAGE_ALLOWED_THEMES[
            initialPackage?.packageKey || "essential"
          ] || ["signature-green"];
    return allowed[0] || "signature-green";
  });
  const [invitationType, setInvitationType] =
    useState<ShadiInvitationType>("wedding");
  const [preferredLanguage, setPreferredLanguage] =
    useState<ShadiInvitationLanguage>("en");
  const [customerName, setCustomerName] = useState("");
  const [countryCode, setCountryCode] = useState("+92");
  const [whatsappNumber, setWhatsappNumber] = useState("");
  const [customerEmail, setCustomerEmail] = useState("");
  const [eventDate, setEventDate] = useState("");
  const [totalEvents, setTotalEvents] = useState<number>(
    initialPackage?.maxEvents || 1
  );
  const [discountCodeInput, setDiscountCodeInput] = useState("");
  const [appliedDiscount, setAppliedDiscount] = useState<{
    code: string;
    discountType: string;
    discountValue: number;
    currency: string;
    originalAmount: number;
    discountAmount: number;
    finalAmount: number;
  } | null>(null);
  const [discountError, setDiscountError] = useState<string | null>(null);
  const [isCheckingCode, setIsCheckingCode] = useState(false);
  const [transactionalConsent, setTransactionalConsent] = useState(true);
  const [marketingConsent, setMarketingConsent] = useState(false);
  const [message, setMessage] = useState("");
  const [referralSource, setReferralSource] = useState("");
  const [websiteHp, setWebsiteHp] = useState("");
  const [showAdditional, setShowAdditional] = useState(false);

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<{
    inquiryCode: string;
    whatsappUrl: string;
    currency: string;
    baseAmount: number;
    includedEvents: number;
    requestedEvents: number;
    extraEventCount: number;
    extraEventUnitPrice: number | null;
    extraEventTotal: number;
    originalAmount: number;
    discountCode: string | null;
    discountAmount: number;
    quotedAmount: number;
  } | null>(null);

  const selectedMarket = useMemo(
    () => markets.find((m) => m.marketCode === marketCode) || defaultMarket,
    [markets, marketCode, defaultMarket]
  );

  const selectedPackage = useMemo(
    () => packages.find((p) => p.packageKey === packageKey) || packages[0],
    [packages, packageKey]
  );

  const allowedThemeKeys = useMemo(() => {
    if (!selectedPackage) return ["signature-green"];
    if (selectedPackage.allowedThemes.length > 0) {
      return selectedPackage.allowedThemes;
    }
    return DEFAULT_PACKAGE_ALLOWED_THEMES[selectedPackage.packageKey] || [
      "signature-green",
    ];
  }, [selectedPackage]);

  const effectiveThemeKey = allowedThemeKeys.includes(themeKey)
    ? themeKey
    : allowedThemeKeys[0] || "signature-green";

  const basePrice = useMemo(() => {
    if (!selectedMarket || !selectedPackage) return null;
    const match = prices.find(
      (p) =>
        p.marketId === selectedMarket.id &&
        p.packageId === selectedPackage.id &&
        p.isActive
    );
    return match?.priceAmount ?? null;
  }, [prices, selectedMarket, selectedPackage]);

  const includedEvents = selectedPackage?.maxEvents || 1;
  const normalizedTotalEvents = Math.max(1, Math.min(20, totalEvents || 1));
  const extraEventCount = Math.max(0, normalizedTotalEvents - includedEvents);
  const extraEventUnitPrice = selectedMarket?.extraEventPrice ?? null;
  const extraEventTotal =
    extraEventCount > 0 && extraEventUnitPrice !== null
      ? extraEventCount * extraEventUnitPrice
      : 0;
  const originalQuote =
    basePrice !== null && (extraEventCount === 0 || extraEventUnitPrice !== null)
      ? basePrice + extraEventTotal
      : null;

  const activeDiscountAmount =
    appliedDiscount &&
    originalQuote !== null &&
    appliedDiscount.currency === selectedMarket?.currency
      ? Math.min(originalQuote, appliedDiscount.discountAmount)
      : 0;

  const finalQuote =
    originalQuote !== null
      ? Math.max(0, originalQuote - activeDiscountAmount)
      : null;

  const isMarketEnabled = selectedMarket ? selectedMarket.isEnabled : false;
  const isExtraEventUnpriced =
    extraEventCount > 0 && extraEventUnitPrice === null;
  const canSubmit =
    isMarketEnabled &&
    basePrice !== null &&
    !isExtraEventUnpriced &&
    transactionalConsent;

  const normalizedPhone = useMemo(
    () => normalizeInternationalPhone(countryCode, whatsappNumber),
    [countryCode, whatsappNumber]
  );

  const clearDiscountPreview = () => {
    setAppliedDiscount(null);
    setDiscountError(null);
  };

  const handleApplyDiscount = async () => {
    const code = discountCodeInput.trim().toUpperCase();
    setDiscountCodeInput(code);
    setDiscountError(null);
    setAppliedDiscount(null);

    if (!code) {
      setDiscountError("Please enter a discount code first.");
      return;
    }

    setIsCheckingCode(true);
    try {
      const res = await fetch("/api/shadi/discounts/validate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          code,
          marketCode,
          packageKey,
          totalEvents: normalizedTotalEvents,
          whatsappNumber: normalizedPhone || null,
        }),
      });
      const data = await res.json();
      if (!res.ok || !data.valid) {
        setDiscountError(data.error || "This discount code is not valid.");
        return;
      }
      setAppliedDiscount({
        code: data.code,
        discountType: data.discountType,
        discountValue: data.discountValue,
        currency: data.currency,
        originalAmount: data.originalAmount,
        discountAmount: data.discountAmount,
        finalAmount: data.finalAmount,
      });
    } catch {
      setDiscountError("Unable to validate discount code right now.");
    } finally {
      setIsCheckingCode(false);
    }
  };

  const handlePackageChange = (nextPkgKey: string) => {
    setPackageKey(nextPkgKey);
    clearDiscountPreview();
    const pkg = packages.find((p) => p.packageKey === nextPkgKey);
    if (pkg) {
      setTotalEvents(pkg.maxEvents || 1);
    }
    const allowed =
      pkg && pkg.allowedThemes.length > 0
        ? pkg.allowedThemes
        : DEFAULT_PACKAGE_ALLOWED_THEMES[nextPkgKey] || ["signature-green"];
    if (!allowed.includes(themeKey)) {
      setThemeKey(allowed[0]);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    const digitsOnly = normalizedPhone.replace(/\D/g, "");
    if (!normalizedPhone || digitsOnly.length < 8 || digitsOnly.length > 15) {
      setError("Please enter a valid WhatsApp phone number.");
      return;
    }

    setIsSubmitting(true);

    try {
      const res = await fetch("/api/shadi/inquiries", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          customerName,
          whatsappNumber: normalizedPhone,
          customerEmail: customerEmail || null,
          marketCode,
          invitationType,
          packageKey,
          themeKey: effectiveThemeKey,
          totalEvents: normalizedTotalEvents,
          eventDate: eventDate || null,
          preferredLanguage,
          discountCode: discountCodeInput.trim().toUpperCase() || null,
          message: message || null,
          referralSource: referralSource || null,
          transactionalConsent,
          marketingConsent,
          websiteHp,
        }),
      });

      const data = await res.json();
      if (!res.ok || !data.success) {
        setError(data.error || "Unable to submit your inquiry.");
        return;
      }

      setResult({
        inquiryCode: data.inquiryCode,
        whatsappUrl: data.whatsappUrl,
        currency: data.currency,
        baseAmount: data.baseAmount ?? 0,
        includedEvents: data.includedEvents ?? includedEvents,
        requestedEvents: data.requestedEvents ?? normalizedTotalEvents,
        extraEventCount: data.extraEventCount ?? 0,
        extraEventUnitPrice: data.extraEventUnitPrice ?? null,
        extraEventTotal: data.extraEventTotal ?? 0,
        originalAmount: data.originalAmount ?? data.quotedAmount ?? 0,
        discountCode: data.discountCode ?? null,
        discountAmount: data.discountAmount ?? 0,
        quotedAmount: data.quotedAmount ?? 0,
      });
    } catch {
      setError("Network error. Please try again.");
    } finally {
      setIsSubmitting(false);
    }
  };

  if (result) {
    return (
      <div className="rounded-3xl border-2 border-black bg-white p-7 sm:p-9 shadow-sm space-y-5 text-center">
        <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-emerald-100 text-emerald-700">
          <CheckCircle2 className="h-6 w-6" aria-hidden="true" />
        </div>
        <div className="space-y-2">
          <p className="font-mono text-xs font-bold uppercase tracking-wider text-amber-800">
            Inquiry Saved (Pending Confirmation) · {result.inquiryCode}
          </p>
          <h3 className="font-heading text-2xl font-bold text-[#0b131e]">
            Your Request Is Ready on WhatsApp
          </h3>
          <p className="mx-auto max-w-md text-sm text-gray-600">
            Your inquiry is saved with code{" "}
            <strong className="font-mono text-gray-900">
              {result.inquiryCode}
            </strong>
            . This does not confirm your order yet — click below to discuss and
            finalize details on WhatsApp.
          </p>
          <div className="mx-auto max-w-sm rounded-2xl border border-gray-200 bg-[#fdfbf7] p-4 text-left text-xs space-y-1.5">
            <div className="flex items-center justify-between gap-2 text-gray-700">
              <span>Base Package ({result.includedEvents} included)</span>
              <span className="font-medium">
                {result.currency} {result.baseAmount.toLocaleString("en-US")}
              </span>
            </div>
            {result.extraEventCount > 0 && result.extraEventUnitPrice !== null && (
              <div className="flex items-center justify-between gap-2 text-gray-700">
                <span>
                  Additional Events ({result.extraEventCount} ×{" "}
                  {result.currency}{" "}
                  {result.extraEventUnitPrice.toLocaleString("en-US")})
                </span>
                <span className="font-medium">
                  {result.currency}{" "}
                  {result.extraEventTotal.toLocaleString("en-US")}
                </span>
              </div>
            )}
            <div className="flex items-center justify-between gap-2 text-gray-700">
              <span>Original Quote</span>
              <span className="font-medium">
                {result.currency} {result.originalAmount.toLocaleString("en-US")}
              </span>
            </div>
            {result.discountCode && result.discountAmount > 0 && (
              <div className="flex items-center justify-between gap-2 text-emerald-800 font-medium">
                <span>Discount ({result.discountCode})</span>
                <span>
                  -{result.currency}{" "}
                  {result.discountAmount.toLocaleString("en-US")}
                </span>
              </div>
            )}
            <div className="flex items-center justify-between gap-2 border-t border-gray-200 pt-1.5 font-bold text-[#0b131e]">
              <span>Final Quote ({result.requestedEvents} events)</span>
              <span>
                {result.currency} {result.quotedAmount.toLocaleString("en-US")}
              </span>
            </div>
          </div>
        </div>

        <div className="flex flex-col sm:flex-row items-center justify-center gap-3">
          <a
            href={result.whatsappUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex w-full sm:w-auto items-center justify-center gap-2 rounded-2xl border-2 border-black bg-[#ffb703] px-6 py-3 text-sm font-semibold text-[#0b131e] hover:bg-amber-400 transition-colors"
          >
            <span>Open WhatsApp With Inquiry Code</span>
            <ExternalLink className="h-4 w-4" aria-hidden="true" />
          </a>

          <Button
            type="button"
            variant="outline"
            onClick={() => setResult(null)}
          >
            Submit Another Request
          </Button>
        </div>
      </div>
    );
  }

  return (
    <form
      onSubmit={handleSubmit}
      className="rounded-3xl border-2 border-black bg-white p-5 sm:p-8 shadow-sm space-y-6"
    >
      {/* Honeypot */}
      <input
        type="text"
        name="websiteHp"
        tabIndex={-1}
        autoComplete="off"
        value={websiteHp}
        onChange={(e) => setWebsiteHp(e.target.value)}
        className="hidden"
        aria-hidden="true"
      />

      {error && (
        <div
          role="alert"
          className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-xs sm:text-sm text-red-800"
        >
          {error}
        </div>
      )}

      {/* A. Your Details */}
      <fieldset className="space-y-4">
        <legend className="text-xs font-semibold uppercase tracking-[0.18em] text-[#59635c]">
          A. Your Details
        </legend>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div className="sm:col-span-2">
            <label
              htmlFor="shadi-name"
              className="mb-1 block text-xs font-semibold text-gray-800"
            >
              Full Name *
            </label>
            <Input
              id="shadi-name"
              required
              autoComplete="name"
              value={customerName}
              onChange={(e) => setCustomerName(e.target.value)}
              placeholder="Your full name"
            />
          </div>

          <div className="sm:col-span-2">
            <label
              htmlFor="shadi-whatsapp"
              className="mb-1 block text-xs font-semibold text-gray-800"
            >
              WhatsApp Number *
            </label>
            <div className="flex gap-2">
              <select
                id="shadi-country-code"
                aria-label="Country calling code"
                value={countryCode}
                onChange={(e) => setCountryCode(e.target.value)}
                className="h-12 w-[124px] shrink-0 rounded-2xl border-2 border-gray-200 bg-[#fdfbf7]/60 px-2.5 text-xs font-medium text-gray-900"
              >
                {COUNTRY_CODES.map((c) => (
                  <option key={c.code} value={c.code}>
                    {c.label}
                  </option>
                ))}
              </select>
              <Input
                id="shadi-whatsapp"
                type="tel"
                inputMode="tel"
                autoComplete="tel-national"
                required
                value={whatsappNumber}
                onChange={(e) => setWhatsappNumber(e.target.value)}
                placeholder={countryCode === "+92" ? "0317 2149342" : "Phone number"}
                className="flex-1"
              />
            </div>
            {normalizedPhone && (
              <p className="mt-1 text-[11px] text-gray-500">
                Will be saved as <span className="font-mono">{normalizedPhone}</span>
              </p>
            )}
          </div>

          <div>
            <label
              htmlFor="shadi-email"
              className="mb-1 block text-xs font-semibold text-gray-800"
            >
              Email Address (optional)
            </label>
            <Input
              id="shadi-email"
              type="email"
              autoComplete="email"
              value={customerEmail}
              onChange={(e) => setCustomerEmail(e.target.value)}
              placeholder="you@example.com"
            />
          </div>

          <div>
            <label
              htmlFor="shadi-market"
              className="mb-1 block text-xs font-semibold text-gray-800"
            >
              Country / Market *
            </label>
            <select
              id="shadi-market"
              value={marketCode}
              onChange={(e) => {
                setMarketCode(e.target.value);
                clearDiscountPreview();
              }}
              className="h-12 w-full rounded-2xl border-2 border-gray-200 bg-[#fdfbf7]/60 px-3 text-sm"
            >
              {markets.map((m) => (
                <option key={m.id} value={m.marketCode}>
                  {m.name} ({m.currency})
                </option>
              ))}
            </select>
          </div>
        </div>
      </fieldset>

      {/* B. Invitation Details */}
      <fieldset className="space-y-4 border-t border-gray-100 pt-5">
        <legend className="text-xs font-semibold uppercase tracking-[0.18em] text-[#59635c]">
          B. Invitation Details
        </legend>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label
              htmlFor="shadi-type"
              className="mb-1 block text-xs font-semibold text-gray-800"
            >
              Invitation Type *
            </label>
            <select
              id="shadi-type"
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
            <label
              htmlFor="shadi-package"
              className="mb-1 block text-xs font-semibold text-gray-800"
            >
              Package *
            </label>
            <select
              id="shadi-package"
              value={packageKey}
              onChange={(e) => handlePackageChange(e.target.value)}
              className="h-12 w-full rounded-2xl border-2 border-gray-200 bg-[#fdfbf7]/60 px-3 text-sm"
            >
              {packages.map((pkg) => (
                <option key={pkg.id} value={pkg.packageKey}>
                  {pkg.name} (Up to {pkg.maxEvents}{" "}
                  {pkg.maxEvents === 1 ? "event" : "events"})
                </option>
              ))}
            </select>
          </div>

          <div>
            <label
              htmlFor="shadi-theme"
              className="mb-1 block text-xs font-semibold text-gray-800"
            >
              Preferred Theme *
            </label>
            <select
              id="shadi-theme"
              value={effectiveThemeKey}
              onChange={(e) => setThemeKey(e.target.value)}
              className="h-12 w-full rounded-2xl border-2 border-gray-200 bg-[#fdfbf7]/60 px-3 text-sm"
            >
              {allowedThemeKeys.map((key) => {
                const found = SHADI_THEME_LIST.find((t) => t.key === key);
                return (
                  <option key={key} value={key}>
                    {key === "custom"
                      ? "Custom Colors & Typography"
                      : found?.name || key}
                  </option>
                );
              })}
            </select>
          </div>

          <div>
            <label
              htmlFor="shadi-total-events"
              className="mb-1 block text-xs font-semibold text-gray-800"
            >
              Total Events *
            </label>
            <select
              id="shadi-total-events"
              value={normalizedTotalEvents}
              onChange={(e) => {
                setTotalEvents(Number(e.target.value));
                clearDiscountPreview();
              }}
              className="h-12 w-full rounded-2xl border-2 border-gray-200 bg-[#fdfbf7]/60 px-3 text-sm"
            >
              {Array.from(
                { length: Math.min(20, includedEvents + 5) },
                (_, idx) => idx + 1
              ).map((count) => {
                const extra = Math.max(0, count - includedEvents);
                return (
                  <option key={count} value={count}>
                    {count} {count === 1 ? "event" : "events"}
                    {extra > 0 ? ` (+${extra} extra)` : " (included)"}
                  </option>
                );
              })}
            </select>
          </div>

          <div className="sm:col-span-2">
            <label
              htmlFor="shadi-date"
              className="mb-1 block text-xs font-semibold text-gray-800"
            >
              Event Date (optional)
            </label>
            <Input
              id="shadi-date"
              type="date"
              value={eventDate}
              onChange={(e) => setEventDate(e.target.value)}
            />
          </div>
        </div>
      </fieldset>

      {/* C. Additional Preferences (Collapsible, secondary) */}
      <div className="rounded-2xl border border-gray-200 bg-[#faf8f5]/70">
        <button
          type="button"
          onClick={() => setShowAdditional((prev) => !prev)}
          aria-expanded={showAdditional}
          className="flex w-full items-center justify-between gap-2 px-4 py-3 text-left text-xs font-semibold uppercase tracking-[0.16em] text-[#59635c] cursor-pointer"
        >
          <span>C. Additional Preferences (Optional)</span>
          <ChevronDown
            className={`h-4 w-4 transition-transform ${showAdditional ? "rotate-180" : ""}`}
            aria-hidden="true"
          />
        </button>

        {showAdditional && (
          <div className="space-y-4 border-t border-gray-200 px-4 py-4">
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label
                  htmlFor="shadi-lang"
                  className="mb-1 block text-xs font-semibold text-gray-800"
                >
                  Preferred Language
                </label>
                <select
                  id="shadi-lang"
                  value={preferredLanguage}
                  onChange={(e) =>
                    setPreferredLanguage(e.target.value as ShadiInvitationLanguage)
                  }
                  className="h-12 w-full rounded-2xl border-2 border-gray-200 bg-white px-3 text-sm"
                >
                  <option value="en">English</option>
                  <option value="ur">Urdu</option>
                  <option value="bilingual">Bilingual (English + Urdu)</option>
                </select>
              </div>

              <div>
                <label
                  htmlFor="shadi-ref"
                  className="mb-1 block text-xs font-semibold text-gray-800"
                >
                  How did you find us?
                </label>
                <Input
                  id="shadi-ref"
                  value={referralSource}
                  onChange={(e) => setReferralSource(e.target.value)}
                  placeholder="Instagram, friend, Google..."
                  className="bg-white"
                />
              </div>
            </div>

            <div>
              <label
                htmlFor="shadi-discount"
                className="mb-1 block text-xs font-semibold text-gray-800"
              >
                Discount or Referral Code
              </label>
              <div className="flex gap-2">
                <Input
                  id="shadi-discount"
                  value={discountCodeInput}
                  onChange={(e) => {
                    setDiscountCodeInput(e.target.value.toUpperCase());
                    if (appliedDiscount) setAppliedDiscount(null);
                    if (discountError) setDiscountError(null);
                  }}
                  placeholder="e.g. LAUNCH10"
                  className="bg-white font-mono uppercase"
                />
                <Button
                  type="button"
                  variant="outline"
                  disabled={isCheckingCode || !discountCodeInput.trim()}
                  onClick={handleApplyDiscount}
                  className="shrink-0"
                >
                  {isCheckingCode ? "Checking..." : "Apply"}
                </Button>
              </div>
              {discountError && (
                <p className="mt-1 text-xs font-medium text-red-700">
                  {discountError}
                </p>
              )}
              {appliedDiscount && (
                <p className="mt-1 text-xs font-medium text-emerald-800">
                  Code <strong className="font-mono">{appliedDiscount.code}</strong>{" "}
                  applied (-{appliedDiscount.currency}{" "}
                  {appliedDiscount.discountAmount.toLocaleString("en-US")}).
                  Reserved upon submitting your inquiry.
                </p>
              )}
            </div>

            <div>
              <label
                htmlFor="shadi-message"
                className="mb-1 block text-xs font-semibold text-gray-800"
              >
                Event Details / Reference Notes
              </label>
              <Textarea
                id="shadi-message"
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                placeholder="Share number of events, cities, cultural wording preferences, or custom ideas..."
                className="min-h-[92px] bg-white"
              />
            </div>
          </div>
        )}
      </div>

      {/* D. Order Summary */}
      <div className="space-y-3 rounded-2xl border border-gray-200 bg-[#fdfbf7] p-4 text-xs">
        <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-[#59635c]">
          D. Order Summary
        </p>

        <div className="space-y-2">
          <div className="flex items-center justify-between gap-2 text-gray-700">
            <span>
              Selected Package:{" "}
              <strong className="text-gray-900">{selectedPackage?.name}</strong> (
              {includedEvents} {includedEvents === 1 ? "event" : "events"}{" "}
              included)
            </span>
            <span className="font-semibold text-gray-900">
              {basePrice !== null && selectedMarket
                ? `${selectedMarket.currency} ${basePrice.toLocaleString("en-US")}`
                : "Unavailable"}
            </span>
          </div>

          <div className="flex items-center justify-between gap-2 text-gray-700">
            <span>
              Additional Events: {extraEventCount}
              {extraEventCount > 0 && extraEventUnitPrice !== null && selectedMarket
                ? ` × ${selectedMarket.currency} ${extraEventUnitPrice.toLocaleString("en-US")}`
                : ""}
            </span>
            <span className="font-semibold text-gray-900">
              {extraEventCount === 0
                ? selectedMarket
                  ? `${selectedMarket.currency} 0`
                  : "0"
                : extraEventUnitPrice !== null && selectedMarket
                  ? `${selectedMarket.currency} ${extraEventTotal.toLocaleString("en-US")}`
                  : "Unavailable"}
            </span>
          </div>

          {appliedDiscount && activeDiscountAmount > 0 && selectedMarket && (
            <div className="flex items-center justify-between gap-2 text-emerald-800 font-medium">
              <span>
                Discount (
                <strong className="font-mono">{appliedDiscount.code}</strong>)
              </span>
              <span>
                -{selectedMarket.currency}{" "}
                {activeDiscountAmount.toLocaleString("en-US")}
              </span>
            </div>
          )}

          <div className="flex items-center justify-between gap-2 border-t border-gray-200 pt-2 text-sm font-bold text-[#0b131e]">
            <span>
              Final Total ({selectedMarket?.name} · {normalizedTotalEvents}{" "}
              {normalizedTotalEvents === 1 ? "event" : "events"})
            </span>
            <span>
              {finalQuote !== null && selectedMarket
                ? `${selectedMarket.currency} ${finalQuote.toLocaleString("en-US")}`
                : `Unavailable (${selectedMarket?.currency || "PKR"})`}
            </span>
          </div>
        </div>

        {!isMarketEnabled && (
          <p className="text-[11px] font-medium text-red-700">
            This market is currently disabled for online orders. Please select
            another market or contact us on WhatsApp.
          </p>
        )}
        {isMarketEnabled && basePrice === null && (
          <p className="text-[11px] font-medium text-red-700">
            Pricing for this market and package is not configured yet. Please
            contact us on WhatsApp for a quote.
          </p>
        )}
        {isMarketEnabled && basePrice !== null && isExtraEventUnpriced && (
          <p className="text-[11px] font-medium text-red-700">
            Extra-event pricing is not configured for this market. Reduce total
            events to {includedEvents} or contact us on WhatsApp.
          </p>
        )}
      </div>

      {/* Separate Transactional & Marketing Consent */}
      <div className="space-y-2.5 rounded-2xl border border-gray-200 bg-white p-4 text-xs text-gray-700">
        <label className="flex items-start gap-2.5">
          <input
            type="checkbox"
            required
            checked={transactionalConsent}
            onChange={(e) => setTransactionalConsent(e.target.checked)}
            className="mt-0.5 h-4 w-4 rounded border-gray-300"
          />
          <span>
            I agree to Cinorium storing this inquiry and contacting me on
            WhatsApp regarding my invitation request. *
          </span>
        </label>
        <label className="flex items-start gap-2.5">
          <input
            type="checkbox"
            checked={marketingConsent}
            onChange={(e) => setMarketingConsent(e.target.checked)}
            className="mt-0.5 h-4 w-4 rounded border-gray-300"
          />
          <span>
            Optional: Send me occasional updates or promotional offers from
            Cinorium.
          </span>
        </label>
      </div>

      <Button
        type="submit"
        variant="secondary"
        size="lg"
        disabled={isSubmitting || !canSubmit}
        className="w-full border-2 border-black text-sm font-semibold"
      >
        {isSubmitting
          ? "Saving Inquiry..."
          : "Request Invitation & Continue to WhatsApp"}
      </Button>

      <p className="text-center text-xs text-gray-500">
        Submitting saves an inquiry pending owner confirmation. You will be
        directed to WhatsApp to discuss and finalize your order.
      </p>
    </form>
  );
}
