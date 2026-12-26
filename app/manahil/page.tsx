import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeft, ArrowRight, HeartHandshake } from "lucide-react";

export const metadata: Metadata = {
  title: { absolute: "Manahil — Digital Products by Cinorium" },
  description:
    "Explore Manahil, a family of thoughtfully crafted digital products by Cinorium, starting with Digital Wedding Invitations.",
  alternates: {
    canonical: "/manahil",
  },
  openGraph: {
    title: "Manahil — Digital Products by Cinorium",
    description:
      "Explore Manahil, a family of thoughtfully crafted digital products by Cinorium, starting with Digital Wedding Invitations.",
    url: "https://www.cinorium.com/manahil",
    type: "website",
  },
};

const MANAHIL_PRODUCTS = [
  {
    id: "digital-wedding-invitations",
    title: "Digital Wedding Invitations",
    description:
      "Interactive, mobile-first invitations with distinct themes, event-specific maps, calendar downloads, countdowns, and WhatsApp RSVP.",
    href: "/manahil/digital-wedding-invitations",
    category: "Events & Celebrations",
  },
];

export default function ManahilPage() {
  return (
    <div
      id="main-content"
      className="flex min-h-screen w-full flex-col bg-[#f4f1ea] text-[#18201b]"
    >
      {/* Compact Manahil Header */}
      <header className="sticky top-0 z-40 border-b border-[#18201b]/10 bg-[#f4f1ea]/95 backdrop-blur-sm">
        <div className="mx-auto flex h-14 max-w-6xl items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
          <Link
            href="/manahil"
            className="text-sm font-semibold tracking-wide text-[#10251e]"
          >
            Manahil
          </Link>

          <Link
            href="/"
            className="inline-flex shrink-0 items-center gap-1.5 text-xs font-medium text-[#59635c] transition-colors hover:text-[#10251e]"
          >
            <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Cinorium</span>
          </Link>
        </div>
      </header>

      <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-12 sm:px-6 sm:py-16 lg:px-8">
        <div className="max-w-2xl space-y-3">
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-[#59635c]">
            Manahil by Cinorium
          </p>
          <h1 className="text-3xl font-semibold tracking-tight text-[#10251e] sm:text-4xl">
            Digital Products
          </h1>
          <p className="text-sm leading-relaxed text-[#59635c] sm:text-base">
            Focused, beautifully crafted digital products built by Cinorium.
            Select a product below to explore its live experience.
          </p>
        </div>

        {/* Product Cards Grid — add future Manahil products to MANAHIL_PRODUCTS */}
        <section
          aria-label="Manahil products"
          className="mt-10 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3"
        >
          {MANAHIL_PRODUCTS.map((product) => (
            <Link
              key={product.id}
              href={product.href}
              className="group flex flex-col justify-between rounded-3xl border border-[#18201b]/15 bg-white p-6 shadow-xs transition-all hover:-translate-y-0.5 hover:border-[#10251e] hover:shadow-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#10251e] focus-visible:ring-offset-2"
            >
              <div className="space-y-4">
                <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-[#10251e] text-[#d4af37]">
                  <HeartHandshake className="h-5 w-5" aria-hidden="true" />
                </div>
                <div className="space-y-1.5">
                  <p className="text-[11px] font-medium uppercase tracking-wider text-[#59635c]">
                    {product.category}
                  </p>
                  <h2 className="text-xl font-semibold text-[#10251e]">
                    {product.title}
                  </h2>
                  <p className="text-sm leading-relaxed text-[#59635c]">
                    {product.description}
                  </p>
                </div>
              </div>

              <div className="mt-6 inline-flex items-center gap-1.5 text-sm font-semibold text-[#10251e]">
                <span>Explore Product</span>
                <ArrowRight
                  className="h-4 w-4 transition-transform group-hover:translate-x-1"
                  aria-hidden="true"
                />
              </div>
            </Link>
          ))}
        </section>
      </main>

      <footer className="border-t border-[#18201b]/10 px-4 py-8 text-center text-xs text-[#59635c]">
        <span>Manahil · A product family by </span>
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
