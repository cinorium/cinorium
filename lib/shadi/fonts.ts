import { Great_Vibes, Inter, Playfair_Display } from "next/font/google";

export const playfairDisplay = Playfair_Display({
  subsets: ["latin"],
  weight: ["400", "600", "700"],
  style: ["normal", "italic"],
  variable: "--font-shadi-serif",
  display: "swap",
});

export const greatVibes = Great_Vibes({
  subsets: ["latin"],
  weight: "400",
  variable: "--font-shadi-script",
  display: "swap",
});

export const inter = Inter({
  subsets: ["latin"],
  weight: ["300", "400", "500", "600"],
  variable: "--font-shadi-sans",
  display: "swap",
});

export const shadiFontVariables = `${playfairDisplay.variable} ${greatVibes.variable} ${inter.variable}`;
