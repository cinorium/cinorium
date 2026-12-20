"use client";

import React, { useState } from "react";
import Link from "next/link";
import { ArrowLeft, ExternalLink } from "lucide-react";
import {
  INQUIRY_STATUS_LABELS,
  INVITATION_TYPE_LABELS,
  PAYMENT_STATUS_LABELS,
  type ShadiDiscountRedemption,
  type ShadiInquiry,
  type ShadiInquiryStatus,
  type ShadiInvitation,
  type ShadiInvitationType,
  type ShadiMarket,
  type ShadiPackage,
  type ShadiPaymentStatus,
} from "@/lib/shadi/types";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Button } from "@/components/ui/button";
import { InquiryStatusBadge, PaymentStatusBadge } from "./StatusBadge";

interface InquiryDetailViewProps {
  initialInquiry: ShadiInquiry;
  initialRedemption?: ShadiDiscountRedemption | null;
  customerHistory: ShadiInquiry[];
  invitations: ShadiInvitation[];
  packages: ShadiPackage[];
  markets: ShadiMarket[];
}

export default function InquiryDetailView({
  initialInquiry,
  initialRedemption = null,
  customerHistory,
  invitations,
  packages,
  markets,
}: InquiryDetailViewProps) {
  const [inquiry, setInquiry] = useState<ShadiInquiry>(initialInquiry);
  const [redemption, setRedemption] = useState<ShadiDiscountRedemption | null>(
    initialRedemption
  );
  const [nowTs] = useState(() => Date.now());
  const [customerName, setCustomerName] = useState(initialInquiry.customerName);
  const [whatsappNumber, setWhatsappNumber] = useState(
    initialInquiry.whatsappNumber
  );
  const [customerEmail, setCustomerEmail] = useState(
    initialInquiry.customerEmail || ""
  );
  const [invitationType, setInvitationType] = useState<ShadiInvitationType>(
    initialInquiry.invitationType
  );
  const [packageTier, setPackageTier] = useState(initialInquiry.packageTier);
  const [themeKey, setThemeKey] = useState(initialInquiry.themeKey);
  const [eventDate, setEventDate] = useState(initialInquiry.eventDate || "");
  const [marketCode, setMarketCode] = useState(initialInquiry.marketCode);
  const [preferredCurrency, setPreferredCurrency] = useState(
    initialInquiry.preferredCurrency
  );
  const [quotedAmount, setQuotedAmount] = useState(
    initialInquiry.quotedAmount !== null ? String(initialInquiry.quotedAmount) : ""
  );
  const [finalAgreedAmount, setFinalAgreedAmount] = useState(
    initialInquiry.finalAgreedAmount !== null
      ? String(initialInquiry.finalAgreedAmount)
      : ""
  );
  const [inquiryStatus, setInquiryStatus] = useState<ShadiInquiryStatus>(
    initialInquiry.inquiryStatus
  );
  const [paymentStatus, setPaymentStatus] = useState<ShadiPaymentStatus>(
    initialInquiry.paymentStatus || "unpaid"
  );
  const [paymentAmount, setPaymentAmount] = useState(
    initialInquiry.paymentAmount !== null
      ? String(initialInquiry.paymentAmount)
      : ""
  );
  const [currency, setCurrency] = useState(initialInquiry.currency);
  const [referralSource, setReferralSource] = useState(
    initialInquiry.referralSource || ""
  );
  const [discountNote, setDiscountNote] = useState(
    initialInquiry.discountNote || ""
  );
  const [adminNotes, setAdminNotes] = useState(initialInquiry.adminNotes || "");
  const [invitationId, setInvitationId] = useState(
    initialInquiry.invitationId || ""
  );

  const [isSaving, setIsSaving] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);
  const [saveSuccess, setSaveSuccess] = useState<string | null>(null);

  const packageOptions =
    packages.length > 0
      ? packages.map((p) => p.packageKey)
      : ["essential", "classic", "signature"];

  const linkedInvitation = invitations.find((inv) => inv.id === invitationId);

  const submitUpdate = async (
    overrideStatus?: ShadiInquiryStatus,
    mode?: "confirm" | "keep_pending" | "decline"
  ) => {
    setIsSaving(true);
    setSaveError(null);
    setSaveSuccess(null);

    const nextStatus = overrideStatus ?? inquiryStatus;
    const isKeepPending = mode === "keep_pending";

    const payload: Record<string, unknown> = isKeepPending
      ? {
          inquiryStatus: nextStatus,
          adminNotes: adminNotes || null,
          discountNote: discountNote || null,
        }
      : {
          customerName,
          whatsappNumber,
          customerEmail: customerEmail || null,
          invitationType,
          packageTier,
          themeKey,
          eventDate: eventDate || null,
          marketCode,
          preferredCurrency,
          quotedAmount: quotedAmount === "" ? null : quotedAmount,
          finalAgreedAmount:
            finalAgreedAmount === "" ? null : finalAgreedAmount,
          inquiryStatus: nextStatus,
          paymentStatus,
          paymentAmount: paymentAmount === "" ? null : paymentAmount,
          currency,
          referralSource: referralSource || null,
          discountNote: discountNote || null,
          adminNotes: adminNotes || null,
          invitationId: invitationId || null,
        };

    try {
      const res = await fetch(`/api/shadi-admin/inquiries/${inquiry.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      const data = await res.json();
      if (!res.ok || !data.inquiry) {
        setSaveError(data.error || "Unable to update inquiry.");
        return;
      }

      setInquiry(data.inquiry);
      setInquiryStatus(data.inquiry.inquiryStatus);
      if (data.redemption !== undefined && data.redemption !== null) {
        const r = data.redemption;
        setRedemption({
          id: String(r.id),
          discountCodeId: String(r.discount_code_id),
          inquiryId: String(r.inquiry_id),
          codeSnapshot: String(r.code_snapshot),
          marketCode: String(r.market_code),
          packageKey: String(r.package_key),
          currency: String(r.currency),
          originalAmount: Number(r.original_amount ?? 0),
          discountAmount: Number(r.discount_amount ?? 0),
          finalAmount: Number(r.final_amount ?? 0),
          status: r.status,
          reservedAt: String(r.reserved_at),
          reservedUntil: r.reserved_until ? String(r.reserved_until) : null,
          redeemedAt: r.redeemed_at ? String(r.redeemed_at) : null,
          releasedAt: r.released_at ? String(r.released_at) : null,
          releaseReason: r.release_reason ? String(r.release_reason) : null,
          createdAt: String(r.created_at),
        });
      }
      setSaveSuccess(
        mode === "confirm"
          ? "Order confirmed. Any valid reserved discount code has been redeemed."
          : mode === "decline"
            ? "Order declined. Customer history is preserved and any reserved code was released."
            : mode === "keep_pending"
              ? `Inquiry kept pending (${data.inquiry.inquiryStatus}). Payment status and reservation state were not changed.`
              : "Inquiry updated successfully."
      );
    } catch {
      setSaveError("Network error while saving inquiry.");
    } finally {
      setIsSaving(false);
    }
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    await submitUpdate();
  };

  const isReservationExpired =
    redemption?.status === "reserved" &&
    Boolean(redemption.reservedUntil) &&
    Date.parse(redemption.reservedUntil as string) < nowTs;

  const redemptionLabel = isReservationExpired
    ? "Expired"
    : redemption?.status === "reserved"
      ? "Reserved"
      : redemption?.status === "redeemed"
        ? "Redeemed"
        : redemption?.status === "released"
          ? redemption.releaseReason === "reservation_expired"
            ? "Released (Expired)"
            : "Released"
          : null;

  const pendingStatusToKeep: ShadiInquiryStatus =
    inquiry.inquiryStatus === "contacted" ? "contacted" : "new";

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Link
          href="/shadi-admin/inquiries"
          className="inline-flex items-center gap-1.5 text-xs sm:text-sm font-semibold text-gray-700 hover:text-[#0b131e]"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          <span>Back to Inquiry Register</span>
        </Link>

        <div className="flex items-center gap-2">
          <InquiryStatusBadge status={inquiry.inquiryStatus} />
          <PaymentStatusBadge status={inquiry.paymentStatus} />
        </div>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        {/* Main Editable Form */}
        <form
          onSubmit={handleSave}
          className="lg:col-span-2 rounded-2xl border-2 border-black bg-white p-5 sm:p-6 shadow-2xs space-y-6"
        >
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-gray-100 pb-4">
            <div>
              <p className="font-mono text-xs font-semibold text-amber-800">
                {inquiry.inquiryCode}
              </p>
              <h1 className="font-heading text-xl sm:text-2xl font-bold text-[#0b131e]">
                {inquiry.customerName}
              </h1>
            </div>
            <div className="text-xs text-gray-500">
              Inquiry Date: {inquiry.inquiryDate.slice(0, 10)}
            </div>
          </div>

          {saveError && (
            <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-2.5 text-xs text-red-800">
              {saveError}
            </div>
          )}
          {saveSuccess && (
            <div className="rounded-xl border border-emerald-300 bg-emerald-50 px-4 py-2.5 text-xs font-semibold text-emerald-900">
              {saveSuccess}
            </div>
          )}

          {/* Owner Decision Actions (WhatsApp negotiation -> Admin confirmation) */}
          <div className="rounded-xl border border-amber-200 bg-amber-50/50 p-4 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="text-[11px] font-semibold uppercase tracking-wider text-amber-900">
                Owner Decision (Preserves History &amp; Original Quote)
              </p>
              {inquiry.discountCode && (
                <div className="flex flex-wrap items-center gap-1.5">
                  <span className="rounded-full border border-emerald-300 bg-emerald-50 px-2.5 py-0.5 font-mono text-[11px] font-semibold text-emerald-900">
                    Code: {inquiry.discountCode}
                  </span>
                  {redemptionLabel && (
                    <span
                      className={`rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${
                        isReservationExpired
                          ? "border-red-300 bg-red-50 text-red-800"
                          : redemption?.status === "redeemed"
                            ? "border-emerald-300 bg-emerald-100 text-emerald-950"
                            : redemption?.status === "reserved"
                              ? "border-amber-300 bg-amber-100 text-amber-950"
                              : "border-gray-300 bg-gray-100 text-gray-700"
                      }`}
                    >
                      {redemptionLabel}
                    </span>
                  )}
                </div>
              )}
            </div>
            {redemption && (redemption.reservedUntil || isReservationExpired) && (
              <p
                className={`rounded-lg border px-3 py-2 text-xs ${
                  isReservationExpired
                    ? "border-red-200 bg-red-50 font-medium text-red-800"
                    : "border-amber-200 bg-white text-gray-700"
                }`}
              >
                {isReservationExpired ? (
                  <>
                    This discount reservation expired on{" "}
                    <strong>
                      {new Date(redemption.reservedUntil as string).toLocaleString()}
                    </strong>
                    . Confirming will release the expired reservation and require
                    reviewing/revalidating the quote before confirming.
                  </>
                ) : (
                  <>
                    Reservation expires:{" "}
                    <strong>
                      {new Date(redemption.reservedUntil as string).toLocaleString()}
                    </strong>
                  </>
                )}
              </p>
            )}
            <div className="grid grid-cols-1 gap-2 text-xs text-gray-700 sm:grid-cols-3">
              <div className="rounded-lg bg-white p-2.5 border border-gray-200">
                <span className="text-[10px] uppercase text-gray-500 block">
                  Original Quote
                </span>
                <strong className="text-gray-900">
                  {inquiry.originalAmount !== null
                    ? `${inquiry.currency} ${inquiry.originalAmount.toLocaleString("en-US")}`
                    : "—"}
                </strong>
              </div>
              <div className="rounded-lg bg-white p-2.5 border border-gray-200">
                <span className="text-[10px] uppercase text-gray-500 block">
                  Discount Applied
                </span>
                <strong className="text-emerald-800">
                  {inquiry.discountAmount > 0
                    ? `-${inquiry.currency} ${inquiry.discountAmount.toLocaleString("en-US")}`
                    : "None"}
                </strong>
              </div>
              <div className="rounded-lg bg-white p-2.5 border border-gray-200">
                <span className="text-[10px] uppercase text-gray-500 block">
                  Events (Inc / Extra / Total)
                </span>
                <strong className="text-gray-900">
                  {inquiry.includedEvents ?? "—"} / {inquiry.extraEventCount} /{" "}
                  {inquiry.requestedEvents ?? "—"}
                </strong>
              </div>
            </div>
            <div className="flex flex-wrap gap-2">
              <Button
                type="button"
                variant="dark"
                size="sm"
                disabled={isSaving}
                onClick={() => submitUpdate("confirmed", "confirm")}
              >
                Confirm Order
              </Button>
              <Button
                type="button"
                variant="outline"
                size="sm"
                disabled={isSaving}
                onClick={() => submitUpdate(pendingStatusToKeep, "keep_pending")}
              >
                Keep Pending
              </Button>
              <Button
                type="button"
                variant="outline"
                size="sm"
                disabled={isSaving}
                className="border-red-300 text-red-700 hover:bg-red-50"
                onClick={() => submitUpdate("declined", "decline")}
              >
                Decline Order
              </Button>
            </div>
          </div>

          {/* Customer & Order Details */}
          <div className="space-y-4">
            <h2 className="text-xs font-semibold uppercase tracking-wider text-gray-500">
              Customer & Invitation Details
            </h2>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label className="mb-1 block text-xs font-semibold text-gray-700">
                  Customer Name
                </label>
                <Input
                  required
                  value={customerName}
                  onChange={(e) => setCustomerName(e.target.value)}
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-gray-700">
                  WhatsApp Number
                </label>
                <Input
                  required
                  value={whatsappNumber}
                  onChange={(e) => setWhatsappNumber(e.target.value)}
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-gray-700">
                  Email (optional)
                </label>
                <Input
                  type="email"
                  value={customerEmail}
                  onChange={(e) => setCustomerEmail(e.target.value)}
                  placeholder="Optional"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-gray-700">
                  Final Agreed Amount ({currency})
                </label>
                <Input
                  type="number"
                  step="0.01"
                  min="0"
                  value={finalAgreedAmount}
                  onChange={(e) => setFinalAgreedAmount(e.target.value)}
                  placeholder="Post-negotiation agreed total"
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
                  className="h-12 w-full rounded-2xl border-2 border-gray-200 bg-[#fdfbf7]/60 px-3 text-sm capitalize"
                >
                  {packageOptions.map((pkgKey) => (
                    <option key={pkgKey} value={pkgKey}>
                      {pkgKey}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-gray-700">
                  Theme
                </label>
                <Input
                  required
                  value={themeKey}
                  onChange={(e) => setThemeKey(e.target.value)}
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-gray-700">
                  Event Date
                </label>
                <Input
                  type="date"
                  value={eventDate}
                  onChange={(e) => setEventDate(e.target.value)}
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-gray-700">
                  Country / Market
                </label>
                {markets.length > 0 ? (
                  <select
                    value={marketCode}
                    onChange={(e) => setMarketCode(e.target.value)}
                    className="h-12 w-full rounded-2xl border-2 border-gray-200 bg-[#fdfbf7]/60 px-3 text-sm"
                  >
                    {markets.map((m) => (
                      <option key={m.id} value={m.marketCode}>
                        {m.name} ({m.marketCode})
                      </option>
                    ))}
                  </select>
                ) : (
                  <Input
                    value={marketCode}
                    onChange={(e) => setMarketCode(e.target.value.toUpperCase())}
                  />
                )}
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-gray-700">
                  Preferred Currency
                </label>
                <Input
                  maxLength={3}
                  value={preferredCurrency}
                  onChange={(e) =>
                    setPreferredCurrency(e.target.value.toUpperCase())
                  }
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-gray-700">
                  Referral Source / Partner Code
                </label>
                <Input
                  value={referralSource}
                  onChange={(e) => setReferralSource(e.target.value)}
                  placeholder="Optional"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-gray-700">
                  Linked Invitation
                </label>
                <select
                  value={invitationId}
                  onChange={(e) => setInvitationId(e.target.value)}
                  className="h-12 w-full rounded-2xl border-2 border-gray-200 bg-[#fdfbf7]/60 px-3 text-sm"
                >
                  <option value="">Not linked</option>
                  {invitations.map((inv) => (
                    <option key={inv.id} value={inv.id}>
                      {inv.coupleNames} (/{inv.slug})
                    </option>
                  ))}
                </select>
              </div>
            </div>
          </div>

          {/* Status & Payment */}
          <div className="space-y-4 border-t border-gray-100 pt-5">
            <h2 className="text-xs font-semibold uppercase tracking-wider text-gray-500">
              Status & Payment Tracking
            </h2>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
              <div>
                <label className="mb-1 block text-xs font-semibold text-gray-700">
                  Inquiry Status
                </label>
                <select
                  value={inquiryStatus}
                  onChange={(e) =>
                    setInquiryStatus(e.target.value as ShadiInquiryStatus)
                  }
                  className="h-12 w-full rounded-2xl border-2 border-gray-200 bg-[#fdfbf7]/60 px-3 text-sm"
                >
                  {(Object.keys(INQUIRY_STATUS_LABELS) as ShadiInquiryStatus[]).map(
                    (st) => (
                      <option key={st} value={st}>
                        {INQUIRY_STATUS_LABELS[st]}
                      </option>
                    )
                  )}
                </select>
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold text-gray-700">
                  Payment Status
                </label>
                <select
                  value={paymentStatus}
                  onChange={(e) =>
                    setPaymentStatus(e.target.value as ShadiPaymentStatus)
                  }
                  className="h-12 w-full rounded-2xl border-2 border-gray-200 bg-[#fdfbf7]/60 px-3 text-sm"
                >
                  {(Object.keys(PAYMENT_STATUS_LABELS) as ShadiPaymentStatus[]).map(
                    (pst) => (
                      <option key={pst} value={pst}>
                        {PAYMENT_STATUS_LABELS[pst]}
                      </option>
                    )
                  )}
                </select>
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold text-gray-700">
                  Payment Currency
                </label>
                <Input
                  maxLength={3}
                  value={currency}
                  onChange={(e) => setCurrency(e.target.value.toUpperCase())}
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold text-gray-700">
                  Quoted Amount
                </label>
                <Input
                  type="number"
                  step="0.01"
                  min="0"
                  value={quotedAmount}
                  onChange={(e) => setQuotedAmount(e.target.value)}
                  placeholder="0.00"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold text-gray-700">
                  Recorded Payment Amount
                </label>
                <Input
                  type="number"
                  step="0.01"
                  min="0"
                  value={paymentAmount}
                  onChange={(e) => setPaymentAmount(e.target.value)}
                  placeholder="0.00"
                />
              </div>
            </div>
          </div>

          {/* Owner-controlled repeat discount & internal notes */}
          <div className="space-y-4 border-t border-gray-100 pt-5">
            <div>
              <label className="mb-1 block text-xs font-semibold text-gray-700">
                Owner Repeat-Customer Price / Discount Note (manual)
              </label>
              <Input
                value={discountNote}
                onChange={(e) => setDiscountNote(e.target.value)}
                placeholder="e.g. Repeat customer manual rate: PKR 1,200 agreed on WhatsApp"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-gray-700">
                Internal Admin Notes
              </label>
              <Textarea
                value={adminNotes}
                onChange={(e) => setAdminNotes(e.target.value)}
                placeholder="Requirements, customizations, follow-up notes..."
              />
            </div>
          </div>

          <div className="flex justify-end">
            <Button type="submit" variant="dark" size="lg" disabled={isSaving}>
              {isSaving ? "Saving Changes..." : "Save Changes"}
            </Button>
          </div>
        </form>

        {/* Right Column: Linked Invitation & Customer History */}
        <aside className="space-y-6">
          <div className="rounded-2xl border-2 border-black bg-white p-5 shadow-2xs space-y-3">
            <h2 className="font-heading text-base font-bold text-[#0b131e]">
              Linked Invitation
            </h2>
            {linkedInvitation ? (
              <div className="space-y-2 text-xs sm:text-sm">
                <p className="font-semibold text-gray-900">
                  {linkedInvitation.coupleNames}
                </p>
                <p className="font-mono text-xs text-gray-600">
                  /{linkedInvitation.slug}
                </p>
                <Link
                  href={`/shadi-admin/invitations/${linkedInvitation.id}`}
                  className="inline-flex items-center gap-1 text-xs font-semibold text-amber-800 hover:underline"
                >
                  <span>Manage Invitation & Events</span>
                  <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                </Link>
              </div>
            ) : (
              <p className="text-xs text-gray-600">
                No invitation linked yet. Choose one from the Linked Invitation
                selector and save.
              </p>
            )}
          </div>

          <div className="rounded-2xl border-2 border-black bg-white p-5 shadow-2xs space-y-3">
            <h2 className="font-heading text-base font-bold text-[#0b131e]">
              Customer History ({customerHistory.length})
            </h2>
            <p className="text-xs text-gray-600">
              Previous inquiries matched by WhatsApp number or inquiry code.
            </p>
            {customerHistory.length === 0 ? (
              <p className="rounded-xl border border-dashed border-gray-200 bg-[#faf8f5] p-3 text-xs text-gray-600">
                No other inquiries found for this customer.
              </p>
            ) : (
              <ul className="space-y-2.5">
                {customerHistory.map((prev) => {
                  const prevInv = prev.invitationId
                    ? invitations.find((i) => i.id === prev.invitationId)
                    : undefined;
                  return (
                    <li
                      key={prev.id}
                      className="rounded-xl border border-gray-200 bg-[#fdfbf7] p-3 text-xs space-y-1.5"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <Link
                          href={`/shadi-admin/inquiries/${prev.id}`}
                          className="font-mono font-semibold text-[#0b131e] hover:underline"
                        >
                          {prev.inquiryCode}
                        </Link>
                        <InquiryStatusBadge status={prev.inquiryStatus} />
                      </div>
                      <div className="text-gray-600">
                        {prev.inquiryDate.slice(0, 10)} ·{" "}
                        <span className="capitalize">{prev.packageTier}</span>
                      </div>
                      {prevInv && (
                        <div>
                          <Link
                            href={`/shadi-admin/invitations/${prevInv.id}`}
                            className="text-amber-800 font-semibold hover:underline"
                          >
                            Invitation: /{prevInv.slug}
                          </Link>
                        </div>
                      )}
                    </li>
                  );
                })}
              </ul>
            )}
          </div>
        </aside>
      </div>
    </div>
  );
}
