import type { ShadiThemeConfig } from "./types";

export type ShadiThemeKey =
  | "signature-green"
  | "royal-gold"
  | "minimal"
  | "floral"
  | "custom";

export interface ShadiThemeDefinition {
  key: ShadiThemeKey;
  name: string;
  shortLabel: string;
  tagline: string;
  outerBackground: string;
  background: string;
  surface: string;
  primary: string;
  accent: string;
  accentHover: string;
  text: string;
  mutedText: string;
  border: string;
  badgeBg: string;
  heroGradient: string;
  shadowGlow: string;
  buttonBg: string;
  buttonText: string;
  headingStyle: "serif" | "sans";
  coupleNameStyle: "script" | "serif" | "sans";
  cardRadius: string;
  ornament: "botanical" | "diamond" | "hairline" | "floral";
  dividerSymbol: string;
}

export const SHADI_THEMES: Record<
  Exclude<ShadiThemeKey, "custom">,
  ShadiThemeDefinition
> = {
  "signature-green": {
    key: "signature-green",
    name: "Cinorium Signature Green",
    shortLabel: "Signature Green",
    tagline: "Fixed emerald botanical elegance with warm brass accents.",
    outerBackground: "#0b1a14",
    background: "#0f241c",
    surface: "rgba(216, 180, 108, 0.08)",
    primary: "#d8b46c",
    accent: "#e8cf96",
    accentHover: "#efdca9",
    text: "#f7f4ec",
    mutedText: "#c8d2ca",
    border: "rgba(216, 180, 108, 0.32)",
    badgeBg: "rgba(15, 36, 28, 0.88)",
    heroGradient:
      "radial-gradient(circle at top, #17382b 0%, #0f241c 65%, #091712 100%)",
    shadowGlow:
      "0 20px 55px rgba(0, 0, 0, 0.5), 0 0 28px rgba(216, 180, 108, 0.1)",
    buttonBg: "#d8b46c",
    buttonText: "#0f241c",
    headingStyle: "serif",
    coupleNameStyle: "serif",
    cardRadius: "28px",
    ornament: "botanical",
    dividerSymbol: "◆",
  },
  "royal-gold": {
    key: "royal-gold",
    name: "Royal Gold",
    shortLabel: "Royal Gold",
    tagline: "Dark forest green and antique gold luxury ceremonial styling.",
    outerBackground: "#0d1612",
    background: "#10251e",
    surface: "rgba(212, 175, 55, 0.08)",
    primary: "#d4af37",
    accent: "#e5c354",
    accentHover: "#e5c354",
    text: "#fbf3d5",
    mutedText: "#d4c49c",
    border: "rgba(212, 175, 55, 0.35)",
    badgeBg: "rgba(16, 37, 30, 0.85)",
    heroGradient:
      "radial-gradient(circle at top, #1b3b30 0%, #0d1f19 65%, #081410 100%)",
    shadowGlow:
      "0 20px 60px rgba(0, 0, 0, 0.55), 0 0 35px rgba(212, 175, 55, 0.12)",
    buttonBg: "#d4af37",
    buttonText: "#0f221b",
    headingStyle: "serif",
    coupleNameStyle: "script",
    cardRadius: "34px",
    ornament: "diamond",
    dividerSymbol: "✦",
  },
  minimal: {
    key: "minimal",
    name: "Minimal",
    shortLabel: "Minimal",
    tagline: "Warm off-white editorial paper with muted sage green restraint.",
    outerBackground: "#e9e7e2",
    background: "#faf9f6",
    surface: "rgba(89, 102, 87, 0.07)",
    primary: "#4e5d4e",
    accent: "#4e5d4e",
    accentHover: "#3c483c",
    text: "#262925",
    mutedText: "#5c635a",
    border: "rgba(89, 102, 87, 0.22)",
    badgeBg: "rgba(250, 249, 246, 0.88)",
    heroGradient:
      "linear-gradient(180deg, #f3f1ec 0%, #faf9f6 60%, #eeede8 100%)",
    shadowGlow: "0 20px 50px rgba(38, 41, 37, 0.12)",
    buttonBg: "#4e5d4e",
    buttonText: "#ffffff",
    headingStyle: "serif",
    coupleNameStyle: "serif",
    cardRadius: "20px",
    ornament: "hairline",
    dividerSymbol: "·",
  },
  floral: {
    key: "floral",
    name: "Floral",
    shortLabel: "Floral",
    tagline: "Soft blush parchment with romantic dusty rose botanical accents.",
    outerBackground: "#f5e6e8",
    background: "#fff8f9",
    surface: "rgba(196, 114, 127, 0.08)",
    primary: "#b85d6d",
    accent: "#b85d6d",
    accentHover: "#a04a5a",
    text: "#4a2a31",
    mutedText: "#835660",
    border: "rgba(196, 114, 127, 0.28)",
    badgeBg: "rgba(255, 248, 249, 0.9)",
    heroGradient:
      "radial-gradient(circle at top, #ffeef1 0%, #fff8f9 65%, #fcecee 100%)",
    shadowGlow: "0 20px 50px rgba(184, 93, 109, 0.16)",
    buttonBg: "#b85d6d",
    buttonText: "#ffffff",
    headingStyle: "serif",
    coupleNameStyle: "script",
    cardRadius: "36px",
    ornament: "floral",
    dividerSymbol: "❀",
  },
};

