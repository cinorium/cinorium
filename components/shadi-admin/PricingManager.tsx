"use client";

import React, { useState } from "react";
import { Plus } from "lucide-react";
import type {
  ShadiMarket,
  ShadiMarketPrice,
  ShadiPackage,
} from "@/lib/shadi/types";
import { COMMON_TIMEZONES, DEFAULT_TIMEZONE } from "@/lib/shadi/timezones";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";

interface PricingManagerProps {
  initialPackages: ShadiPackage[];
  initialMarkets: ShadiMarket[];
  initialPrices: ShadiMarketPrice[];
}

export default function PricingManager({
  initialPackages,
  initialMarkets,
  initialPrices,
}: PricingManagerProps) {
  const [packages, setPackages] = useState<ShadiPackage[]>(initialPackages);
  const [markets, setMarkets] = useState<ShadiMarket[]>(initialMarkets);
  const [prices, setPrices] = useState<ShadiMarketPrice[]>(initialPrices);
  const [notice, setNotice] = useState<{
    type: "ok" | "err";
    text: string;
  } | null>(null);

  // Add new market form state
  const [newCode, setNewCode] = useState("");
  const [newName, setNewName] = useState("");
  const [newCurrency, setNewCurrency] = useState("");
  const [newTimezone, setNewTimezone] = useState(DEFAULT_TIMEZONE);
  const [newExtraPrice, setNewExtraPrice] = useState("");

  const findPrice = (marketId: string, packageId: string) =>
    prices.find((p) => p.marketId === marketId && p.packageId === packageId);

  const savePackage = async (pkg: ShadiPackage) => {
    setNotice(null);
    const res = await fetch("/api/shadi-admin/pricing", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        kind: "package",
        payload: {
          id: pkg.id,
          name: pkg.name,
          description: pkg.description,
          maxEvents: pkg.maxEvents,
          isActive: pkg.isActive,
        },
      }),
    });
    const data = await res.json();
    if (!res.ok || !data.package) {
      setNotice({
        type: "err",
        text: data.error || "Failed to save package.",
      });
      return;
    }
    setPackages((prev) =>
      prev.map((item) => (item.id === pkg.id ? data.package : item))
    );
    setNotice({ type: "ok", text: `Saved package "${data.package.name}".` });
  };

  const saveMarket = async (mkt: ShadiMarket) => {
    setNotice(null);
    const res = await fetch("/api/shadi-admin/pricing", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        kind: "market",
        payload: {
          id: mkt.id,
          marketCode: mkt.marketCode,
          name: mkt.name,
          currency: mkt.currency,
          defaultTimezone: mkt.defaultTimezone,
          extraEventPrice: mkt.extraEventPrice,
          isEnabled: mkt.isEnabled,
        },
      }),
    });
    const data = await res.json();
    if (!res.ok || !data.market) {
      setNotice({
        type: "err",
        text: data.error || "Failed to save market.",
      });
      return;
    }
    setMarkets((prev) =>
      prev.map((item) => (item.id === mkt.id ? data.market : item))
    );
    setNotice({ type: "ok", text: `Saved market "${data.market.name}".` });
  };

  const createMarket = async (e: React.FormEvent) => {
    e.preventDefault();
    setNotice(null);
    const res = await fetch("/api/shadi-admin/pricing", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        kind: "market",
        payload: {
          marketCode: newCode.toUpperCase(),
          name: newName,
          currency: newCurrency.toUpperCase(),
          defaultTimezone: newTimezone,
          extraEventPrice: newExtraPrice === "" ? null : newExtraPrice,
          isEnabled: false,
        },
      }),
    });
    const data = await res.json();
    if (!res.ok || !data.market) {
      setNotice({
        type: "err",
        text: data.error || "Failed to add market.",
      });
      return;
    }
    setMarkets((prev) => [...prev, data.market]);
    setNewCode("");
    setNewName("");
    setNewCurrency("");
    setNewExtraPrice("");
    setNotice({
      type: "ok",
      text: `Added market "${data.market.name}" (disabled until prices are set).`,
    });
  };

  const savePrice = async (
    marketId: string,
    packageId: string,
    priceAmount: number | null,
    isActive: boolean
  ) => {
    setNotice(null);
    const res = await fetch("/api/shadi-admin/pricing", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        kind: "price",
        payload: { marketId, packageId, priceAmount, isActive },
      }),
    });
    const data = await res.json();
    if (!res.ok || !data.price) {
      setNotice({
        type: "err",
        text: data.error || "Failed to save market price.",
      });
      return;
    }
    setPrices((prev) => {
      const exists = prev.some(
        (p) => p.marketId === marketId && p.packageId === packageId
      );
      if (exists) {
        return prev.map((p) =>
          p.marketId === marketId && p.packageId === packageId ? data.price : p
        );
      }
      return [...prev, data.price];
    });
    setNotice({ type: "ok", text: "Market price updated." });
  };

  return (
    <div className="space-y-8">
      {notice && (
        <div
          className={`rounded-xl border px-4 py-2.5 text-xs sm:text-sm font-medium ${
            notice.type === "ok"
              ? "border-emerald-300 bg-emerald-50 text-emerald-900"
              : "border-red-200 bg-red-50 text-red-800"
          }`}
        >
          {notice.text}
        </div>
      )}

      {/* Packages */}
      <section className="space-y-4">
        <div>
          <h2 className="font-heading text-lg font-bold text-[#0b131e]">
            Packages & Feature Limits
          </h2>
          <p className="text-xs text-gray-600">
            Package definitions are stored separately from market-specific
            prices.
          </p>
        </div>

        <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
          {packages.map((pkg) => (
            <div
              key={pkg.id}
              className="rounded-2xl border-2 border-black bg-white p-5 shadow-2xs space-y-3"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="font-mono text-xs uppercase text-amber-800 font-semibold">
                  {pkg.packageKey}
                </span>
                <label className="flex items-center gap-1.5 text-xs text-gray-700">
                  <input
                    type="checkbox"
                    checked={pkg.isActive}
                    onChange={(e) =>
                      setPackages((prev) =>
                        prev.map((item) =>
                          item.id === pkg.id
                            ? { ...item, isActive: e.target.checked }
                            : item
                        )
                      )
                    }
                  />
                  <span>Active</span>
                </label>
              </div>

              <Input
                value={pkg.name}
                onChange={(e) =>
                  setPackages((prev) =>
                    prev.map((item) =>
                      item.id === pkg.id
                        ? { ...item, name: e.target.value }
                        : item
                    )
                  )
                }
                aria-label={`${pkg.packageKey} name`}
              />

              <div>
                <label className="mb-1 block text-[11px] font-semibold uppercase tracking-wider text-gray-500">
                  Max Included Events
                </label>
                <Input
                  type="number"
                  min="1"
                  max="50"
                  value={pkg.maxEvents}
                  onChange={(e) =>
                    setPackages((prev) =>
                      prev.map((item) =>
                        item.id === pkg.id
                          ? { ...item, maxEvents: Number(e.target.value) || 1 }
                          : item
                      )
                    )
                  }
                />
              </div>

              <ul className="space-y-1 text-xs text-gray-600 list-disc pl-4">
                {pkg.features.map((feat) => (
                  <li key={feat}>{feat}</li>
                ))}
              </ul>

              <Button
                type="button"
                variant="dark"
                size="sm"
                className="w-full"
                onClick={() => savePackage(pkg)}
              >
                Save {pkg.name}
              </Button>
            </div>
          ))}
        </div>
      </section>

      {/* Markets & Per-Package Pricing Matrix */}
      <section className="space-y-4">
        <div>
          <h2 className="font-heading text-lg font-bold text-[#0b131e]">
            Markets & Independent Currency Pricing
          </h2>
          <p className="text-xs text-gray-600">
            Configure each market&apos;s prices independently. Blank prices mean
            unapproved — no automatic exchange-rate conversion is performed.
          </p>
        </div>

        <div className="space-y-4">
          {markets.map((mkt) => (
            <div
              key={mkt.id}
              className="rounded-2xl border-2 border-black bg-white p-5 shadow-2xs space-y-4"
            >
              <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between border-b border-gray-100 pb-3">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-mono text-xs font-bold rounded-full border border-black bg-[#ffb703] px-2.5 py-0.5">
                    {mkt.marketCode}
                  </span>
                  <h3 className="font-heading text-base font-bold text-[#0b131e]">
                    {mkt.name} ({mkt.currency})
                  </h3>
                </div>

                <div className="flex flex-wrap items-center gap-3">
                  <label className="flex items-center gap-1.5 text-xs font-semibold text-gray-700">
                    <input
                      type="checkbox"
                      checked={mkt.isEnabled}
                      onChange={(e) =>
                        setMarkets((prev) =>
                          prev.map((item) =>
                            item.id === mkt.id
                              ? { ...item, isEnabled: e.target.checked }
                              : item
                          )
                        )
                      }
                    />
                    <span>Enabled</span>
                  </label>
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => saveMarket(mkt)}
                  >
                    Save Market
                  </Button>
                </div>
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
                <div>
                  <label className="mb-1 block text-[11px] font-semibold uppercase tracking-wider text-gray-500">
                    Extra Event Price ({mkt.currency})
                  </label>
                  <Input
                    type="number"
                    step="0.01"
                    min="0"
                    placeholder="Unset"
                    value={mkt.extraEventPrice ?? ""}
                    onChange={(e) =>
                      setMarkets((prev) =>
                        prev.map((item) =>
                          item.id === mkt.id
                            ? {
                                ...item,
                                extraEventPrice:
                                  e.target.value === ""
                                    ? null
                                    : Number(e.target.value),
                              }
                            : item
                        )
                      )
                    }
                  />
                </div>

                <div className="sm:col-span-1 lg:col-span-3">
                  <label className="mb-1 block text-[11px] font-semibold uppercase tracking-wider text-gray-500">
                    Default Timezone (IANA)
                  </label>
                  <select
                    value={mkt.defaultTimezone}
                    onChange={(e) =>
                      setMarkets((prev) =>
                        prev.map((item) =>
                          item.id === mkt.id
                            ? { ...item, defaultTimezone: e.target.value }
                            : item
                        )
                      )
                    }
                    className="h-12 w-full rounded-2xl border-2 border-gray-200 bg-[#fdfbf7]/60 px-3 text-sm"
                  >
                    {!COMMON_TIMEZONES.some(
                      (tz) => tz.value === mkt.defaultTimezone
                    ) && (
                      <option value={mkt.defaultTimezone}>
                        {mkt.defaultTimezone}
                      </option>
                    )}
                    {COMMON_TIMEZONES.map((tz) => (
                      <option key={tz.value} value={tz.value}>
                        {tz.label}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-3 pt-2">
                {packages.map((pkg) => {
                  const row = findPrice(mkt.id, pkg.id);
                  const currentVal = row?.priceAmount ?? null;
                  const currentActive = row?.isActive ?? false;
                  return (
                    <MarketPriceCell
                      key={`${mkt.id}-${pkg.id}`}
                      label={`${pkg.name} (${mkt.currency})`}
                      initialAmount={currentVal}
                      initialActive={currentActive}
                      onSave={(amount, active) =>
                        savePrice(mkt.id, pkg.id, amount, active)
                      }
                    />
                  );
                })}
              </div>
            </div>
          ))}
        </div>

        {/* Add Market */}
        <form
          onSubmit={createMarket}
          className="rounded-2xl border-2 border-dashed border-gray-300 bg-white p-5 space-y-4"
        >
          <h3 className="font-heading text-base font-bold text-[#0b131e]">
            Add Market
          </h3>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-5">
            <Input
              required
              maxLength={5}
              value={newCode}
              onChange={(e) => setNewCode(e.target.value.toUpperCase())}
              placeholder="Code (e.g. AE)"
            />
            <Input
              required
              value={newName}
              onChange={(e) => setNewName(e.target.value)}
              placeholder="Market name"
            />
            <Input
              required
              maxLength={3}
              value={newCurrency}
              onChange={(e) => setNewCurrency(e.target.value.toUpperCase())}
              placeholder="Currency (e.g. AED)"
            />
            <select
              value={newTimezone}
              onChange={(e) => setNewTimezone(e.target.value)}
              className="h-12 w-full rounded-2xl border-2 border-gray-200 bg-[#fdfbf7]/60 px-3 text-sm"
            >
              {COMMON_TIMEZONES.map((tz) => (
                <option key={tz.value} value={tz.value}>
                  {tz.label}
                </option>
              ))}
            </select>
            <Input
              type="number"
              step="0.01"
              min="0"
              value={newExtraPrice}
              onChange={(e) => setNewExtraPrice(e.target.value)}
              placeholder="Extra event (optional)"
            />
          </div>
          <Button
            type="submit"
            variant="secondary"
            className="gap-1.5 border border-black"
          >
            <Plus className="h-4 w-4" aria-hidden="true" />
            <span>Add Market</span>
          </Button>
        </form>
      </section>
    </div>
  );
}

function MarketPriceCell({
  label,
  initialAmount,
  initialActive,
  onSave,
}: {
  label: string;
  initialAmount: number | null;
  initialActive: boolean;
  onSave: (amount: number | null, active: boolean) => Promise<void>;
}) {
  const [amount, setAmount] = useState(
    initialAmount !== null ? String(initialAmount) : ""
  );
  const [active, setActive] = useState(initialActive);
  const [saving, setSaving] = useState(false);

  const handleSave = async () => {
    setSaving(true);
    try {
      await onSave(amount === "" ? null : Number(amount), active);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="rounded-xl border border-gray-200 bg-[#fdfbf7] p-3 space-y-2">
      <div className="flex items-center justify-between gap-2">
        <span className="text-xs font-semibold text-gray-800">{label}</span>
        <label className="flex items-center gap-1 text-[11px] text-gray-600">
          <input
            type="checkbox"
            checked={active}
            onChange={(e) => setActive(e.target.checked)}
          />
          <span>Active</span>
        </label>
      </div>
      <Input
        type="number"
        step="0.01"
        min="0"
        placeholder="Unapproved (blank)"
        value={amount}
        onChange={(e) => setAmount(e.target.value)}
        className="h-10"
      />
      <Button
        type="button"
        variant="dark"
        size="xs"
        disabled={saving}
        onClick={handleSave}
        className="w-full"
      >
        {saving ? "Saving..." : "Save Price"}
      </Button>
    </div>
  );
}
