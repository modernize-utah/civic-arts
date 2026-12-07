import "server-only";
import { randomUUID } from "node:crypto";
import { put } from "@vercel/blob";
import { prisma } from "./prisma";
import { defaultTheme, defaultThemeId, paletteJson, publicLogoSrc, type BrandKind, type BrandTheme } from "./theme";

const hex = /^#[0-9A-Fa-f]{6}$/;
const slugPattern = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

export type TenantInput = {
  name: string;
  slug: string;
  description: string;
  websiteUrl: string;
  primary: string;
  primaryForeground: string;
  highlight: string;
  accent: string;
  success: string;
  surface: string;
  surfaceForeground: string;
  foreground: string;
  headingFont: string;
  bodyFont: string;
};

export type TenantRecord = TenantInput & {
  id: string;
  markUrl: string | null;
  wordmarkUrl: string | null;
  wordmarkOnLightUrl: string | null;
};

function themeFromRow(row: {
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
}): BrandTheme {
  const parse = (value: string) => {
    try {
      const parsed = JSON.parse(value) as unknown;
      return Array.isArray(parsed) ? parsed.filter((item): item is string => typeof item === "string") : [];
    } catch {
      return [];
    }
  };
  return {
    id: row.id,
    name: row.name,
    tenantId: row.tenantId,
    primary: row.primary,
    primaryForeground: row.primaryForeground,
    highlight: row.highlight,
    accent: row.accent,
    success: row.success,
    surface: row.surface,
    surfaceForeground: row.surfaceForeground,
    foreground: row.foreground,
    chartColor: row.chartColor,
    headingFont: row.headingFont,
    bodyFont: row.bodyFont,
    categoricalPalette: parse(row.categoricalPalette),
    sequentialPalette: parse(row.sequentialPalette),
    divergingPalette: parse(row.divergingPalette),
  };
}

