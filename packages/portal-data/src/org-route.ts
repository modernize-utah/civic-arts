import { getDb } from "@mc/db";
import { findOrgByRoute, slugifyOrganizationName } from "@mc/db/org-slug";

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export async function allocateOrganizationSlug(tenantId: string, name: string, excludeId?: string) {
  const base = slugifyOrganizationName(name);
  const rows = await getDb().orm.platform.Organization.where((row) => row.tenantId.eq(tenantId)).all();
  const taken = new Set(
    rows.filter((row) => row.id !== excludeId).map((row) => String(row.slug).toLowerCase()),
  );
  if (!taken.has(base)) return base;
  for (let n = 2; n < 1000; n += 1) {
    const candidate = `${base.slice(0, Math.max(1, 80 - String(n).length - 1))}-${n}`;
    if (!taken.has(candidate)) return candidate;
  }
  throw new Error("duplicate");
}

export async function organizationByRoute(param: string, tenantId?: string | null) {
  let key = param;
  try {
    key = decodeURIComponent(param);
  } catch {
    key = param;
  }
  const db = getDb();
  if (UUID.test(key)) {
    const byId = await db.orm.platform.Organization.where((row) => row.id.eq(key)).first();
    if (byId && (!tenantId || byId.tenantId === tenantId)) return byId;
  }
  const rows = tenantId
    ? await db.orm.platform.Organization.where((row) => row.tenantId.eq(tenantId)).all()
    : await db.orm.platform.Organization.all();
  return (
    findOrgByRoute(
      rows.map((row) => ({ ...row, slug: String(row.slug), shortName: row.shortName })),
      key,
    ) ?? null
  );
}

export async function organizationRouteParam(id: string) {
  const org = await getDb().orm.platform.Organization.where((row) => row.id.eq(id)).first();
  return org ? String(org.slug) : id;
}
