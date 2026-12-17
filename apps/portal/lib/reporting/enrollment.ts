import { getDb } from "@mc/db";
import { and } from "@prisma/orm-postgres/orm-client";
import { listMetrics } from "@/lib/admin/metrics";
import type { BreakdownRole } from "@mc/portal-core/reporting/enrollment-format";

// Task 2.4b: reading one organization's enrollment counts for one calendar year. The database decides
// who sees what.

export * from "@mc/portal-core/reporting/enrollment-format";

export type EnrollmentCount = {
  id: string;
  metric_id: string;
  category: string;
  value: string | number | null;
  metric_version_id?: string;
  is_estimate: boolean;
  note: string | null;
  row_version: number;
  updated_by: string;
  updated_at: string;
};

export type EnrollmentHistory = {
  count_id: string;
  row_version: number;
  value: string | number | null;
  is_estimate: boolean;
  note: string | null;
  source: "typed" | "csv";
  changed_by: string;
  changed_at: string;
};

export type EnrollmentImport = {
  id: string;
  rows_counted: number;
  rows_skipped: number;
  created_by: string;
  created_at: string;
};

// The catalog names of the breakdown metrics (the migration ties them to roles by id).
export const BREAKDOWN_METRICS: Record<BreakdownRole, string> = {
  total: "Participants enrolled",
  west_jordan: "Enrolled participants who live in West Jordan",
  other_residents: "Enrolled participants from other communities",
  age_range: "Enrolled participants by age range",
  role: "Enrolled participants by role",
  heard: "Enrolled participants by how they heard",
  zip: "Enrolled participants by ZIP code",
};

function asIso(value: Date | string) {
  return value instanceof Date ? value.toISOString() : String(value);
}

function num(value: unknown) {
  return value === null || value === undefined ? null : Number(value);
}

export async function loadEnrollment(orgId: string, periodId: string) {
  const db = getDb();
  let countsFailed = false;
  let historyFailed = false;
  let importsFailed = false;

  const [metrics, countRows, importRows] = await Promise.all([
    listMetrics(),
    Promise.resolve(db.orm.portal.EnrollmentCount.where((row) => and(row.organizationId.eq(orgId), row.periodId.eq(periodId))).all()).catch(
      () => {
        countsFailed = true;
        return [];
      },
    ),
    Promise.resolve(
      db.orm.portal.EnrollmentImport.where((row) => and(row.organizationId.eq(orgId), row.periodId.eq(periodId))).all(),
    ).catch(() => {
      importsFailed = true;
      return [];
    }),
  ]);

  const counts: EnrollmentCount[] = countRows.map((row) => ({
    id: row.id,
    metric_id: row.metricId,
    category: row.category,
    value: num(row.value),
    metric_version_id: row.metricVersionId,
    is_estimate: row.isEstimate,
    note: row.note,
    row_version: row.rowVersion,
    updated_by: row.updatedById,
    updated_at: asIso(row.updatedAt),
  }));

  const countIds = new Set(counts.map((count) => count.id));
  let history: EnrollmentHistory[] = [];
  try {
    const historyRows = await db.orm.portal.EnrollmentCountHistory.where((row) => row.organizationId.eq(orgId)).all();
    history = historyRows
      .filter((row) => countIds.has(row.countId))
      .map((row) => ({
        count_id: row.countId,
        row_version: row.rowVersion,
        value: num(row.value),
        is_estimate: row.isEstimate,
        note: row.note,
        source: row.source as "typed" | "csv",
        changed_by: row.changedById,
        changed_at: asIso(row.changedAt),
      }))
      .sort((left, right) => right.row_version - left.row_version);
  } catch {
    historyFailed = true;
  }

  const imports: EnrollmentImport[] = importRows
    .map((row) => ({
      id: row.id,
      rows_counted: row.rowsCounted,
      rows_skipped: row.rowsSkipped,
      created_by: row.createdById,
      created_at: asIso(row.createdAt),
    }))
    .sort((left, right) => right.created_at.localeCompare(left.created_at));

  return {
    metrics,
    counts,
    history,
    imports,
    failed: Boolean(countsFailed || historyFailed || importsFailed),
  };
}