function colors(input: TenantInput) {
  const values = [
    input.primary,
    input.primaryForeground,
    input.highlight,
    input.accent,
    input.success,
    input.surface,
    input.surfaceForeground,
    input.foreground,
  ];
  if (!input.name.trim()) throw new Error("Enter a name.");
  if (input.slug && !slugPattern.test(input.slug)) throw new Error("Use a lowercase slug with letters, numbers, and hyphens.");
  if (!values.every((color) => hex.test(color))) throw new Error("Colors must be 6-digit hex values.");
  if (input.websiteUrl && !/^https?:\/\//i.test(input.websiteUrl)) throw new Error("Website must start with http:// or https://.");
}

async function membership(userId: string, tenantId: string) {
  const row = await prisma.tenantMembership.findFirst({
    where: { userId, tenantId, isActive: true },
    include: { tenant: { include: { theme: true } } },
  });
  if (!row) throw new Error("That tenant is not yours.");
  return row;
}

export async function ensureVoluntimeUser(input: { subject: string; email: string; name: string }) {
  const email = input.email.trim().toLowerCase();
  const existing = await prisma.user.findFirst({ where: { OR: [{ externalId: input.subject }, { email }] } });
  if (!existing) {
    throw new Error("This account is not linked. Accounts are created in the auth service.");
  }
  if (existing.externalId === input.subject) return existing;
  return prisma.user.update({ where: { id: existing.id }, data: { externalId: input.subject } });
}

export async function listMyTenants(userId: string): Promise<TenantRecord[]> {
  const rows = await prisma.tenantMembership.findMany({
    where: { userId, isActive: true },
    include: { tenant: { include: { theme: true } } },
    orderBy: { joinedAt: "asc" },
  });
  return rows.map((row) => toRecord(row.tenant));
}

export async function getMyTenant(userId: string, tenantId: string) {
  const row = await membership(userId, tenantId);
  return toRecord(row.tenant);
}

export async function createMyTenant(userId: string, input: TenantInput) {
  colors(input);
  const admin = await prisma.role.findFirst({ where: { code: "ADMIN", tenantId: null } });
  if (!admin) throw new Error("The admin role is not available.");
  const tenant = await prisma.tenant.create({
    data: {
      name: input.name.trim(),
      slug: input.slug || null,
      description: input.description || null,
      websiteUrl: input.websiteUrl || null,
      defaultRateType: "Volunteer",
      theme: { connect: { id: defaultThemeId } },
      hourlyRates: { create: { type: "Volunteer", name: "Volunteer", perHourRate: 35.47, isDefault: true } },
      memberships: { create: { userId, roleId: admin.id, rateType: "Volunteer", isActive: true } },
    },
    include: { theme: true },
  });
  return saveTheme(tenant.id, tenant.theme, input);
}

export async function updateMyTenant(userId: string, tenantId: string, input: TenantInput) {
  colors(input);
  const row = await membership(userId, tenantId);
  await prisma.tenant.update({
    where: { id: tenantId },
    data: {
      name: input.name.trim(),
      slug: input.slug || null,
      description: input.description || null,
      websiteUrl: input.websiteUrl || null,
    },
  });
  return saveTheme(tenantId, row.tenant.theme, input);
}

export async function deleteMyTenant(userId: string, tenantId: string) {
  await membership(userId, tenantId);
  await prisma.tenant.delete({ where: { id: tenantId } });
}

export async function uploadMyLogo(userId: string, tenantId: string, kind: BrandKind, file: File) {
  await membership(userId, tenantId);
  if (!(file instanceof File) || file.size === 0) throw new Error("Choose an image to upload.");
  if (file.size > 4 * 1024 * 1024) throw new Error("Image must be 4 MB or smaller.");
  const token = process.env.BLOB_READ_WRITE_TOKEN;
  if (!token) throw new Error("Blob storage is not configured.");
  const blob = await put(`orgs/${tenantId}/${kind}-${randomUUID()}`, file, {
    access: "public",
    token,
    addRandomSuffix: false,
  });
  const field = kind === "mark" ? "markUrl" : kind === "wordmark" ? "wordmarkUrl" : "wordmarkOnLightUrl";
  await prisma.tenant.update({ where: { id: tenantId }, data: { [field]: blob.url } });
}

async function saveTheme(
  tenantId: string,
  current: { id: string; tenantId: string | null },
  input: TenantInput,
) {
  const data = {
    name: input.name.trim(),
    primary: input.primary,
    primaryForeground: input.primaryForeground,
    highlight: input.highlight,
    accent: input.accent,
    success: input.success,
    surface: input.surface,
    surfaceForeground: input.surfaceForeground,
    foreground: input.foreground,
    chartColor: input.primary,
    headingFont: input.headingFont,
    bodyFont: input.bodyFont,
    categoricalPalette: paletteJson(defaultTheme.categoricalPalette),
    sequentialPalette: paletteJson(defaultTheme.sequentialPalette),
    divergingPalette: paletteJson(defaultTheme.divergingPalette),
  };
  if (current.tenantId === tenantId) {
    await prisma.theme.update({ where: { id: current.id }, data });
  } else {
    const theme = await prisma.theme.create({ data: { ...data, tenantId } });
    await prisma.tenant.update({ where: { id: tenantId }, data: { themeId: theme.id } });
  }
  return getOwned(tenantId);
}

async function getOwned(tenantId: string) {
  const tenant = await prisma.tenant.findUniqueOrThrow({ where: { id: tenantId }, include: { theme: true } });
  return toRecord(tenant);
}

function toRecord(tenant: {
  id: string;
  name: string;
  slug: string | null;
  description: string | null;
  websiteUrl: string | null;
  markUrl: string | null;
  wordmarkUrl: string | null;
  wordmarkOnLightUrl: string | null;
  theme: Parameters<typeof themeFromRow>[0];
}): TenantRecord {
  return {
    id: tenant.id,
    name: tenant.name,
    slug: tenant.slug ?? "",
    description: tenant.description ?? "",
    websiteUrl: tenant.websiteUrl ?? "",
    primary: tenant.theme.primary,
    primaryForeground: tenant.theme.primaryForeground,
    highlight: tenant.theme.highlight,
    accent: tenant.theme.accent,
    success: tenant.theme.success,
    surface: tenant.theme.surface,
    surfaceForeground: tenant.theme.surfaceForeground,
    foreground: tenant.theme.foreground,
    headingFont: tenant.theme.headingFont,
    bodyFont: tenant.theme.bodyFont,
    markUrl: tenant.markUrl,
    wordmarkUrl: tenant.wordmarkUrl,
    wordmarkOnLightUrl: tenant.wordmarkOnLightUrl,
  };
}

export async function brandForSubject(subject: string) {
  const user = await prisma.user.findFirst({ where: { externalId: subject } });
  if (!user) return emptyBrand();
  const row = await prisma.tenantMembership.findFirst({
    where: { userId: user.id, isActive: true },
    include: { tenant: { include: { theme: true } } },
    orderBy: { joinedAt: "asc" },
  });
  if (!row) return emptyBrand();
  const theme = themeFromRow(row.tenant.theme);
  return {
    css: "",
    theme,
    mark: publicLogoSrc(row.tenant.markUrl),
    wordmark: publicLogoSrc(row.tenant.wordmarkUrl),
    wordmarkOnLight: publicLogoSrc(row.tenant.wordmarkOnLightUrl),
  };
}

function emptyBrand() {
  return { css: "", theme: defaultTheme, mark: null, wordmark: null, wordmarkOnLight: null };
}
