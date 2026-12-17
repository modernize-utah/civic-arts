import type { CSSProperties } from "react";

export const brandFonts = ["HelveticaNeue", "AvenirNext", "SourceSans3", "NunitoSans", "Geist"] as const;

export const brandFontLabels: Record<(typeof brandFonts)[number], string> = {
  HelveticaNeue: "Helvetica Neue",
  AvenirNext: "Avenir Next",
  SourceSans3: "Source Sans 3",
  NunitoSans: "Nunito Sans",
  Geist: "Geist",
};

const fontVars: Record<string, string> = {
  HelveticaNeue: 'var(--font-arimo), "Helvetica Neue", Helvetica, Arial, sans-serif',
  AvenirNext: '"Avenir Next", Avenir, var(--font-nunito), sans-serif',
  SourceSans3: "var(--font-source-sans)",
  NunitoSans: "var(--font-nunito)",
  Geist: "var(--font-geist)",
};

export type BrandTheme = {
  id: string;
  name: string;
  tenantId: string | null;
  primary: string;
  primaryForeground: string;
  highlight: string;
  accent: string;
  success: string;
  surface: string;
  surfaceForeground: string;
  foreground: string;
  chartColor: string;
  headingFont: string;
  bodyFont: string;
  categoricalPalette: string[];
  sequentialPalette: string[];
  divergingPalette: string[];
};

export const defaultThemeId = "44444444-4444-4444-8444-444444444441";

export const productName = "Arts IS";
export const productTagline = "Information Systems for the Arts";

export const defaultTheme: BrandTheme = {
  id: defaultThemeId,
  name: productName,
  tenantId: null,
  primary: "#202848",
  primaryForeground: "#FFFFFF",
  highlight: "#E8A030",
  accent: "#E85838",
  success: "#2F6E63",
  surface: "#FFFFFF",
  surfaceForeground: "#202848",
  foreground: "#202848",
  chartColor: "#E85838",
  headingFont: "HelveticaNeue",
  bodyFont: "NunitoSans",
  categoricalPalette: ["#202848", "#E8A030", "#E85838", "#F8F8F0", "#A33B24", "#8A93B0"],
  sequentialPalette: ["#F8F8F0", "#F3D7A0", "#E8A030", "#A86E18", "#202848"],
  divergingPalette: ["#A33B24", "#E85838", "#F8F8F0", "#F4F6F9", "#E8A030", "#8A93B0", "#202848"],
};

/**
 * Light-theme brand colors for output that cannot read CSS variables: PDFs, exported images, and email.
 * Matches the light values of the --caswj-* tokens in @mc/portal-core/styles/tokens.css.
 */
export const brandPalette = {
  navy: "#202848",
  paper: "#FFFFFF",
  muted: "#4A5A70",
  rule: "#D6DDE7",
  onBrandSoft: "#D9E0EA",
  accent: "#E85838",
  accentDeep: "#A33B24",
  gold: "#E8A030",
  orange: "#C46A28",
  lime: "#F0C56A",
} as const;

const hexColor = /^#[0-9A-Fa-f]{6}$/;
export const chartColorCount = 10;

export function brandCss(theme: BrandTheme | null) {
  const declarations = Object.entries(brandStyle(theme))
    .map(([key, value]) => `${key}:${value};`)
    .join("");
  return declarations ? `:root:not(.dark){${declarations}}` : "";
}

