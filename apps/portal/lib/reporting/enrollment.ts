import { createClient } from "@/lib/data/client";
import { listMetrics } from "@/lib/admin/metrics";
import type { BreakdownRole } from "./enrollment-format";

// Task 2.4b: reading one organization's enrollment counts for one calendar year. The database decides
// who sees what.

export * from "./enrollment-format";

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

export async function loadEnrollment(orgId: string, periodId: string) {
  const db = await createClient();
  const [metrics, counts, history, imports] = await Promise.all([
    listMetrics(),
    db
      .from("enrollment_counts")
      .select("id, metric_id, category, value, metric_version_id, is_estimate, note, row_version, updated_by, updated_at")
      .eq("organization_id", orgId)
      .eq("period_id", periodId),
    db
      .from("enrollment_count_history")
      .select("count_id, row_version, value, is_estimate, note, source, changed_by, changed_at, enrollment_counts!inner(period_id)")
      .eq("organization_id", orgId)
      .eq("enrollment_counts.period_id", periodId)
      .order("row_version", { ascending: false }),
    db
      .from("enrollment_imports")
      .select("id, rows_counted, rows_skipped, created_by, created_at")
      .eq("organization_id", orgId)
      .eq("period_id", periodId)
      .order("created_at", { ascending: false }),
  ]);
  return {
    metrics,
    counts: (counts.data ?? []) as EnrollmentCount[],
    history: ((history.data ?? []) as (EnrollmentHistory & { enrollment_counts?: unknown })[]).map(
      ({ enrollment_counts: _c, ...h }) => h,
    ),
    imports: (imports.data ?? []) as EnrollmentImport[],
    failed: Boolean(counts.error || history.error || imports.error),
  };
}
