import { createClient } from "@/lib/data/client";
import { listMetrics } from "@/lib/admin/metrics";
import type { HistoryEntry, OrgLite, PeriodLite, SavedValue } from "./reporting-format";

// Task 2.3: reading one organization's report for one period. The database decides who sees what.

export * from "./reporting-format";

export async function myReportOrgs(): Promise<OrgLite[]> {
  const db = await createClient();
  const { data } = await db.rpc("my_report_orgs");
  return (data ?? []) as OrgLite[];
}

// Periods that can hold this organization's numbers: shared years plus its own seasons, grant, and custom periods.
export async function periodsFor(orgId: string): Promise<PeriodLite[]> {
  const db = await createClient();
  const { data } = await db
    .from("reporting_periods")
    .select("id, kind, organization_id, name, starts_on, ends_on")
    .is("archived_at", null)
    .or(`organization_id.is.null,organization_id.eq.${orgId}`)
    .order("starts_on", { ascending: false })
    .order("name");
  return (data ?? []) as PeriodLite[];
}

export type Submission = {
  locked: boolean;
  submitted_by: string | null;
  submitted_at: string | null;
  events: { action: "submitted" | "reopened"; reason: string | null; actor_person_id: string; created_at: string }[];
} | null;

export async function loadReport(orgId: string, periodId: string) {
  const db = await createClient();
  const [metrics, values, history, submission, people] = await Promise.all([
    listMetrics(),
    db
      .from("report_values")
      .select("id, metric_id, month, metric_version_id, value, is_estimate, note, row_version, updated_by, updated_at")
      .eq("organization_id", orgId)
      .eq("period_id", periodId),
    db
      .from("report_value_history")
      .select("value_id, row_version, value, is_estimate, note, changed_by, changed_at, report_values!inner(period_id)")
      .eq("organization_id", orgId)
      .eq("report_values.period_id", periodId)
      .order("row_version", { ascending: false }),
    db
      .from("report_submissions")
      .select("locked, submitted_by, submitted_at, events:report_submission_events(action, reason, actor_person_id, created_at)")
      .eq("organization_id", orgId)
      .eq("period_id", periodId)
      .maybeSingle(),
    db.rpc("report_people", { p_org: orgId }),
  ]);
  const names: Record<string, string> = {};
  for (const p of (people.data ?? []) as { id: string; display_name: string }[]) names[p.id] = p.display_name;
  const sub = submission.data as Submission;
  if (sub) sub.events = [...sub.events].sort((a, b) => b.created_at.localeCompare(a.created_at));
  return {
    metrics,
    values: (values.data ?? []) as SavedValue[],
    history: ((history.data ?? []) as (HistoryEntry & { report_values?: unknown })[]).map(({ report_values: _r, ...h }) => h),
    submission: sub,
    names,
    failed: Boolean(values.error || history.error || submission.error),
  };
}
