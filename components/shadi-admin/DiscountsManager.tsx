"use client";

import React, { useState } from "react";
import { Archive, Plus, Trash2 } from "lucide-react";
import type {
  ShadiDiscountCode,
  ShadiDiscountCodeType,
  ShadiDiscountValueType,
  ShadiMarket,
  ShadiPackage,
} from "@/lib/shadi/types";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";

interface DiscountsManagerProps {
  initialDiscounts: ShadiDiscountCode[];
  packages: ShadiPackage[];
  markets: ShadiMarket[];
}

export default function DiscountsManager({
  initialDiscounts,
  packages,
  markets,
}: DiscountsManagerProps) {
  const [discounts, setDiscounts] = useState<ShadiDiscountCode[]>(initialDiscounts);
  const [code, setCode] = useState("");
  const [codeType, setCodeType] = useState<ShadiDiscountCodeType>("promo");
  const [label, setLabel] = useState("");
  const [discountType, setDiscountType] = useState<ShadiDiscountValueType>("percent");
  const [discountValue, setDiscountValue] = useState("");
  const [currency, setCurrency] = useState("PKR");
  const [usageLimit, setUsageLimit] = useState("");
  const [perCustomerLimit, setPerCustomerLimit] = useState("1");
  const [startsAt, setStartsAt] = useState("");
  const [expiresAt, setExpiresAt] = useState("");
  const [selectedPackages, setSelectedPackages] = useState<string[]>([]);
  const [selectedMarkets, setSelectedMarkets] = useState<string[]>([]);
  const [isSaving, setIsSaving] = useState(false);
  const [message, setMessage] = useState<{ type: "ok" | "err"; text: string } | null>(
    null
  );

  const toggleItem = (
    list: string[],
    setList: React.Dispatch<React.SetStateAction<string[]>>,
    value: string
  ) => {
    setList((prev) =>
      prev.includes(value) ? prev.filter((x) => x !== value) : [...prev, value]
    );
  };

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSaving(true);
    setMessage(null);

    try {
      const res = await fetch("/api/shadi-admin/discounts", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          code: code.trim().toUpperCase(),
          codeType,
          label: label.trim() || null,
          discountType,
          discountValue: Number(discountValue),
          currency: discountType === "fixed" ? currency.trim().toUpperCase() : null,
          applicablePackages: selectedPackages,
          applicableMarkets: selectedMarkets,
          startsAt: startsAt ? `${startsAt}T00:00:00.000Z` : null,
          expiresAt: expiresAt ? `${expiresAt}T23:59:59.000Z` : null,
          usageLimit: usageLimit === "" ? null : Number(usageLimit),
          perCustomerLimit: perCustomerLimit === "" ? null : Number(perCustomerLimit),
          isActive: true,
        }),
      });
      const data = await res.json();
      if (!res.ok || !data.discount) {
        setMessage({ type: "err", text: data.error || "Failed to create code." });
        return;
      }

      setDiscounts((prev) => [data.discount, ...prev]);
      setCode("");
      setLabel("");
      setDiscountValue("");
      setUsageLimit("");
      setStartsAt("");
      setExpiresAt("");
      setSelectedPackages([]);
      setSelectedMarkets([]);
      setMessage({ type: "ok", text: `Created discount code ${data.discount.code}.` });
    } catch {
      setMessage({ type: "err", text: "Network error creating discount code." });
    } finally {
      setIsSaving(false);
    }
  };

  const handleToggleActive = async (item: ShadiDiscountCode) => {
    setMessage(null);
    const res = await fetch(`/api/shadi-admin/discounts/${item.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ isActive: !item.isActive }),
    });
    const data = await res.json();
    if (!res.ok || !data.discount) {
      setMessage({ type: "err", text: data.error || "Failed to update status." });
      return;
    }
    setDiscounts((prev) =>
      prev.map((d) => (d.id === item.id ? data.discount : d))
    );
  };

  const handleArchive = async (item: ShadiDiscountCode) => {
    setMessage(null);
    const res = await fetch(`/api/shadi-admin/discounts/${item.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ archived: true }),
    });
    const data = await res.json();
    if (!res.ok || !data.discount) {
      setMessage({ type: "err", text: data.error || "Failed to archive code." });
      return;
    }
    setDiscounts((prev) =>
      prev.map((d) => (d.id === item.id ? data.discount : d))
    );
    setMessage({ type: "ok", text: `Archived ${item.code}. Audit history preserved.` });
  };

  const handleDelete = async (item: ShadiDiscountCode) => {
    setMessage(null);
    const res = await fetch(`/api/shadi-admin/discounts/${item.id}`, {
      method: "DELETE",
    });
    const data = await res.json().catch(() => null);
    if (!res.ok) {
      setMessage({
        type: "err",
        text: data?.error || "Unable to delete code. Archive it instead.",
      });
      return;
    }
    setDiscounts((prev) => prev.filter((d) => d.id !== item.id));
    setMessage({ type: "ok", text: `Deleted unused code ${item.code}.` });
  };

  return (
    <div className="space-y-6">
      {message && (
        <div
          className={`rounded-xl border px-4 py-3 text-xs sm:text-sm font-medium ${
            message.type === "ok"
              ? "border-emerald-300 bg-emerald-50 text-emerald-900"
              : "border-red-200 bg-red-50 text-red-800"
          }`}
        >
          {message.text}
        </div>
      )}

      {/* Create Form */}
      <form
        onSubmit={handleCreate}
        className="rounded-2xl border-2 border-black bg-white p-5 sm:p-6 shadow-2xs space-y-4"
      >
        <h2 className="font-heading text-lg font-bold text-[#0b131e]">
          Create Discount / Referral Code
        </h2>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          <div>
            <label className="mb-1 block text-xs font-semibold text-gray-700">
              Code (auto-uppercase) *
            </label>
            <Input
              required
              value={code}
              onChange={(e) => setCode(e.target.value.toUpperCase())}
              placeholder="LAUNCH15"
              className="font-mono uppercase"
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold text-gray-700">
              Type
            </label>
            <select
              value={codeType}
              onChange={(e) => setCodeType(e.target.value as ShadiDiscountCodeType)}
              className="h-12 w-full rounded-2xl border-2 border-gray-200 bg-[#fdfbf7]/60 px-3 text-sm"
            >
              <option value="promo">Promotional</option>
              <option value="referral">Referral (no commissions)</option>
            </select>
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold text-gray-700">
              Internal Label / Partner Note
            </label>
            <Input
              value={label}
              onChange={(e) => setLabel(e.target.value)}
              placeholder="Internal only (hidden from public)"
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold text-gray-700">
              Discount Mode
            </label>
            <select
              value={discountType}
              onChange={(e) =>
                setDiscountType(e.target.value as ShadiDiscountValueType)
              }
              className="h-12 w-full rounded-2xl border-2 border-gray-200 bg-[#fdfbf7]/60 px-3 text-sm"
            >
              <option value="percent">Percentage (%)</option>
              <option value="fixed">Fixed Amount (single currency)</option>
            </select>
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold text-gray-700">
              Discount Value *
            </label>
            <Input
              required
              type="number"
              min="0.01"
              step="0.01"
              value={discountValue}
              onChange={(e) => setDiscountValue(e.target.value)}
              placeholder={discountType === "percent" ? "10" : "300"}
            />
          </div>

          {discountType === "fixed" && (
            <div>
              <label className="mb-1 block text-xs font-semibold text-gray-700">
                Currency (ISO, required for fixed) *
              </label>
              <Input
                required
                maxLength={3}
                value={currency}
                onChange={(e) => setCurrency(e.target.value.toUpperCase())}
                placeholder="PKR"
                className="font-mono uppercase"
              />
            </div>
          )}

          <div>
            <label className="mb-1 block text-xs font-semibold text-gray-700">
              Total Usage Limit (optional)
            </label>
            <Input
              type="number"
              min="1"
              step="1"
              value={usageLimit}
              onChange={(e) => setUsageLimit(e.target.value)}
              placeholder="Unlimited"
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold text-gray-700">
              Per-Customer Limit (optional)
            </label>
            <Input
              type="number"
              min="1"
              step="1"
              value={perCustomerLimit}
              onChange={(e) => setPerCustomerLimit(e.target.value)}
              placeholder="1"
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold text-gray-700">
              Valid From (optional)
            </label>
            <Input
              type="date"
              value={startsAt}
              onChange={(e) => setStartsAt(e.target.value)}
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold text-gray-700">
              Expires On (optional)
            </label>
            <Input
              type="date"
              value={expiresAt}
              onChange={(e) => setExpiresAt(e.target.value)}
            />
          </div>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div className="rounded-xl border border-gray-200 bg-[#fdfbf7] p-3 text-xs space-y-2">
            <p className="font-semibold text-gray-700">
              Applicable Packages (none selected = all)
            </p>
            <div className="flex flex-wrap gap-3">
              {packages.map((p) => (
                <label key={p.id} className="flex items-center gap-1.5">
                  <input
                    type="checkbox"
                    checked={selectedPackages.includes(p.packageKey)}
                    onChange={() =>
                      toggleItem(selectedPackages, setSelectedPackages, p.packageKey)
                    }
                  />
                  <span>{p.name}</span>
                </label>
              ))}
            </div>
          </div>

          <div className="rounded-xl border border-gray-200 bg-[#fdfbf7] p-3 text-xs space-y-2">
            <p className="font-semibold text-gray-700">
              Applicable Markets (none selected = all compatible)
            </p>
            <div className="flex flex-wrap gap-3">
              {markets.map((m) => (
                <label key={m.id} className="flex items-center gap-1.5">
                  <input
                    type="checkbox"
                    checked={selectedMarkets.includes(m.marketCode)}
                    onChange={() =>
                      toggleItem(selectedMarkets, setSelectedMarkets, m.marketCode)
                    }
                  />
                  <span>
                    {m.marketCode} ({m.currency})
                  </span>
                </label>
              ))}
            </div>
          </div>
        </div>

        <div className="flex justify-end">
          <Button type="submit" variant="dark" disabled={isSaving} className="gap-1.5">
            <Plus className="h-4 w-4" aria-hidden="true" />
            <span>{isSaving ? "Creating..." : "Create Code"}</span>
          </Button>
        </div>
      </form>

      {/* Codes Table */}
      <div className="overflow-x-auto rounded-2xl border-2 border-black bg-white shadow-2xs">
        <table className="w-full min-w-[780px] text-left text-xs sm:text-sm">
          <thead className="border-b border-gray-200 bg-[#fdfbf7] text-[11px] uppercase tracking-wider text-gray-500">
            <tr>
              <th className="px-4 py-3 font-semibold">Code</th>
              <th className="px-4 py-3 font-semibold">Type / Label</th>
              <th className="px-4 py-3 font-semibold">Discount</th>
              <th className="px-4 py-3 font-semibold">Usage (Res / Red / Limit)</th>
              <th className="px-4 py-3 font-semibold">Validity</th>
              <th className="px-4 py-3 font-semibold">Status</th>
              <th className="px-4 py-3 font-semibold text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-100">
            {discounts.length === 0 ? (
              <tr>
                <td colSpan={7} className="px-4 py-8 text-center text-gray-500">
                  No discount codes created yet.
                </td>
              </tr>
            ) : (
              discounts.map((item) => {
                const isArchived = Boolean(item.archivedAt);
                return (
                  <tr key={item.id} className="hover:bg-[#faf8f5]">
                    <td className="px-4 py-3 font-mono font-bold text-[#0b131e]">
                      {item.code}
                    </td>
                    <td className="px-4 py-3">
                      <div className="capitalize font-medium text-gray-900">
                        {item.codeType}
                      </div>
                      {item.label && (
                        <div className="text-xs text-gray-500">{item.label}</div>
                      )}
                    </td>
                    <td className="px-4 py-3 font-semibold text-gray-900">
                      {item.discountType === "percent"
                        ? `${item.discountValue}%`
                        : `${item.currency} ${item.discountValue.toLocaleString("en-US")}`}
                    </td>
                    <td className="px-4 py-3 font-mono text-xs text-gray-700">
                      {item.reservedCount} / {item.redeemedCount} /{" "}
                      {item.usageLimit ?? "∞"}
                    </td>
                    <td className="px-4 py-3 text-xs text-gray-600">
                      {item.startsAt ? item.startsAt.slice(0, 10) : "Any"} →{" "}
                      {item.expiresAt ? item.expiresAt.slice(0, 10) : "No expiry"}
                    </td>
                    <td className="px-4 py-3">
                      <span
                        className={`inline-flex rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${
                          isArchived
                            ? "border-slate-300 bg-slate-100 text-slate-700"
                            : item.isActive
                              ? "border-emerald-300 bg-emerald-50 text-emerald-900"
                              : "border-gray-300 bg-gray-100 text-gray-600"
                        }`}
                      >
                        {isArchived ? "Archived" : item.isActive ? "Active" : "Inactive"}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-right">
                      <div className="inline-flex items-center gap-2">
                        {!isArchived && (
                          <>
                            <button
                              type="button"
                              onClick={() => handleToggleActive(item)}
                              className="rounded-lg border border-gray-300 px-2.5 py-1 text-xs font-semibold text-gray-700 hover:border-black"
                            >
                              {item.isActive ? "Deactivate" : "Activate"}
                            </button>
                            <button
                              type="button"
                              onClick={() => handleArchive(item)}
                              className="rounded-lg p-1.5 text-amber-800 hover:bg-amber-50"
                              title="Archive code (preserves history)"
                            >
                              <Archive className="h-4 w-4" aria-hidden="true" />
                            </button>
                          </>
                        )}
                        <button
                          type="button"
                          onClick={() => handleDelete(item)}
                          className="rounded-lg p-1.5 text-red-600 hover:bg-red-50"
                          title="Delete (only allowed if unused)"
                        >
                          <Trash2 className="h-4 w-4" aria-hidden="true" />
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
