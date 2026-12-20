"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import { Download, Plus, Search, X } from "lucide-react";
import {
  INQUIRY_STATUS_LABELS,
  INVITATION_TYPE_LABELS,
  type ShadiInquiry,
  type ShadiInquiryStatus,
  type ShadiInvitationType,
  type ShadiMarket,
  type ShadiPackage,
} from "@/lib/shadi/types";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Button } from "@/components/ui/button";
import { InquiryStatusBadge, PaymentStatusBadge } from "./StatusBadge";

interface InquiriesRegisterProps {
  initialInquiries: ShadiInquiry[];
  packages: ShadiPackage[];
  markets: ShadiMarket[];
}

const DEFAULT_PACKAGES = ["essential", "classic", "signature"];

export default function InquiriesRegister({
  initialInquiries,
  packages,
  markets,
}: InquiriesRegisterProps) {
  const [inquiries, setInquiries] = useState<ShadiInquiry[]>(initialInquiries);
  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState<string>("all");
  const [packageFilter, setPackageFilter] = useState<string>("all");
  const [dateFrom, setDateFrom] = useState("");
  const [dateTo, setDateTo] = useState("");
  const [monthFilter, setMonthFilter] = useState("");

  // Create Inquiry drawer/panel state
  const [showCreate, setShowCreate] = useState(false);
  const [isCreating, setIsCreating] = useState(false);
  const [createError, setCreateError] = useState<string | null>(null);
  const [createSuccess, setCreateSuccess] = useState<string | null>(null);

  const packageOptions =
    packages.length > 0
      ? packages.map((p) => p.packageKey)
      : DEFAULT_PACKAGES;

  const [customerName, setCustomerName] = useState("");
  const [whatsappNumber, setWhatsappNumber] = useState("");
  const [invitationType, setInvitationType] =
    useState<ShadiInvitationType>("wedding");
  const [packageTier, setPackageTier] = useState(packageOptions[0] || "essential");
  const [themeKey, setThemeKey] = useState("signature-green");
  const [marketCode, setMarketCode] = useState(markets[0]?.marketCode || "PK");
  const [preferredCurrency, setPreferredCurrency] = useState(
    markets[0]?.currency || "PKR"
  );
  const [eventDate, setEventDate] = useState("");
  const [quotedAmount, setQuotedAmount] = useState("");
  const [referralSource, setReferralSource] = useState("");
  const [adminNotes, setAdminNotes] = useState("");

  const effectiveDateRange = useMemo(() => {
    if (monthFilter) {
      const [yearStr, monthStr] = monthFilter.split("-");
      const year = Number(yearStr);
      const month = Number(monthStr);
      const lastDay =
        Number.isFinite(year) && Number.isFinite(month) && month >= 1 && month <= 12
          ? String(new Date(Date.UTC(year, month, 0)).getUTCDate()).padStart(2, "0")
          : "31";
      return { from: `${monthFilter}-01`, to: `${monthFilter}-${lastDay}` };
    }
    return { from: dateFrom, to: dateTo };
  }, [monthFilter, dateFrom, dateTo]);

  const filtered = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return inquiries.filter((inq) => {
      if (statusFilter !== "all" && inq.inquiryStatus !== statusFilter) {
        return false;
      }
      if (packageFilter !== "all" && inq.packageTier !== packageFilter) {
        return false;
      }
      const inqDay = inq.inquiryDate ? inq.inquiryDate.slice(0, 10) : "";
      if (effectiveDateRange.from && inqDay < effectiveDateRange.from) return false;
      if (effectiveDateRange.to && inqDay > effectiveDateRange.to) return false;
      if (q) {
        const hit =
          inq.customerName.toLowerCase().includes(q) ||
          inq.whatsappNumber.toLowerCase().includes(q) ||
          inq.inquiryCode.toLowerCase().includes(q);
        if (!hit) return false;
      }
      return true;
    });
  }, [inquiries, searchQuery, statusFilter, packageFilter, effectiveDateRange]);

  const exportHref = useMemo(() => {
    const params = new URLSearchParams();
    if (statusFilter !== "all") params.set("status", statusFilter);
    if (packageFilter !== "all") params.set("package", packageFilter);
    if (searchQuery.trim()) params.set("q", searchQuery.trim());
    if (effectiveDateRange.from) params.set("from", effectiveDateRange.from);
    if (effectiveDateRange.to) params.set("to", effectiveDateRange.to);
    const qs = params.toString();
    return `/api/shadi-admin/inquiries/export${qs ? `?${qs}` : ""}`;
  }, [statusFilter, packageFilter, searchQuery, effectiveDateRange]);

  const handleMarketSelect = (code: string) => {
    setMarketCode(code);
    const matched = markets.find((m) => m.marketCode === code);
    if (matched) {
      setPreferredCurrency(matched.currency);
    }
  };

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    setCreateError(null);
    setCreateSuccess(null);
    setIsCreating(true);

    try {
      const res = await fetch("/api/shadi-admin/inquiries", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          customerName,
          whatsappNumber,
          invitationType,
          packageTier,
          themeKey,
          marketCode,
          preferredCurrency,
          currency: preferredCurrency,
          eventDate: eventDate || null,
          quotedAmount: quotedAmount || null,
          referralSource: referralSource || null,
          adminNotes: adminNotes || null,
        }),
      });

      const data = await res.json();
      if (!res.ok || !data.inquiry) {
        setCreateError(data.error || "Unable to create inquiry.");
        return;
      }

      setInquiries((prev) => [data.inquiry, ...prev]);
      setCreateSuccess(`Created inquiry ${data.inquiry.inquiryCode}`);
      setCustomerName("");
      setWhatsappNumber("");
      setEventDate("");
      setQuotedAmount("");
      setReferralSource("");
      setAdminNotes("");
      setShowCreate(false);
    } catch {
      setCreateError("Network error while creating inquiry.");
    } finally {
      setIsCreating(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Top Toolbar */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-wrap items-center gap-2">
          <Button
            type="button"
            variant="secondary"
            size="default"
            onClick={() => {
              setCreateError(null);
              setCreateSuccess(null);
              setShowCreate((prev) => !prev);
            }}
            className="gap-1.5 border border-black"
          >
            {showCreate ? (
              <>
                <X className="h-4 w-4" aria-hidden="true" />
                <span>Close Form</span>
              </>
            ) : (
              <>
                <Plus className="h-4 w-4" aria-hidden="true" />
                <span>New Inquiry</span>
              </>
            )}
          </Button>

          <a
            href={exportHref}
            className="inline-flex h-9 items-center gap-1.5 rounded-2xl border border-gray-300 bg-white px-4 text-xs sm:text-sm font-semibold text-gray-800 hover:border-black transition-colors"
          >
            <Download className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Export CSV ({filtered.length})</span>
          </a>
        </div>

        {createSuccess && (
          <div className="rounded-xl border border-emerald-300 bg-emerald-50 px-3 py-1.5 text-xs font-semibold text-emerald-900">
            {createSuccess}
          </div>
        )}
      </div>

      {/* Create Inquiry Form */}
      {showCreate && (
        <form
          onSubmit={handleCreate}
          className="rounded-2xl border-2 border-black bg-white p-5 sm:p-6 shadow-xs space-y-4"
        >
          <h2 className="font-heading text-lg font-bold text-[#0b131e]">
            Record New Inquiry
          </h2>

          {createError && (
            <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-2.5 text-xs text-red-800">
              {createError}
            </div>
          )}

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            <div>
              <label className="mb-1 block text-xs font-semibold text-gray-700">
                Customer Name *
              </label>
              <Input
                required
                value={customerName}
                onChange={(e) => setCustomerName(e.target.value)}
                placeholder="e.g. Ayesha Khan"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-gray-700">
                WhatsApp Number *
              </label>
              <Input
                required
                value={whatsappNumber}
                onChange={(e) => setWhatsappNumber(e.target.value)}
                placeholder="+92 300 1234567"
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
                placeholder="signature-green / royal-gold / custom"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-gray-700">
                Event Date (optional)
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
                  onChange={(e) => handleMarketSelect(e.target.value)}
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
                  placeholder="PK"
                />
              )}
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-gray-700">
                Preferred Currency
              </label>
              <Input
                required
                maxLength={3}
                value={preferredCurrency}
                onChange={(e) =>
                  setPreferredCurrency(e.target.value.toUpperCase())
                }
                placeholder="PKR"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-gray-700">
                Quoted Amount (optional)
              </label>
              <Input
                type="number"
                step="0.01"
                min="0"
                value={quotedAmount}
                onChange={(e) => setQuotedAmount(e.target.value)}
                placeholder="999"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-gray-700">
                Referral Source / Partner Code (optional)
              </label>
              <Input
                value={referralSource}
                onChange={(e) => setReferralSource(e.target.value)}
                placeholder="e.g. instagram / partner_code"
              />
            </div>
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold text-gray-700">
              Admin Notes (optional)
            </label>
            <Textarea
              value={adminNotes}
              onChange={(e) => setAdminNotes(e.target.value)}
              placeholder="Internal notes..."
              className="min-h-[80px]"
            />
          </div>

          <div className="flex justify-end gap-2">
            <Button
              type="button"
              variant="outline"
              onClick={() => setShowCreate(false)}
            >
              Cancel
            </Button>
            <Button type="submit" variant="dark" disabled={isCreating}>
              {isCreating ? "Saving..." : "Save Inquiry"}
            </Button>
          </div>
        </form>
      )}

      {/* Search & Filter Bar */}
      <div className="rounded-2xl border-2 border-black bg-white p-4 sm:p-5 shadow-2xs space-y-4">
        <div className="grid grid-cols-1 gap-3 md:grid-cols-2 lg:grid-cols-5">
          <div className="relative lg:col-span-2">
            <Search
              className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400"
              aria-hidden="true"
            />
            <Input
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search name, WhatsApp, or code (SHD-...)"
              className="pl-10"
              aria-label="Search inquiries"
            />
          </div>
          <div>
            <Input
              type="month"
              value={monthFilter}
              onChange={(e) => {
                const nextMonth = e.target.value;
                setMonthFilter(nextMonth);
                if (nextMonth) {
                  setDateFrom("");
                  setDateTo("");
                }
              }}
              aria-label="Filter by month"
              title="Filter by month (YYYY-MM)"
            />
          </div>

          <select
            aria-label="Filter by status"
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="h-12 rounded-2xl border-2 border-gray-200 bg-[#fdfbf7]/60 px-3 text-sm"
          >
            <option value="all">All Statuses</option>
            {(Object.keys(INQUIRY_STATUS_LABELS) as ShadiInquiryStatus[]).map(
              (st) => (
                <option key={st} value={st}>
                  {INQUIRY_STATUS_LABELS[st]}
                </option>
              )
            )}
          </select>

          <select
            aria-label="Filter by package"
            value={packageFilter}
            onChange={(e) => setPackageFilter(e.target.value)}
            className="h-12 rounded-2xl border-2 border-gray-200 bg-[#fdfbf7]/60 px-3 text-sm capitalize"
          >
            <option value="all">All Packages</option>
            {packageOptions.map((pkgKey) => (
              <option key={pkgKey} value={pkgKey}>
                {pkgKey}
              </option>
            ))}
          </select>

          <div className="flex items-center gap-2">
            <Input
              type="date"
              aria-label="Filter from date"
              value={dateFrom}
              onChange={(e) => {
                setDateFrom(e.target.value);
                if (e.target.value && monthFilter) setMonthFilter("");
              }}
              title="Inquiry date from"
            />
            <Input
              type="date"
              aria-label="Filter to date"
              value={dateTo}
              onChange={(e) => {
                setDateTo(e.target.value);
                if (e.target.value && monthFilter) setMonthFilter("");
              }}
              title="Inquiry date to"
            />
          </div>
        </div>

        {/* Table / Empty State */}
        {filtered.length === 0 ? (
          <div className="rounded-xl border-2 border-dashed border-gray-200 bg-[#faf8f5] p-10 text-center">
            <p className="font-heading text-base font-bold text-gray-900">
              No matching inquiries
            </p>
            <p className="mt-1 text-xs text-gray-600">
              Adjust your search/filters or record a new inquiry.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs sm:text-sm">
              <thead>
                <tr className="border-b-2 border-black/10 text-[11px] font-semibold uppercase tracking-wider text-gray-500">
                  <th className="py-3 pr-3">Code</th>
                  <th className="py-3 px-3">Customer</th>
                  <th className="py-3 px-3">Type / Package</th>
                  <th className="py-3 px-3">Market</th>
                  <th className="py-3 px-3">Dates</th>
                  <th className="py-3 px-3">Status</th>
                  <th className="py-3 px-3">Payment</th>
                  <th className="py-3 pl-3 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {filtered.map((inq) => (
                  <tr key={inq.id} className="hover:bg-amber-50/30">
                    <td className="py-3.5 pr-3 font-mono text-xs font-semibold text-gray-900 whitespace-nowrap">
                      {inq.inquiryCode}
                    </td>
                    <td className="py-3.5 px-3">
                      <div className="font-semibold text-gray-900">
                        {inq.customerName}
                      </div>
                      <div className="text-xs text-gray-600">
                        {inq.whatsappNumber}
                      </div>
                      {inq.referralSource && (
                        <div className="text-[11px] text-gray-500">
                          Ref: {inq.referralSource}
                        </div>
                      )}
                    </td>
                    <td className="py-3.5 px-3 text-xs">
                      <div className="font-medium text-gray-900">
                        {INVITATION_TYPE_LABELS[inq.invitationType] ??
                          inq.invitationType}
                      </div>
                      <div className="text-gray-500 capitalize">
                        {inq.packageTier} · {inq.themeKey}
                      </div>
                    </td>
                    <td className="py-3.5 px-3 text-xs whitespace-nowrap">
                      <span className="font-mono font-semibold text-gray-800">
                        {inq.marketCode}
                      </span>{" "}
                      <span className="text-gray-500">
                        ({inq.preferredCurrency})
                      </span>
                    </td>
                    <td className="py-3.5 px-3 text-xs text-gray-600 whitespace-nowrap">
                      <div>Inq: {inq.inquiryDate.slice(0, 10)}</div>
                      {inq.eventDate && <div>Evt: {inq.eventDate}</div>}
                    </td>
                    <td className="py-3.5 px-3">
                      <InquiryStatusBadge status={inq.inquiryStatus} />
                    </td>
                    <td className="py-3.5 px-3">
                      <div className="space-y-1">
                        <PaymentStatusBadge status={inq.paymentStatus} />
                        {inq.paymentAmount !== null && (
                          <div className="text-[11px] font-mono text-gray-700">
                            {inq.currency} {inq.paymentAmount}
                          </div>
                        )}
                      </div>
                    </td>
                    <td className="py-3.5 pl-3 text-right">
                      <Link
                        href={`/shadi-admin/inquiries/${inq.id}`}
                        className="inline-flex items-center rounded-xl bg-gray-100 px-3 py-1.5 text-xs font-semibold text-gray-800 hover:bg-[#0b131e] hover:text-white transition-colors"
                      >
                        Manage
                      </Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