export function brandStyle(theme: BrandTheme | null): CSSProperties {
  if (!theme) return {};
  const colors = [
    theme.primary,
    theme.primaryForeground,
    theme.highlight,
    theme.accent,
    theme.success,
    theme.surface,
    theme.surfaceForeground,
    theme.foreground,
    theme.chartColor,
  ];
  if (!colors.every((color) => hexColor.test(color))) return {};

  const chartVars = Object.fromEntries(
    Array.from({ length: chartColorCount }, (_, index) => [`--chart-${index + 1}`, theme.chartColor]),
  );

  return {
    "--primary": theme.primary,
    "--primary-foreground": theme.primaryForeground,
    "--ring": theme.primary,
    "--sidebar": theme.primary,
    "--sidebar-foreground": theme.primaryForeground,
    "--sidebar-primary": theme.highlight,
    "--sidebar-primary-foreground": theme.primary,
    "--sidebar-accent": `color-mix(in oklch, ${theme.primaryForeground} 12%, transparent)`,
    "--sidebar-accent-foreground": theme.primaryForeground,
    "--sidebar-border": `color-mix(in oklch, ${theme.primaryForeground} 14%, transparent)`,
    "--sidebar-ring": theme.primaryForeground,
    "--accent": "#edf1f6",
    "--accent-foreground": theme.foreground,
    "--brand-accent": theme.foreground,
    "--navy": theme.primary,
    "--teal-deep": theme.foreground,
    "--pink": theme.accent,
    "--band-navy": theme.primary,
    "--band-accent": theme.accent,
    "--band-gold": theme.highlight,
    "--highlight": theme.highlight,
    "--edge": theme.highlight,
    "--gold": theme.highlight,
    "--success": theme.success,
    "--background": "#f4f6f9",
    "--card": theme.surface,
    "--popover": theme.surface,
    "--foreground": theme.foreground,
    "--card-foreground": theme.surfaceForeground,
    "--popover-foreground": theme.surfaceForeground,
    "--muted": "#edf1f6",
    "--muted-foreground": "#4a5a70",
    "--secondary": "#f4f6f9",
    "--secondary-foreground": theme.foreground,
    "--border": "#d6dde7",
    // Form field borders need 3:1 against the surface; --border is for decorative rules.
    "--input": "#7b8799",
    "--font-sans": fontVars[theme.bodyFont] ?? "var(--font-geist)",
    "--font-heading": fontVars[theme.headingFont] ?? "var(--font-geist)",
    "--caswj-navy": theme.primary,
    "--caswj-gold": theme.highlight,
    "--caswj-paper": theme.surface,
    "--caswj-fill-brand": theme.primary,
    "--caswj-on-brand": theme.primaryForeground,
    "--caswj-fill-strong": theme.primary,
    "--caswj-on-strong": theme.primaryForeground,
    "--caswj-on-accent": theme.primary,
    "--caswj-fill-action": theme.primary,
    "--caswj-fill-action-hover": theme.primary,
    "--caswj-on-action": theme.primaryForeground,
    "--caswj-edge-action": theme.highlight,
    "--caswj-teal-deep": theme.foreground,
    "--caswj-teal": theme.accent,
    "--caswj-gradient-band": `linear-gradient(90deg, ${theme.primary}, ${theme.accent}, ${theme.highlight})`,
    ...chartVars,
  } as CSSProperties;
}

export function chartColor(index: number) {
  return `var(--chart-${Math.min(Math.max(index, 0), chartColorCount - 1) + 1})`;
}

export const brandKinds = ["mark", "wordmark", "wordmarkOnLight"] as const;
export type BrandKind = (typeof brandKinds)[number];

const brandFields = {
  mark: "markUrl",
  wordmark: "wordmarkUrl",
  wordmarkOnLight: "wordmarkOnLightUrl",
} as const;

export function isBrandKind(value: string): value is BrandKind {
  return value === "mark" || value === "wordmark" || value === "wordmarkOnLight";
}

export function brandField(kind: BrandKind) {
  return brandFields[kind];
}

export function isVercelBlobUrl(url: string) {
  try {
    const { hostname } = new URL(url);
    return hostname === "blob.vercel-storage.com" || hostname.endsWith(".blob.vercel-storage.com");
  } catch {
    return url.startsWith("orgs/");
  }
}

function blobPathname(storedUrl: string) {
  if (!isVercelBlobUrl(storedUrl)) return null;
  try {
    return new URL(storedUrl).pathname.replace(/^\/+/, "");
  } catch {
    return storedUrl;
  }
}

export function isOwnedBrandBlob(tenantId: string, storedUrl: string) {
  return blobPathname(storedUrl)?.startsWith(`orgs/${tenantId}/`) ?? false;
}

export function isOwnedAvatarBlob(userId: string, storedUrl: string) {
  return blobPathname(storedUrl)?.startsWith(`avatars/${userId}/`) ?? false;
}

export function brandAssetSrc(kind: BrandKind, storedUrl: string | null) {
  if (!storedUrl) return null;
  if (storedUrl.startsWith("/") || (/^https?:\/\//i.test(storedUrl) && !isVercelBlobUrl(storedUrl))) return storedUrl;
  return `/brand/${kind}?v=${encodeURIComponent(storedUrl)}`;
}

export function publicLogoSrc(storedUrl: string | null) {
  if (!storedUrl) return null;
  if (storedUrl.startsWith("https://") || storedUrl.startsWith("http://") || storedUrl.startsWith("/")) return storedUrl;
  return null;
}

export function wordmarkSrc(
  tenant: { wordmarkUrl: string | null; wordmarkOnLightUrl: string | null } | null,
  surface: "dark" | "light",
) {
  if (!tenant) return null;
  const preferred = surface === "dark" ? tenant.wordmarkUrl : tenant.wordmarkOnLightUrl;
  const fallback = surface === "dark" ? tenant.wordmarkOnLightUrl : tenant.wordmarkUrl;
  const preferredKind = surface === "dark" ? "wordmark" : "wordmarkOnLight";
  const fallbackKind = surface === "dark" ? "wordmarkOnLight" : "wordmark";
  return brandAssetSrc(preferredKind, preferred) ?? brandAssetSrc(fallbackKind, fallback);
}

export function paletteJson(colors: string[]) {
  return JSON.stringify(colors);
}
