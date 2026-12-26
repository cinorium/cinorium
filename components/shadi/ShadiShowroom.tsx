"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import {
  Droplets,
  Maximize2,
  MessageCircle,
  ShoppingBag,
  X,
} from "lucide-react";
import type { ShadiMarket, ShadiMarketPrice, ShadiPackage, ShadiThemeConfig } from "@/lib/shadi/types";
import { CLASSIC_THEME_LIST, resolveShadiTheme } from "@/lib/shadi/themes";
import {
  DEMO_EVENTS,
  DEMO_INVITATION,
  ESSENTIAL_SHOWROOM_EVENTS,
  ESSENTIAL_SHOWROOM_INVITATION,
  SIGNATURE_SHOWROOM_EVENTS,
  SIGNATURE_SHOWROOM_INVITATION,
} from "@/lib/shadi/demo";
import { buildCinoriumInvitationCtaUrl } from "@/lib/shadi/whatsapp";
import InvitationRenderer from "./InvitationRenderer";
import ShadiOrderForm from "./ShadiOrderForm";

interface ShadiShowroomProps {
  packages: ShadiPackage[];
  markets: ShadiMarket[];
  prices: ShadiMarketPrice[];
  suggestedMarketCode?: string;
}

type TierKey = "essential" | "classic" | "signature";

const TIER_ORDER: TierKey[] = ["signature", "classic", "essential"];

function formatCompactPrice(price: number): string {
  if (price >= 1000) {
    const k = price / 1000;
    return `${Number.isInteger(k) ? k : Number(k.toFixed(1))}K`;
  }
  return price.toLocaleString("en-US");
}

function isLightBackground(color: string): boolean {
  const hex = color.trim().replace("#", "");
  if (!/^[0-9a-fA-F]{3}$|^[0-9a-fA-F]{6}$/.test(hex)) return false;
  const full =
    hex.length === 3
      ? hex
          .split("")
          .map((c) => c + c)
          .join("")
      : hex;
  const r = parseInt(full.slice(0, 2), 16);
  const g = parseInt(full.slice(2, 4), 16);
  const b = parseInt(full.slice(4, 6), 16);
  const luminance = (0.299 * r + 0.587 * g + 0.114 * b) / 255;
  return luminance > 0.6;
}

const SIGNATURE_PALETTES: Array<{
  id: string;
  label: string;
  config: ShadiThemeConfig;
}> = [
  {
    id: "midnight-gold",
    label: "Midnight & Gold",
    config: {
      primaryColor: "#d9b95b",
      accentColor: "#edd487",
      backgroundColor: "#0e1726",
      surfaceColor: "rgba(217, 185, 91, 0.08)",
      textColor: "#f6f1e3",
      mutedTextColor: "#b8c0ce",
      borderColor: "rgba(217, 185, 91, 0.34)",
      buttonTextColor: "#0e1726",
    },
  },
  {
    id: "emerald-champagne",
    label: "Emerald & Champagne",
    config: {
      primaryColor: "#e6c79c",
      accentColor: "#f2dcc0",
      backgroundColor: "#0c2e24",
      surfaceColor: "rgba(230, 199, 156, 0.09)",
      textColor: "#faf4ea",
      mutedTextColor: "#b9cfc6",
      borderColor: "rgba(230, 199, 156, 0.34)",
      buttonTextColor: "#0c2e24",
    },
  },
  {
    id: "ivory-sage",
    label: "Ivory & Sage",
    config: {
      primaryColor: "#3f5947",
      accentColor: "#6e8573",
      backgroundColor: "#f8f6f0",
      surfaceColor: "rgba(63, 89, 71, 0.06)",
      textColor: "#1f2a22",
      mutedTextColor: "#536156",
      borderColor: "rgba(63, 89, 71, 0.24)",
      buttonTextColor: "#faf8f3",
    },
  },
  {
    id: "rosewood-blush",
    label: "Rosewood & Blush",
    config: {
      primaryColor: "#7d2e42",
      accentColor: "#b86b7a",
      backgroundColor: "#fcf4f3",
      surfaceColor: "rgba(125, 46, 66, 0.06)",
      textColor: "#361a22",
      mutedTextColor: "#6d4852",
      borderColor: "rgba(125, 46, 66, 0.24)",
      buttonTextColor: "#fff8f7",
    },
  },
];

