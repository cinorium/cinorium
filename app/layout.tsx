
import type { Metadata, Viewport } from "next";
import { Figtree, Sora, Modak } from "next/font/google";
import Script from "next/script";
import "./globals.css";

import IconSprite from "@/components/ui/IconSprite";
import { cn } from "@/lib/utils";

const siteUrl = "https://www.cinorium.com";
const siteName = "Cinorium";

const GTM_ID = "GTM-M2DJJ4S3";

const GA_MEASUREMENT_ID =
  process.env.NEXT_PUBLIC_GA_MEASUREMENT_ID ||
  process.env.NEXT_PUBLIC_GA_ID ||
  "G-CM37CKLDL4";

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: "#0b131e",
};

const figtree = Figtree({
  subsets: ["latin"],
  variable: "--font-figtree",
  display: "swap",
});

const sora = Sora({
  subsets: ["latin"],
  variable: "--font-sora",
  display: "swap",
});

const modak = Modak({
  weight: "400",
  subsets: ["latin"],
  variable: "--font-modak",
  display: "swap",
  preload: false,
});

const siteDescription =
  "Cinorium is a digital marketing agency helping businesses improve search visibility, customer acquisition, and measurable revenue growth.";

export const metadata: Metadata = {
  metadataBase: new URL("https://www.cinorium.com"),

  title: {
    default: "Cinorium — Digital Marketing Agency for Business Growth",
    template: "%s | Cinorium",
  },

  description: siteDescription,

  openGraph: {
    type: "website",
    url: siteUrl,
    siteName,
    title: "Cinorium — Digital Marketing Agency for Business Growth",
    description: siteDescription,
    locale: "en_US",
    images: [
      {
        url: "/og-images/og-image.webp",
        width: 1200,
        height: 630,
        alt: "Cinorium — Built for Visibility. Designed for Growth.",
      },
    ],
  },

  twitter: {
    card: "summary_large_image",
    title: "Cinorium — Digital Marketing Agency for Business Growth",
    description: siteDescription,
    images: ["/og-images/og-image.webp"],
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      className={cn(
        figtree.variable,
        sora.variable,
        modak.variable,
        "font-sans",
      )}
    >
      <body className="min-h-screen font-sans antialiased">

        {/* Google Tag Manager */}
        <Script
          src={`https://www.googletagmanager.com/gtm.js?id=${GTM_ID}`}
          strategy="beforeInteractive"
        />

        <Script id="google-tag-manager-init" strategy="beforeInteractive">
          {`
            window.dataLayer = window.dataLayer || [];
            function gtag(){window.dataLayer.push(arguments);}
            gtag('js', new Date());
          `}
        </Script>
        {/* End Google Tag Manager */}

        {/* Skip to Main Content Link for Keyboard Accessibility */}
        <a
          href="#main-content"
          className="sr-only focus:not-sr-only focus:fixed focus:top-4 focus:left-4 focus:z-50 focus:px-4 focus:py-2 focus:bg-[#ffb703] focus:text-[#0b131e] focus:rounded-full focus:font-semibold focus:shadow-xl focus:outline-none"
        >
          Skip to content
        </a>

        {/* Google Consent Mode / CMP — temporarily disabled */}
        {/* <Script id="choice-cmp-config" strategy="beforeInteractive">...</Script> */}

        {/* Vercel Insights — temporarily disabled */}
        {/* <SpeedInsights /> */}
        {/* <Analytics /> */}

        {/* Existing Google Analytics 4 — temporarily retained */}
        {GA_MEASUREMENT_ID && (
          <>
            <Script
              src={`https://www.googletagmanager.com/gtag/js?id=${GA_MEASUREMENT_ID}`}
              strategy="afterInteractive"
            />
            <Script id="google-analytics-init" strategy="afterInteractive">
              {`
                window.dataLayer = window.dataLayer || [];
                function gtag(){dataLayer.push(arguments);}
                gtag('js', new Date());
                gtag('config', '${GA_MEASUREMENT_ID}');
              `}
            </Script>
          </>
        )}

        {/* Shared SVG symbol sprite for repeated icons */}
        <IconSprite />

        {children}
      </body>
    </html>
  );
}
