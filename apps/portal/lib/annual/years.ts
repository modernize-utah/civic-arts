import { getDb } from "@mc/db";
import { and } from "@prisma/orm-postgres/orm-client";
import { currentActorId, resolveTenantId } from "@/lib/data/client";

export async function tenantReportYears() {
  const tenantId = await resolveTenantId(await currentActorId());
  if (!tenantId) return [];
  return [...(await getDb().orm.portal.ReportYear.where((row) => row.tenantId.eq(tenantId)).all())];
}

export async function tenantReportYear(year: number) {
  const tenantId = await resolveTenantId(await currentActorId());
  if (!tenantId) return null;
  return (await getDb().orm.portal.ReportYear.where((row) => and(row.tenantId.eq(tenantId), row.year.eq(year))).first()) ?? null;
}