export const SHADI_THEME_LIST: ShadiThemeDefinition[] = [
  SHADI_THEMES["signature-green"],
  SHADI_THEMES["royal-gold"],
  SHADI_THEMES.minimal,
  SHADI_THEMES.floral,
];

export const CLASSIC_THEME_LIST: ShadiThemeDefinition[] = [
  SHADI_THEMES["royal-gold"],
  SHADI_THEMES.minimal,
  SHADI_THEMES.floral,
];

export const DEFAULT_PACKAGE_ALLOWED_THEMES: Record<string, string[]> = {
  essential: ["signature-green"],
  classic: ["royal-gold", "minimal", "floral"],
  signature: ["signature-green", "royal-gold", "minimal", "floral", "custom"],
};

export function resolveAllowedThemesForPackage(
  packageTier: string,
  configuredAllowedThemes?: string[] | null
): string[] {
  if (packageTier === "essential") {
    return ["signature-green"];
  }
  if (
    Array.isArray(configuredAllowedThemes) &&
    configuredAllowedThemes.length > 0
  ) {
    return configuredAllowedThemes;
  }
  return DEFAULT_PACKAGE_ALLOWED_THEMES[packageTier] || ["signature-green"];
}

export function isThemeAllowedForPackage(
  packageTier: string,
  themeKey: string,
  configuredAllowedThemes?: string[] | null
): boolean {
  if (packageTier === "essential") {
    return themeKey === "signature-green";
  }
  const allowed = resolveAllowedThemesForPackage(
    packageTier,
    configuredAllowedThemes
  );
  if (packageTier === "signature") {
    return allowed.includes(themeKey) || themeKey === "custom";
  }
  return allowed.includes(themeKey);
}

export function resolveShadiTheme(
  themeKey: string,
  config?: ShadiThemeConfig | null
): ShadiThemeDefinition {
  const base =
    themeKey in SHADI_THEMES
      ? SHADI_THEMES[themeKey as Exclude<ShadiThemeKey, "custom">]
      : SHADI_THEMES["royal-gold"];

  if (!config || typeof config !== "object") {
    return base;
  }

  const primary =
    typeof config.primaryColor === "string" && config.primaryColor.trim()
      ? config.primaryColor.trim()
      : base.primary;
  const background =
    typeof config.backgroundColor === "string" && config.backgroundColor.trim()
      ? config.backgroundColor.trim()
      : base.background;
  const headingStyle =
    config.headingFont === "sans" || config.headingFont === "serif"
      ? config.headingFont
      : base.headingStyle;

  return {
    ...base,
    key: (themeKey === "custom" ? "custom" : base.key) as ShadiThemeKey,
    outerBackground: background,
    background,
    surface:
      typeof config.surfaceColor === "string" && config.surfaceColor.trim()
        ? config.surfaceColor.trim()
        : base.surface,
    primary,
    accent:
      typeof config.accentColor === "string" && config.accentColor.trim()
        ? config.accentColor.trim()
        : primary,
    buttonBg: primary,
    buttonText:
      typeof config.buttonTextColor === "string" && config.buttonTextColor.trim()
        ? config.buttonTextColor.trim()
        : base.buttonText,
    text:
      typeof config.textColor === "string" && config.textColor.trim()
        ? config.textColor.trim()
        : base.text,
    mutedText:
      typeof config.mutedTextColor === "string" && config.mutedTextColor.trim()
        ? config.mutedTextColor.trim()
        : base.mutedText,
    border:
      typeof config.borderColor === "string" && config.borderColor.trim()
        ? config.borderColor.trim()
        : base.border,
    headingStyle,
    coupleNameStyle:
      config.headingFont === "sans"
        ? "sans"
        : config.headingFont === "serif"
          ? "serif"
          : base.coupleNameStyle,
    heroGradient:
      typeof config.backgroundColor === "string" && config.backgroundColor.trim()
        ? `linear-gradient(180deg, ${background} 0%, ${background} 100%)`
        : base.heroGradient,
  };
}
