import type { Metadata } from "next";
import Link from "next/link";
import { headers } from "next/headers";
import { ArrowLeft, MessageCircle } from "lucide-react";
import { getPublicPricingCatalog } from "@/lib/shadi/public-queries";
import { buildCinoriumInvitationCtaUrl } from "@/lib/shadi/whatsapp";
import ShadiShowroom from "@/components/shadi/ShadiShowroom";
import ShadiOrderForm from "@/components/shadi/ShadiOrderForm";

export const metadata: Metadata = {
  title: { absolute: "Digital Wedding Invitations | Manahil by Cinorium" },
  description:
    "Explore Essential, Classic, and Signature interactive Digital Wedding Invitations shared via WhatsApp. Preview Royal Gold, Minimal, Floral, and custom designs.",
  alternates: {
    canonical: "/manahil/digital-wedding-invitations",
  },
  openGraph: {
    title: "Digital Wedding Invitations | Manahil",
    description:
      "Interactive Digital Wedding Invitations shared through WhatsApp with live countdown, maps, calendar downloads, WhatsApp RSVP, and QR codes.",
    url: "https://www.cinorium.com/manahil/digital-wedding-invitations",
    type: "website",
  },
};

export default async function DigitalWeddingInvitationsPage() {
  const catalog = await getPublicPricingCatalog();
  const hdrs = await headers();
  const geoCountry = hdrs.get("x-vercel-ip-country")?.toUpperCase() || undefined;
  const whatsappCta = buildCinoriumInvitationCtaUrl();

  return (
    <div id="main-content" className="min-h-[100dvh] w-full bg-[#f4f1ea] text-[#18201b]">
      {/* Compact Manahil product breadcrumb header (desktop only; mobile is product-first) */}
      <header className="hidden lg:block sticky top-0 z-40 border-b border-[#18201b]/10 bg-[#f4f1ea]/95 backdrop-blur-sm">
        <div className="mx-auto flex h-14 max-w-7xl items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
          <div className="flex items-center gap-2.5 min-w-0">
            <Link
              href="/manahil"
              className="shrink-0 text-sm font-semibold tracking-wide text-[#10251e] hover:underline underline-offset-4"
            >
              Manahil
            </Link>
            <span className="text-[#18201b]/25" aria-hidden="true">
              /
            </span>
            <span className="truncate text-sm text-[#59635c]">
              Digital Wedding Invitations
            </span>
          </div>

          <Link
            href="/"
            className="inline-flex shrink-0 items-center gap-1.5 text-xs font-medium text-[#59635c] transition-colors hover:text-[#10251e]"
          >
            <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Cinorium</span>
          </Link>
        </div>
      </header>

      <main className="mx-auto max-w-7xl p-0 lg:px-8 lg:py-10 lg:space-y-16">
        {/* Product Showroom immediately visible above the fold */}
        <section aria-label="Digital Wedding Invitations showroom" className="lg:space-y-6">
          <div className="hidden lg:flex lg:flex-row lg:items-end lg:justify-between gap-3">
            <div>
              <h1 className="text-2xl sm:text-3xl font-semibold tracking-tight text-[#10251e]">
                Digital Wedding Invitations
              </h1>
              <p className="mt-1 text-sm text-[#59635c]">
                Preview real designs below. Tap Expand to inspect any invitation
                in full view.
              </p>
            </div>
            <a
              href={whatsappCta}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex w-fit items-center gap-2 rounded-full bg-[#10251e] px-5 py-2.5 text-xs font-semibold text-[#fbf3d5] transition-opacity hover:opacity-90"
            >
              <MessageCircle className="h-4 w-4" aria-hidden="true" />
              <span>Order on WhatsApp</span>
            </a>
          </div>

          <ShadiShowroom
            packages={catalog.packages}
            markets={catalog.markets}
            prices={catalog.prices}
            suggestedMarketCode={geoCountry}
          />
        </section>

        {/* Optional Inquiry Form below the showroom (desktop only; mobile opens it as an overlay) */}
        <section
          id="request-invitation"
          className="hidden lg:block mx-auto max-w-3xl space-y-5 border-t border-[#18201b]/10 pt-12 scroll-mt-20"
        >
          <div className="text-center space-y-1.5">
            <h2 className="text-xl sm:text-2xl font-semibold tracking-tight text-[#10251e]">
              Request Your Invitation
            </h2>
            <p className="text-sm text-[#59635c]">
              Optional — submit your details for a saved inquiry code, or message
              us directly on WhatsApp above.
            </p>
          </div>

          <ShadiOrderForm
            packages={catalog.packages}
            markets={catalog.markets}
            prices={catalog.prices}
            suggestedMarketCode={geoCountry}
          />
        </section>
      </main>

      <footer className="hidden lg:block border-t border-[#18201b]/10 px-4 py-8 text-center text-xs text-[#59635c]">
        <span>Digital Wedding Invitations · </span>
        <Link
          href="/manahil"
          className="font-medium text-[#10251e] underline underline-offset-4"
        >
          Manahil
        </Link>
        <span> by </span>
        <Link
          href="/"
          className="font-medium text-[#10251e] underline underline-offset-4"
        >
          Cinorium
        </Link>
      </footer>
    </div>
  );
}
