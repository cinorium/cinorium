import type { Metadata } from "next";
import dynamic from "next/dynamic";

import Header from "@/components/Header";
import Footer from "@/components/Footer";
import SignalsTracker from "@/components/signals/SignalsTracker";

const SignalsCaptureModal = dynamic(
  () => import("@/components/signals/SignalsCaptureModal"),
);

const siteUrl = "https://www.cinorium.com";
const personId = `${siteUrl}/#person`;
const organizationId = `${siteUrl}/#organization`;
const websiteId = `${siteUrl}/#website`;

const siteDescription =
  "Cinorium is a digital marketing agency helping businesses improve search visibility, customer acquisition, and measurable revenue growth.";

export const metadata: Metadata = {
  alternates: {
    canonical: "https://www.cinorium.com",
  },
};

const jsonLd = {
  "@context": "https://schema.org",
  "@graph": [
    {
      "@type": ["Organization", "ProfessionalService"],
      "@id": organizationId,
      name: "Cinorium",
      alternateName: "Cinorium Digital Marketing Agency",
      url: siteUrl,
      logo: `${siteUrl}/cinorium-logo.svg`,
      image: `${siteUrl}/og-images/og-image.webp`,
      description: siteDescription,
      slogan: "Built for Visibility. Designed for Growth.",
      address: {
        "@type": "PostalAddress",
        addressLocality: "Karachi",
        addressRegion: "Sindh",
        addressCountry: "PK",
      },
      areaServed: [
        {
          "@type": "Country",
          name: "Pakistan",
        },
        {
          "@type": "Country",
          name: "United States",
        },
        {
          "@type": "Country",
          name: "United Kingdom",
        },
        {
          "@type": "Country",
          name: "United Arab Emirates",
        },
      ],
      knowsAbout: [
        "Digital Marketing Strategy",
        "Search Engine Optimization (SEO)",
        "Technical SEO Audits",
        "Answer Engine Optimization (AEO)",
        "Generative Engine Optimization (GEO)",
        "Website Development",
        "Core Web Vitals Optimization",
        "Conversion Rate Optimization (CRO)",
        "Visual Communication & Branding",
      ],
      founder: {
        "@id": personId,
      },
      sameAs: [
        "https://www.linkedin.com/in/cinorium/",
        "https://www.instagram.com/cinorium_/",
        "https://www.youtube.com/@cinoriumacademy",
      ],
    },
    {
      "@type": "Person",
      "@id": personId,
      name: "Muhammad Huzaifa",
      url: `${siteUrl}/about`,
      jobTitle: "Founder & Technical Director",
      worksFor: {
        "@id": organizationId,
      },
    },
    {
      "@type": "WebSite",
      "@id": websiteId,
      url: siteUrl,
      name: "Cinorium",
      alternateName: "Cinorium Digital Marketing Agency",
      publisher: {
        "@id": organizationId,
      },
      inLanguage: "en-US",
    },
  ],
};

export default function MarketingLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c"),
        }}
      />

      {/* Cinorium Signals: First-Party Behaviour & Contextual Capture */}
      <SignalsTracker />
      <SignalsCaptureModal />

      <Header />

      <main id="main-content" className="w-full">
        {children}
      </main>

      <Footer />
    </>
  );
}