export default function ShadiShowroom({
  packages,
  markets,
  prices,
  suggestedMarketCode,
}: ShadiShowroomProps) {
  const [mobileTier, setMobileTier] = useState<TierKey>("classic");
  const [expandedTier, setExpandedTier] = useState<TierKey | null>(null);
  const [showOrderModal, setShowOrderModal] = useState(false);
  const [classicTheme, setClassicTheme] = useState<string>("floral");
  const [sigPaletteId, setSigPaletteId] = useState<string>("ivory-sage");
  const [sigFont, setSigFont] = useState<"serif" | "sans">("serif");

  useEffect(() => {
    if (!expandedTier && !showOrderModal) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setExpandedTier(null);
        setShowOrderModal(false);
      }
    };
    document.body.style.overflow = "hidden";
    window.addEventListener("keydown", onKeyDown);
    return () => {
      document.body.style.overflow = "";
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [expandedTier, showOrderModal]);

  const pkMarket = markets.find((m) => m.marketCode === "PK");

  const getTierMeta = (key: TierKey) => {
    const pkg = packages.find((p) => p.packageKey === key);
    const pkPrice =
      pkMarket && pkg
        ? prices.find(
            (pr) =>
              pr.marketId === pkMarket.id &&
              pr.packageId === pkg.id &&
              pr.isActive
          )?.priceAmount ?? null
        : null;
    const fallbackPrice =
      key === "essential" ? 1200 : key === "classic" ? 1800 : 3000;
    const fallbackEvents = key === "essential" ? 1 : key === "classic" ? 3 : 5;
    return {
      name:
        pkg?.name ??
        (key === "essential"
          ? "Essential"
          : key === "classic"
            ? "Classic"
            : "Signature"),
      price: pkPrice ?? fallbackPrice,
      maxEvents: pkg?.maxEvents ?? fallbackEvents,
    };
  };

  const activeSigPalette =
    SIGNATURE_PALETTES.find((p) => p.id === sigPaletteId) ??
    SIGNATURE_PALETTES[0];

  const getInvitationData = (tier: TierKey) => {
    if (tier === "essential") {
      return {
        invitation: ESSENTIAL_SHOWROOM_INVITATION,
        events: ESSENTIAL_SHOWROOM_EVENTS,
      };
    }
    if (tier === "classic") {
      return {
        invitation: { ...DEMO_INVITATION, themeKey: classicTheme },
        events: DEMO_EVENTS,
      };
    }
    return {
      invitation: {
        ...SIGNATURE_SHOWROOM_INVITATION,
        themeConfig: {
          ...activeSigPalette.config,
          headingFont: sigFont,
        },
      },
      events: SIGNATURE_SHOWROOM_EVENTS,
    };
  };

  const renderShowroomCard = (tier: TierKey) => {
    const meta = getTierMeta(tier);
    const data = getInvitationData(tier);

    return (
      <div
        key={tier}
        className="flex flex-col gap-3"
      >
        {/* Minimal Meta Header */}
        <div className="flex items-end justify-between gap-2 px-1">
          <div>
            <h2 className="text-lg font-semibold text-[#18201b]">
              {meta.name}
            </h2>
            <p className="text-xs text-[#59635c]">
              PKR {meta.price.toLocaleString("en-US")} ·{" "}
              {meta.maxEvents === 1
                ? "1 event"
                : `Up to ${meta.maxEvents} events`}
            </p>
          </div>

          <button
            type="button"
            onClick={() => setExpandedTier(tier)}
            className="inline-flex shrink-0 items-center gap-1.5 rounded-full border border-[#18201b]/20 bg-white px-3.5 py-1.5 text-xs font-medium text-[#18201b] transition-colors hover:border-[#18201b] hover:bg-[#18201b] hover:text-white cursor-pointer"
          >
            <Maximize2 className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Expand</span>
          </button>
        </div>

        {/* Consistent fixed-height selector slot so all three headings & previews align vertically */}
        <div className="hidden lg:flex h-10 items-center">
          {tier === "classic" ? (
            <div className="flex w-full items-center gap-1 rounded-full border border-[#18201b]/15 bg-white p-1">
              {CLASSIC_THEME_LIST.map((t) => {
                const active = classicTheme === t.key;
                return (
                  <button
                    key={t.key}
                    type="button"
                    onClick={() => setClassicTheme(t.key)}
                    className={`flex-1 rounded-full px-2 py-1.5 text-[11px] font-medium transition-colors whitespace-nowrap cursor-pointer ${
                      active
                        ? "bg-[#10251e] text-[#fbf3d5]"
                        : "text-[#59635c] hover:text-[#18201b]"
                    }`}
                  >
                    {t.shortLabel}
                  </button>
                );
              })}
            </div>
          ) : (
            <p className="px-1 text-[11px] text-[#59635c]">
              {tier === "essential"
                ? "Fixed Signature Green design"
                : "Curated custom palettes & typography"}
            </p>
          )}
        </div>

        {/* Mobile-only Classic theme switcher */}
        {tier === "classic" && (
          <div className="flex lg:hidden items-center gap-1 rounded-full border border-[#18201b]/15 bg-white p-1">
            {CLASSIC_THEME_LIST.map((t) => {
              const active = classicTheme === t.key;
              return (
                <button
                  key={t.key}
                  type="button"
                  onClick={() => setClassicTheme(t.key)}
                  className={`flex-1 rounded-full px-2 py-1.5 text-[11px] font-medium transition-colors whitespace-nowrap cursor-pointer ${
                    active
                      ? "bg-[#10251e] text-[#fbf3d5]"
                      : "text-[#59635c] hover:text-[#18201b]"
                  }`}
                >
                  {t.shortLabel}
                </button>
              );
            })}
          </div>
        )}

        {/* Genuine Live Invitation Preview (aspect-ratio preserved, never stretched) */}
        <div
          onClick={() => setExpandedTier(tier)}
          role="button"
          tabIndex={0}
          onKeyDown={(e) => {
            if (e.key === "Enter" || e.key === " ") {
              e.preventDefault();
              setExpandedTier(tier);
            }
          }}
          aria-label={`Expand ${meta.name} invitation preview`}
          className="cursor-pointer transition-transform duration-200 hover:-translate-y-0.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#10251e] focus-visible:ring-offset-2 rounded-[32px]"
        >
          <div className="pointer-events-none">
            <InvitationRenderer
              invitation={data.invitation}
              events={data.events}
              embedded
              compact
            />
          </div>
        </div>
      </div>
    );
  };

  const expandedData = expandedTier ? getInvitationData(expandedTier) : null;
  const expandedMeta = expandedTier ? getTierMeta(expandedTier) : null;
  const directWhatsappUrl = buildCinoriumInvitationCtaUrl();

  const activeTier = expandedTier ?? mobileTier;
  const mobileData = getInvitationData(mobileTier);
  const mobileTheme = resolveShadiTheme(
    mobileData.invitation.themeKey,
    mobileData.invitation.themeConfig
  );
  const isLightMobileTheme = isLightBackground(mobileTheme.background);
  const mobileRailBg = isLightMobileTheme
    ? "rgba(255, 255, 255, 0.72)"
    : "rgba(12, 22, 18, 0.68)";
  const mobileRailBorder = isLightMobileTheme
    ? "rgba(24, 32, 27, 0.16)"
    : "rgba(255, 255, 255, 0.18)";
  const mobileRailText = mobileTheme.text;
  const mobileRailMuted = mobileTheme.mutedText;
  const mobileRailActiveBg = mobileTheme.buttonBg;
  const mobileRailActiveText = mobileTheme.buttonText;
  const showFloatingRails = !expandedTier && !showOrderModal;

  return (
    <div className="lg:space-y-6">
      {/* Desktop: 3 actual invitations side by side (100% preserved) */}
      <div className="hidden lg:grid lg:grid-cols-3 lg:gap-8 lg:items-start">
        {renderShowroomCard("essential")}
        {renderShowroomCard("classic")}
        {renderShowroomCard("signature")}
      </div>

      {/* Mobile: Product-first full-viewport framed invitation demo */}
      <div
        className="relative flex h-[100dvh] w-full flex-col items-center justify-center overflow-hidden p-3 lg:hidden"
        style={{ backgroundColor: mobileTheme.outerBackground }}
      >
        {/* Subtle Classic sub-theme switcher floating near top ONLY on Classic */}
        {mobileTier === "classic" && showFloatingRails && (
          <div
            className="absolute top-4 left-1/2 -translate-x-1/2 z-30 flex items-center gap-1 rounded-full border p-1 shadow-lg backdrop-blur-md"
            style={{
              backgroundColor: mobileRailBg,
              borderColor: mobileRailBorder,
            }}
          >
            {CLASSIC_THEME_LIST.map((t) => {
              const active = classicTheme === t.key;
              return (
                <button
                  key={t.key}
                  type="button"
                  onClick={() => setClassicTheme(t.key)}
                  className="rounded-full px-2.5 py-1 text-[10px] font-semibold whitespace-nowrap transition-colors cursor-pointer"
                  style={{
                    backgroundColor: active ? mobileRailActiveBg : "transparent",
                    color: active ? mobileRailActiveText : mobileRailText,
                  }}
                >
                  {t.shortLabel}
                </button>
              );
            })}
          </div>
        )}

        <div className="h-full w-full max-w-[480px]">
          <InvitationRenderer
            invitation={mobileData.invitation}
            events={mobileData.events}
            embedded
            frameHeightClass="h-full"
          />
        </div>
      </div>

      {/* Extra event note (desktop only; mobile keeps full viewport for invitation) */}
      <p className="hidden lg:block text-center text-xs text-[#59635c]">
        Additional events: PKR{" "}
        {(pkMarket?.extraEventPrice ?? 300).toLocaleString("en-US")} per extra
        event. Prefer to chat directly?{" "}
        <a
          href={directWhatsappUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="font-semibold text-[#10251e] underline underline-offset-4"
        >
          Message on WhatsApp
        </a>
      </p>

      {/* Showroom-only Floating Left Control Rail (Desktop) */}
      {showFloatingRails && (
        <aside
          aria-label="Package selection and order controls"
          className="hidden xl:flex fixed left-3 top-1/2 -translate-y-1/2 z-30 flex-col gap-1.5 rounded-2xl border border-[#d4af37]/30 bg-[#10251e]/92 p-1.5 text-[#fbf3d5] shadow-xl backdrop-blur-md"
        >
          {TIER_ORDER.map((tier) => {
            const meta = getTierMeta(tier);
            const active = activeTier === tier;
            return (
              <button
                key={tier}
                type="button"
                onClick={() => {
                  setMobileTier(tier);
                  setExpandedTier(tier);
                }}
                className={`flex flex-col items-center rounded-xl px-2.5 py-2 text-center transition-colors cursor-pointer ${
                  active
                    ? "bg-[#d4af37] text-[#0f221b]"
                    : "text-[#fbf3d5]/85 hover:bg-white/10 hover:text-white"
                }`}
              >
                <span className="text-[11px] font-semibold leading-tight">
                  {meta.name}
                </span>
                <span
                  className={`mt-0.5 text-[10px] leading-tight ${
                    active ? "text-[#0f221b]/80 font-medium" : "text-[#d4c49c]"
                  }`}
                >
                  {formatCompactPrice(meta.price)}
                </span>
              </button>
            );
          })}

          <div className="my-0.5 h-px w-full bg-white/15" aria-hidden="true" />

          <a
            href="#request-invitation"
            className="flex flex-col items-center gap-0.5 rounded-xl px-2.5 py-2 text-[10px] font-medium text-[#fbf3d5]/90 transition-colors hover:bg-white/10 hover:text-white"
          >
            <ShoppingBag className="h-3.5 w-3.5 text-[#d4af37]" aria-hidden="true" />
            <span>Order</span>
          </a>

          <a
            href={directWhatsappUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="flex flex-col items-center gap-0.5 rounded-xl bg-white/10 px-2.5 py-2 text-[10px] font-medium text-[#fbf3d5] transition-colors hover:bg-[#d4af37] hover:text-[#0f221b]"
          >
            <MessageCircle className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Chat</span>
          </a>
        </aside>
      )}

      {/* Showroom-only Floating Right Navigation Rail (Desktop) */}
      {showFloatingRails && (
        <nav
          aria-label="Manahil and Cinorium navigation"
          className="hidden xl:flex fixed right-3 top-1/2 -translate-y-1/2 z-30 flex-col gap-1.5 rounded-2xl border border-[#d4af37]/30 bg-[#10251e]/92 p-1.5 text-[#fbf3d5] shadow-xl backdrop-blur-md"
        >
          <Link
            href="/manahil"
            className="rounded-xl px-3 py-2 text-center text-[11px] font-semibold text-[#fbf3d5] transition-colors hover:bg-white/10"
          >
            Manahil
          </Link>
          <div className="h-px w-full bg-white/15" aria-hidden="true" />
          <a
            href="https://www.cinorium.com"
            target="_blank"
            rel="noopener noreferrer"
            className="rounded-xl px-3 py-2 text-center text-[11px] font-medium text-[#d4c49c] transition-colors hover:bg-white/10 hover:text-[#fbf3d5]"
          >
            Cinorium
          </a>
        </nav>
      )}

      {/* Mobile Floating Left Vertical Rail (centered, theme-adaptive glass) */}
      {showFloatingRails && (
        <aside
          aria-label="Mobile package and order controls"
          className="lg:hidden fixed left-2.5 top-1/2 -translate-y-1/2 z-40 flex flex-col items-start gap-1.5"
        >
          <div
            className="flex flex-col items-center gap-1 rounded-2xl border p-1 shadow-xl backdrop-blur-md transition-colors duration-300"
            style={{
              backgroundColor: mobileRailBg,
              borderColor: mobileRailBorder,
            }}
          >
            {TIER_ORDER.map((tier) => {
              const meta = getTierMeta(tier);
              const active = mobileTier === tier;
              return (
                <div key={tier} className="relative flex items-center">
                  <button
                    type="button"
                    onClick={() => setMobileTier(tier)}
                    aria-label={`${meta.name} package — PKR ${meta.price.toLocaleString("en-US")}`}
                    aria-pressed={active}
                    className="flex h-10 w-10 items-center justify-center rounded-xl text-[11px] font-bold tracking-tight transition-all cursor-pointer"
                    style={{
                      backgroundColor: active ? mobileRailActiveBg : "transparent",
                      color: active ? mobileRailActiveText : mobileRailText,
                    }}
                  >
                    {formatCompactPrice(meta.price)}
                  </button>
                  {active && (
                    <span
                      className="pointer-events-none absolute left-full ml-1.5 whitespace-nowrap rounded-lg border px-2 py-1 text-[10px] font-semibold shadow-md backdrop-blur-md transition-all"
                      style={{
                        backgroundColor: mobileRailBg,
                        borderColor: mobileRailBorder,
                        color: mobileRailText,
                      }}
                    >
                      {meta.name}
                    </span>
                  )}
                </div>
              );
            })}

            <div
              className="my-0.5 h-px w-6"
              style={{ backgroundColor: mobileRailBorder }}
              aria-hidden="true"
            />

            <a
              href={directWhatsappUrl}
              target="_blank"
              rel="noopener noreferrer"
              aria-label="Chat on WhatsApp"
              className="flex h-10 w-10 items-center justify-center rounded-xl transition-opacity hover:opacity-80"
              style={{ color: mobileTheme.primary }}
            >
              <MessageCircle className="h-[18px] w-[18px]" aria-hidden="true" />
            </a>

            <button
              type="button"
              onClick={() => setShowOrderModal(true)}
              aria-label={`Order ${getTierMeta(mobileTier).name} invitation`}
              className="flex h-10 w-10 items-center justify-center rounded-xl transition-opacity hover:opacity-80 cursor-pointer"
              style={{ color: mobileRailText }}
            >
              <ShoppingBag className="h-[18px] w-[18px]" aria-hidden="true" />
            </button>
          </div>
        </aside>
      )}

      {/* Mobile Floating Right Vertical Rail (Manahil spring icon + Cinorium favicon) */}
      {showFloatingRails && (
        <nav
          aria-label="Mobile brand navigation"
          className="lg:hidden fixed right-2.5 top-1/2 -translate-y-1/2 z-40 flex flex-col items-center gap-1 rounded-2xl border p-1 shadow-xl backdrop-blur-md transition-colors duration-300"
          style={{
            backgroundColor: mobileRailBg,
            borderColor: mobileRailBorder,
          }}
        >
          <Link
            href="/manahil"
            aria-label="Manahil products"
            title="Manahil"
            className="flex h-10 w-10 items-center justify-center rounded-xl transition-opacity hover:opacity-80"
            style={{ color: mobileTheme.primary }}
          >
            <Droplets className="h-[19px] w-[19px]" aria-hidden="true" />
          </Link>

          <div
            className="my-0.5 h-px w-6"
            style={{ backgroundColor: mobileRailBorder }}
            aria-hidden="true"
          />

          <a
            href="https://www.cinorium.com"
            target="_blank"
            rel="noopener noreferrer"
            aria-label="Cinorium website"
            title="Cinorium"
            className="flex h-10 w-10 items-center justify-center rounded-xl transition-opacity hover:opacity-80"
            style={{ color: mobileRailMuted }}
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src="/favicon.ico"
              alt="Cinorium"
              className="h-5 w-5 rounded-sm object-contain"
            />
          </a>
        </nav>
      )}

      {/* Overlay Order Form Modal (reuses existing ShadiOrderForm; rails hidden while open) */}
      {showOrderModal && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Request Your Invitation"
          className="fixed inset-0 z-50 flex flex-col bg-black/75 backdrop-blur-sm"
          onClick={() => setShowOrderModal(false)}
        >
          <div
            className="flex shrink-0 items-center justify-between gap-3 border-b border-black/10 bg-[#f4f1ea] px-4 py-3 text-[#10251e]"
            onClick={(e) => e.stopPropagation()}
          >
            <div>
              <p className="text-sm font-semibold">Request Your Invitation</p>
              <p className="text-[11px] text-[#59635c]">
                {getTierMeta(mobileTier).name} preselected — adjustable below
              </p>
            </div>
            <button
              type="button"
              onClick={() => setShowOrderModal(false)}
              aria-label="Close order form"
              className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-black/15 bg-white text-[#10251e] hover:bg-gray-100 cursor-pointer"
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>
          <div
            className="flex-1 overflow-y-auto overscroll-contain bg-[#f4f1ea] px-4 py-5"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="mx-auto max-w-2xl pb-8">
              <ShadiOrderForm
                key={mobileTier}
                packages={packages}
                markets={markets}
                prices={prices}
                suggestedMarketCode={suggestedMarketCode}
                initialPackageKey={mobileTier}
              />
            </div>
          </div>
        </div>
      )}

      {/* Focused Full-Screen / Large Expand Preview Modal */}
      {expandedTier && expandedData && expandedMeta && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={`${expandedMeta.name} Invitation Preview`}
          className="fixed inset-0 z-50 flex flex-col bg-black/75 backdrop-blur-sm"
          onClick={() => setExpandedTier(null)}
        >
          {/* Modal Top Bar */}
          <div
            className="flex shrink-0 items-center justify-between gap-3 border-b border-white/15 bg-[#0f1713]/95 px-4 py-3 text-white sm:px-6"
            onClick={(e) => e.stopPropagation()}
          >
            <div>
              <p className="text-sm font-semibold">{expandedMeta.name}</p>
              <p className="text-[11px] text-white/70">
                PKR {expandedMeta.price.toLocaleString("en-US")} ·{" "}
                {expandedMeta.maxEvents === 1
                  ? "1 event"
                  : `Up to ${expandedMeta.maxEvents} events`}
              </p>
            </div>
            <button
              type="button"
              onClick={() => setExpandedTier(null)}
              aria-label="Close preview"
              className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-white/25 text-white hover:bg-white/10 cursor-pointer"
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>

          {/* Modal Body: invitation + package-specific options only */}
          <div
            className="flex-1 overflow-y-auto px-4 py-6 sm:px-6 sm:py-8"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="mx-auto flex max-w-5xl flex-col items-center gap-6 lg:flex-row lg:items-start lg:justify-center lg:gap-10">
              <div className="w-full max-w-[480px]">
                <InvitationRenderer
                  invitation={expandedData.invitation}
                  events={expandedData.events}
                  embedded
                />
              </div>

              {/* Options Panel: ONLY shown for Classic & Signature (Essential has none) */}
              {expandedTier !== "essential" && (
                <aside className="w-full max-w-[480px] rounded-2xl border border-white/15 bg-[#121c17] p-5 text-white space-y-5 lg:sticky lg:top-4 lg:max-w-[300px]">
                  {expandedTier === "classic" && (
                    <div className="space-y-3">
                      <p className="text-xs font-semibold uppercase tracking-wider text-white/75">
                        Classic Themes
                      </p>
                      <div className="space-y-2">
                        {CLASSIC_THEME_LIST.map((t) => {
                          const active = classicTheme === t.key;
                          return (
                            <button
                              key={t.key}
                              type="button"
                              onClick={() => setClassicTheme(t.key)}
                              className={`w-full rounded-xl border px-3.5 py-2.5 text-left transition-colors cursor-pointer ${
                                active
                                  ? "border-[#d4af37] bg-white/10 text-white"
                                  : "border-white/15 text-white/75 hover:border-white/40"
                              }`}
                            >
                              <div className="flex items-center justify-between gap-2">
                                <span className="text-xs font-semibold">
                                  {t.name}
                                </span>
                                <span
                                  className="h-3.5 w-3.5 rounded-full border border-white/30"
                                  style={{ backgroundColor: t.background }}
                                  aria-hidden="true"
                                />
                              </div>
                              <p className="mt-0.5 text-[11px] text-white/60">
                                {t.tagline}
                              </p>
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  )}

                  {expandedTier === "signature" && (
                    <div className="space-y-5">
                      <div className="space-y-2.5">
                        <p className="text-xs font-semibold uppercase tracking-wider text-white/75">
                          Curated Palette
                        </p>
                        <div className="space-y-2">
                          {SIGNATURE_PALETTES.map((pal) => {
                            const active = sigPaletteId === pal.id;
                            return (
                              <button
                                key={pal.id}
                                type="button"
                                onClick={() => setSigPaletteId(pal.id)}
                                className={`flex w-full items-center justify-between rounded-xl border px-3 py-2 text-xs transition-colors cursor-pointer ${
                                  active
                                    ? "border-[#d4af37] bg-white/10 text-white font-semibold"
                                    : "border-white/15 text-white/75 hover:border-white/40"
                                }`}
                              >
                                <span>{pal.label}</span>
                                <span className="flex items-center gap-1">
                                  <span
                                    className="h-3.5 w-3.5 rounded-full border border-white/30"
                                    style={{
                                      backgroundColor:
                                        pal.config.backgroundColor,
                                    }}
                                  />
                                  <span
                                    className="h-3.5 w-3.5 rounded-full border border-white/30"
                                    style={{
                                      backgroundColor: pal.config.primaryColor,
                                    }}
                                  />
                                </span>
                              </button>
                            );
                          })}
                        </div>
                      </div>

                      <div className="space-y-2">
                        <p className="text-xs font-semibold uppercase tracking-wider text-white/75">
                          Typography
                        </p>
                        <div className="grid grid-cols-2 gap-2">
                          {(["serif", "sans"] as const).map((font) => (
                            <button
                              key={font}
                              type="button"
                              onClick={() => setSigFont(font)}
                              className={`rounded-xl border px-3 py-2 text-xs font-medium capitalize transition-colors cursor-pointer ${
                                sigFont === font
                                  ? "border-[#d4af37] bg-white/10 text-white"
                                  : "border-white/15 text-white/75 hover:border-white/40"
                              }`}
                            >
                              {font === "serif" ? "Editorial Serif" : "Clean Sans"}
                            </button>
                          ))}
                        </div>
                      </div>
                    </div>
                  )}

                  <a
                    href={directWhatsappUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-[#d4af37] px-4 py-2.5 text-xs font-semibold text-[#0f221b] transition-opacity hover:opacity-90"
                  >
                    <MessageCircle className="h-4 w-4" aria-hidden="true" />
                    <span>Request on WhatsApp</span>
                  </a>
                </aside>
              )}
            </div>

            {expandedTier === "essential" && (
              <div className="mt-6 text-center">
                <a
                  href={directWhatsappUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center justify-center gap-2 rounded-full bg-[#d8b46c] px-6 py-2.5 text-xs font-semibold text-[#0f241c] transition-opacity hover:opacity-90"
                >
                  <MessageCircle className="h-4 w-4" aria-hidden="true" />
                  <span>Request Essential on WhatsApp</span>
                </a>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
