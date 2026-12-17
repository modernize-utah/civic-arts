import { type Access } from "@/lib/api/access";
import { list } from "@/lib/api/json";
import { prisma } from "@/lib/prisma";

export const clockedInThemeId = "44444444-4444-4444-8444-444444444441";

export type ThemeJson = {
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

function parsePaletteJson(value: string) {
  try {
    const parsed = JSON.parse(value) as unknown;
    return Array.isArray(parsed) ? parsed.filter((item): item is string => typeof item === "string") : [];
  } catch {
    return [];
  }
}

export function themeJson(theme: {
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
  categoricalPalette: string;
  sequentialPalette: string;
  divergingPalette: string;
}): ThemeJson {
  return {
    id: theme.id,
    name: theme.name,
    tenantId: theme.tenantId,
    primary: theme.primary,
    primaryForeground: theme.primaryForeground,
    highlight: theme.highlight,
    accent: theme.accent,
    success: theme.success,
    surface: theme.surface,
    surfaceForeground: theme.surfaceForeground,
    foreground: theme.foreground,
    chartColor: theme.chartColor,
    headingFont: theme.headingFont,
    bodyFont: theme.bodyFont,
    categoricalPalette: parsePaletteJson(theme.categoricalPalette),
    sequentialPalette: parsePaletteJson(theme.sequentialPalette),
    divergingPalette: parsePaletteJson(theme.divergingPalette),
  };
}

export async function listThemes(access: Access, tenantId: string) {
  await access.requireTenant(tenantId, false);
  const items = await prisma.theme.findMany({
    where: { OR: [{ tenantId: null }, { tenantId }] },
    orderBy: [{ tenantId: "asc" }, { name: "asc" }],
  });
  return list(items.map(themeJson), { limit: items.length, offset: 0 });
}
