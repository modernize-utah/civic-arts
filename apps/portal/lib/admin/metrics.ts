import { getDb } from "@mc/db";
import type { Metric, MetricVersion } from "@mc/portal-core/admin/metrics-format";

// Task 2.2: the metric catalog. Everyone signed in reads it; the database lets only administrators change it.

function asIso(value: Date | string) {
  return value instanceof Date ? value.toISOString() : String(value);
}

function mapVersion(row: {
  id: string;
  version: number;
  definition: string;
  unit: string;
  calculated: boolean;
  formula: string | null;
  periodType: string;
}): MetricVersion {
  return {
    id: row.id,
    version: row.version,
    definition: row.definition,
    unit: row.unit as MetricVersion["unit"],
    calculated: row.calculated,
    formula: row.formula,
    period_type: row.periodType as MetricVersion["period_type"],
    // Schema no longer stores these; keep the MetricVersion shape for callers.
    effective_on: null,
    reason: null,
    created_at: "",
  };
}

function mapMetric(
  row: {
    id: string;
    name: string;
    area: string;
    reportedBy: string;
    source: string | null;
    frequency: string;
    status: string;
    entry: string;
    currentVersion: number;
    retiredAt: Date | string | null;
    updatedAt: Date | string;
  },
  versions: MetricVersion[],
): Metric {
  return {
    id: row.id,
    name: row.name,
    area: row.area as Metric["area"],
    reported_by: row.reportedBy as Metric["reported_by"],
    source: row.source,
    frequency: row.frequency as Metric["frequency"],
    status: row.status as Metric["status"],
    entry: row.entry as Metric["entry"],
    current_version: row.currentVersion,
    retired_at: row.retiredAt ? asIso(row.retiredAt) : null,
    updated_at: asIso(row.updatedAt),
    versions: [...versions].sort((left, right) => right.version - left.version),
  };
}

export async function listMetrics(): Promise<Metric[]> {
  const db = getDb();
  const [metrics, versions] = await Promise.all([db.orm.portal.Metric.all(), db.orm.portal.MetricVersion.all()]);
  const byMetric = new Map<string, MetricVersion[]>();
  for (const version of versions) {
    const list = byMetric.get(version.metricId) ?? [];
    list.push(mapVersion(version));
    byMetric.set(version.metricId, list);
  }
  return metrics
    .map((metric) => mapMetric(metric, byMetric.get(metric.id) ?? []))
    .sort((left, right) => left.name.localeCompare(right.name));
}

export async function getMetric(id: string): Promise<Metric | null> {
  const db = getDb();
  const metric = await db.orm.portal.Metric.where((row) => row.id.eq(id)).first();
  if (!metric) return null;
  const versions = await db.orm.portal.MetricVersion.where((row) => row.metricId.eq(id)).all();
  return mapMetric(metric, versions.map(mapVersion));
}
