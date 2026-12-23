import "server-only";
import { randomUUID } from "node:crypto";
import { mkdir, writeFile } from "node:fs/promises";
import { dirname, resolve } from "node:path";
import { put } from "@vercel/blob";
import { ensureSuperAdmin, getDb } from "@mc/db";
import { and } from "@prisma/orm-postgres/orm-client";
import { defaultTheme, defaultThemeId, paletteJson, publicLogoSrc, type BrandKind, type BrandTheme } from "./theme";

const hex = /^#[0-9A-Fa-f]{6}$/;
const slugPattern = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const adminRoleId = "22222222-2222-4222-8222-222222222222";
const volunteerRate = "35.47";

type Db = ReturnType<typeof getDb>;

export type TenantInput = {
  name: string;
  slug: string;
  description: string;
  websiteUrl: string;
  parentWebsiteLink: string;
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

type ThemeRow = {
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
};

function themeFromRow(row: ThemeRow): BrandTheme {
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
  if (input.parentWebsiteLink && !/^https?:\/\//i.test(input.parentWebsiteLink)) {
    throw new Error("Parent website must start with http:// or https://.");
  }
}

function themeData(
  input: Pick<
    TenantInput,
    | "name"
    | "primary"
    | "primaryForeground"
    | "highlight"
    | "accent"
    | "success"
    | "surface"
    | "surfaceForeground"
    | "foreground"
    | "headingFont"
    | "bodyFont"
  >,
) {
  return {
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
}

async function ensureDefaultTheme(db: Db) {
  const data = themeData(defaultTheme);
  const existing = await db.orm.platform.Theme.where((row) => row.id.eq(defaultThemeId)).first();
  if (!existing) {
    await db.orm.platform.Theme.create({ id: defaultThemeId, ...data });
    return;
  }
  if (existing.tenantId) return;
  await db.orm.platform.Theme.where((row) => row.id.eq(defaultThemeId)).update(data);
}

async function ensureAdminRole(db: Db) {
  const existing = await db.orm.platform.Role.where((row) => and(row.code.eq("ADMIN"), row.tenantId.isNull())).first();
  if (existing) return existing;
  return db.orm.platform.Role.create({
    id: adminRoleId,
    code: "ADMIN",
    name: "Admin",
    isSystem: true,
    scope: "organization",
  });
}

async function userIsSuperAdmin(userId: string) {
  const user = await getDb()
    .orm.auth.User.where((row) => row.id.eq(userId))
    .first();
  return user ? ensureSuperAdmin(user) : false;
}

async function requireMembership(userId: string, tenantId: string) {
  if (await userIsSuperAdmin(userId)) {
    const tenant = await ownedTenant(tenantId);
    if (!tenant) throw new Error("That tenant is not yours.");
    return tenant;
  }
  const row = await getDb()
    .orm.platform.TenantMembership.where((membership) =>
      and(membership.userId.eq(userId), membership.tenantId.eq(tenantId), membership.isActive.eq(true)),
    )
    .first();
  if (!row) throw new Error("That tenant is not yours.");
  return row;
}

export async function ensureTimetrackUser(input: { subject: string; email: string; name: string }) {
  const byId = await getDb()
    .orm.auth.User.where((row) => row.id.eq(input.subject))
    .first();
  if (byId) {
    await ensureSuperAdmin(byId);
    return { id: byId.id };
  }
  const email = input.email.trim().toLowerCase();
  const byEmail = email
    ? await getDb()
        .orm.auth.User.where((row) => row.email.eq(email))
        .first()
    : null;
  if (!byEmail) throw new Error("This account is not linked. Accounts are created in the auth service.");
  await ensureSuperAdmin(byEmail);
  return { id: byEmail.id };
}

export async function listMyTenants(userId: string): Promise<TenantRecord[]> {
  if (await userIsSuperAdmin(userId)) {
    const rows = await getDb()
      .orm.platform.Tenant.where((row) => row.id.isNotNull())
      .orderBy((row) => row.createdAt.asc())
      .all();
    const tenants: TenantRecord[] = [];
    for (const row of rows) {
      const tenant = await ownedTenant(row.id);
      if (tenant?.theme) tenants.push(toRecord(tenant));
    }
    return tenants;
  }
  const memberships = await getDb()
    .orm.platform.TenantMembership.where((row) => and(row.userId.eq(userId), row.isActive.eq(true)))
    .orderBy((row) => row.joinedAt.asc())
    .all();
  const tenants: TenantRecord[] = [];
  for (const membership of memberships) {
    const tenant = await ownedTenant(membership.tenantId);
    if (tenant) tenants.push(toRecord(tenant));
  }
  return tenants;
}

export async function getMyTenant(userId: string, tenantId: string) {
  await requireMembership(userId, tenantId);
  const tenant = await ownedTenant(tenantId);
  if (!tenant) throw new Error("That tenant is not yours.");
  return toRecord(tenant);
}

export async function createMyTenant(userId: string, input: TenantInput) {
  colors(input);
  const db = getDb();
  await ensureDefaultTheme(db);
  const admin = await ensureAdminRole(db);
  const tenantId = await db.transaction(async (tx) => {
    const tenant = await tx.orm.platform.Tenant.create({
      name: input.name.trim(),
      slug: input.slug || null,
      description: input.description || null,
      websiteUrl: input.websiteUrl || null,
      parentWebsiteLink: input.parentWebsiteLink || null,
      defaultRateType: "Volunteer",
      themeId: defaultThemeId,
    });
    await tx.orm.platform.TenantMembership.create({
      userId,
      tenantId: tenant.id,
      roleId: admin.id,
      rateType: "Volunteer",
      isActive: true,
    });
    await tx.orm.timetrack.HourlyRate.create({
      tenantId: tenant.id,
      type: "Volunteer",
      name: "Volunteer",
      perHourRate: volunteerRate,
      isDefault: true,
    });
    return tenant.id;
  });
  const created = await ownedTenant(tenantId);
  if (!created?.theme) throw new Error("That tenant is not yours.");
  return saveTheme(tenantId, created.theme, input);
}

export async function updateMyTenant(userId: string, tenantId: string, input: TenantInput) {
  colors(input);
  await requireMembership(userId, tenantId);
  const current = await ownedTenant(tenantId);
  if (!current?.theme) throw new Error("That tenant is not yours.");
  await getDb()
    .orm.platform.Tenant.where((row) => row.id.eq(tenantId))
    .update({
      name: input.name.trim(),
      slug: input.slug || null,
      description: input.description || null,
      websiteUrl: input.websiteUrl || null,
      parentWebsiteLink: input.parentWebsiteLink || null,
    });
  return saveTheme(tenantId, current.theme, input);
}

export async function deleteMyTenant(userId: string, tenantId: string) {
  await requireMembership(userId, tenantId);
  await getDb()
    .orm.platform.Tenant.where((row) => row.id.eq(tenantId))
    .delete();
}

export async function uploadMyLogo(userId: string, tenantId: string, kind: BrandKind, file: File) {
  await requireMembership(userId, tenantId);
  if (!(file instanceof File) || file.size === 0) throw new Error("Choose an image to upload.");
  if (file.size > 4 * 1024 * 1024) throw new Error("Image must be 4 MB or smaller.");
  const pathname = `orgs/${tenantId}/${kind}-${randomUUID()}`;
  const token = process.env.BLOB_READ_WRITE_TOKEN;
  let url: string;
  if (token) {
    const blob = await put(pathname, file, { access: "public", token, addRandomSuffix: false });
    url = blob.url;
  } else {
    // Local/CI: write under .data/blob and serve from the app's /api/storage/file route.
    const filePath = resolve(process.cwd(), ".data", "blob", "brand", pathname);
    await mkdir(dirname(filePath), { recursive: true });
    await writeFile(filePath, Buffer.from(await file.arrayBuffer()));
    url = `/api/storage/file/brand/${pathname.split("/").map(encodeURIComponent).join("/")}`;
  }
  const field = kind === "mark" ? "markUrl" : kind === "wordmark" ? "wordmarkUrl" : "wordmarkOnLightUrl";
  await getDb()
    .orm.platform.Tenant.where((row) => row.id.eq(tenantId))
    .update({ [field]: url });
}

async function saveTheme(tenantId: string, current: { id: string; tenantId: string | null }, input: TenantInput) {
  const data = themeData(input);
  if (current.tenantId === tenantId) {
    await getDb()
      .orm.platform.Theme.where((row) => row.id.eq(current.id))
      .update(data);
  } else {
    const theme = await getDb().orm.platform.Theme.create({ ...data, tenantId });
    await getDb()
      .orm.platform.Tenant.where((row) => row.id.eq(tenantId))
      .update({ themeId: theme.id });
  }
  return getOwned(tenantId);
}

async function ownedTenant(tenantId: string) {
  return getDb()
    .orm.platform.Tenant.where((row) => row.id.eq(tenantId))
    .include("theme")
    .first();
}

async function getOwned(tenantId: string) {
  const tenant = await ownedTenant(tenantId);
  if (!tenant?.theme) throw new Error("That tenant is not yours.");
  return toRecord(tenant);
}

function toRecord(tenant: {
  id: string;
  name: string;
  slug: string | null;
  description: string | null;
  websiteUrl: string | null;
  parentWebsiteLink: string | null;
  markUrl: string | null;
  wordmarkUrl: string | null;
  wordmarkOnLightUrl: string | null;
  theme: ThemeRow;
}): TenantRecord {
  const theme = themeFromRow(tenant.theme);
  return {
    id: tenant.id,
    name: tenant.name,
    slug: tenant.slug ?? "",
    description: tenant.description ?? "",
    websiteUrl: tenant.websiteUrl ?? "",
    parentWebsiteLink: tenant.parentWebsiteLink ?? "",
    primary: theme.primary,
    primaryForeground: theme.primaryForeground,
    highlight: theme.highlight,
    accent: theme.accent,
    success: theme.success,
    surface: theme.surface,
    surfaceForeground: theme.surfaceForeground,
    foreground: theme.foreground,
    headingFont: theme.headingFont,
    bodyFont: theme.bodyFont,
    markUrl: tenant.markUrl,
    wordmarkUrl: tenant.wordmarkUrl,
    wordmarkOnLightUrl: tenant.wordmarkOnLightUrl,
  };
}

export type BrandChoice = {
  id: string;
  name: string;
  mark: string | null;
  wordmark: string | null;
};

function choice(tenant: { id: string; name: string; markUrl: string | null; wordmarkUrl: string | null }): BrandChoice {
  return {
    id: tenant.id,
    name: tenant.name,
    mark: publicLogoSrc(tenant.markUrl),
    wordmark: publicLogoSrc(tenant.wordmarkUrl),
  };
}

export async function brandForSubject(subject: string, selectedTenantId?: string | null) {
  const tenants: NonNullable<Awaited<ReturnType<typeof ownedTenant>>>[] = [];
  if (await userIsSuperAdmin(subject)) {
    const rows = await getDb()
      .orm.platform.Tenant.where((row) => row.id.isNotNull())
      .orderBy((row) => row.createdAt.asc())
      .all();
    for (const row of rows) {
      const tenant = await ownedTenant(row.id);
      if (tenant?.theme) tenants.push(tenant);
    }
  } else {
    const memberships = await getDb()
      .orm.platform.TenantMembership.where((row) => and(row.userId.eq(subject), row.isActive.eq(true)))
      .orderBy((row) => row.joinedAt.asc())
      .all();
    for (const membership of memberships) {
      const tenant = await ownedTenant(membership.tenantId);
      if (tenant?.theme) tenants.push(tenant);
    }
  }
  if (tenants.length === 0) return emptyBrand();
  const matched = selectedTenantId ? tenants.find((tenant) => tenant.id === selectedTenantId) : undefined;
  const chosen = matched ?? tenants[0];
  if (!chosen.theme) return { ...emptyBrand(), tenants: tenants.map(choice) };
  return {
    css: "",
    theme: themeFromRow(chosen.theme),
    mark: publicLogoSrc(chosen.markUrl),
    wordmark: publicLogoSrc(chosen.wordmarkUrl),
    wordmarkOnLight: publicLogoSrc(chosen.wordmarkOnLightUrl),
    tenants: tenants.map(choice),
    selectedId: chosen.id,
    tenantName: chosen.name,
    parentWebsiteLink: chosen.parentWebsiteLink ?? "",
  };
}

function emptyBrand() {
  return {
    css: "",
    theme: defaultTheme,
    mark: null,
    wordmark: null,
    wordmarkOnLight: null,
    tenants: [] as BrandChoice[],
    selectedId: null as string | null,
    tenantName: "",
    parentWebsiteLink: "",
  };
}
