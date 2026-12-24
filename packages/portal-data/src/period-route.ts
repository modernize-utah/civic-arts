import { getDb } from "@mc/db";
import { findPeriodByRoute, nextPeriodSlug, slugifyPeriodName } from "@mc/db/period-slug";

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export async function allocatePeriodSlug(tenantId: string, name: string, excludeId?: string) {
  const base = slugifyPeriodName(name);
  const rows = await getDb().orm.platform.ReportingPeriod.where((row) => row.tenantId.eq(tenantId)).all();
  const taken = new Set(
    rows.filter((row) => row.id !== excludeId).map((row) => String(row.slug).toLowerCase()),
  );
  return nextPeriodSlug(base, taken);
}

export async function periodByRoute(param: string, tenantId?: string | null) {
  let key = param;
  try {
    key = decodeURIComponent(param);
  } catch {
    key = param;
  }
  const db = getDb();
  if (UUID.test(key)) {
    const byId = await db.orm.platform.ReportingPeriod.where((row) => row.id.eq(key)).first();
    if (byId && (!tenantId || byId.tenantId === tenantId)) return byId;
  }
  const rows = tenantId
    ? await db.orm.platform.ReportingPeriod.where((row) => row.tenantId.eq(tenantId)).all()
    : await db.orm.platform.ReportingPeriod.all();
  return (
    findPeriodByRoute(
      rows.map((row) => ({ ...row, slug: String(row.slug) })),
      key,
    ) ?? null
  );
}

export async function periodRouteParam(id: string) {
  const period = await getDb().orm.platform.ReportingPeriod.where((row) => row.id.eq(id)).first();
  return period ? String(period.slug) : id;
}
