import { callProcedure, currentActorId } from "@/lib/data/client";
import { getDb } from "@mc/db";
import { and, or } from "@prisma/orm-postgres/orm-client";
import { listMetrics } from "@/lib/admin/metrics";
import type { HistoryEntry, OrgLite, PeriodLite, SavedValue } from "@mc/portal-core/reporting/reporting-format";

// Task 2.3: reading one organization's report for one period. The database decides who sees what.

export * from "@mc/portal-core/reporting/reporting-format";

function asIso(value: Date | string) {
  return value instanceof Date ? value.toISOString() : String(value);
}

function asDay(value: Date | string) {
  return asIso(value).slice(0, 10);
}

function num(value: unknown) {
  return value === null || value === undefined ? null : Number(value);
}

export async function myReportOrgs(): Promise<OrgLite[]> {
  const data = await callProcedure(await currentActorId(), "my_report_orgs");
  return (data ?? []) as OrgLite[];
}

// Periods that can hold this organization's numbers: shared years plus its own seasons, grant, and custom periods.
export async function periodsFor(orgId: string): Promise<PeriodLite[]> {
  const rows = await getDb()
    .orm.platform.ReportingPeriod.where((row) =>
      and(row.archivedAt.isNull(), or(row.organizationId.isNull(), row.organizationId.eq(orgId))),
    )
    .all();
  return rows
    .map((row) => ({
      id: row.id,
      kind: row.kind,
      organization_id: row.organizationId,
      name: row.name,
      slug: String(row.slug),
      starts_on: asDay(row.startsOn),
      ends_on: asDay(row.endsOn),
    }))
    .sort((left, right) => right.starts_on.localeCompare(left.starts_on) || left.name.localeCompare(right.name));
}

export type Submission = {
  locked: boolean;
  submitted_by: string | null;
  submitted_at: string | null;
  events: { action: "submitted" | "reopened"; reason: string | null; actor_person_id: string; created_at: string }[];
} | null;

export async function loadReport(orgId: string, periodId: string) {
  const db = getDb();
  const actorId = await currentActorId();
  let valuesFailed = false;
  let historyFailed = false;
  let submissionFailed = false;

  const [metrics, valueRows, submissionRow, people] = await Promise.all([
    listMetrics(),
    Promise.resolve(db.orm.portal.ReportValue.where((row) => and(row.organizationId.eq(orgId), row.periodId.eq(periodId))).all()).catch(
      () => {
        valuesFailed = true;
        return [];
      },
    ),
    Promise.resolve(
      db.orm.portal.ReportSubmission.where((row) => and(row.organizationId.eq(orgId), row.periodId.eq(periodId)))
        .include("events")
        .first(),
    ).catch(() => {
      submissionFailed = true;
      return null;
    }),
    callProcedure(actorId, "report_people", { p_org: orgId }).catch(() => [] as { id: string; display_name: string }[]),
  ]);

  const values: SavedValue[] = valueRows.map((row) => ({
    id: row.id,
    metric_id: row.metricId,
    month: row.month,
    metric_version_id: row.metricVersionId,
    value: num(row.value),
    is_estimate: row.isEstimate,
    note: row.note,
    row_version: row.rowVersion,
    updated_by: row.updatedById,
    updated_at: asIso(row.updatedAt),
  }));

  const valueIds = new Set(values.map((value) => value.id));
  let history: HistoryEntry[] = [];
  try {
    const historyRows = await db.orm.portal.ReportValueHistory.where((row) => row.organizationId.eq(orgId)).all();
    history = historyRows
      .filter((row) => valueIds.has(row.valueId))
      .map((row) => ({
        value_id: row.valueId,
        row_version: row.rowVersion,
        value: num(row.value),
        is_estimate: row.isEstimate,
        note: row.note,
        changed_by: row.changedById,
        changed_at: asIso(row.changedAt),
      }))
      .sort((left, right) => right.row_version - left.row_version);
  } catch {
    historyFailed = true;
  }

  const names: Record<string, string> = {};
  for (const person of (people ?? []) as { id: string; display_name: string }[]) names[person.id] = person.display_name;

  let submission: Submission = null;
  if (submissionRow) {
    const events = [...(submissionRow.events ?? [])]
      .map((event) => ({
        action: event.action as "submitted" | "reopened",
        reason: event.reason,
        actor_person_id: event.actorUserId,
        created_at: asIso(event.createdAt),
      }))
      .sort((left, right) => right.created_at.localeCompare(left.created_at));
    submission = {
      locked: submissionRow.locked,
      submitted_by: submissionRow.submittedById,
      submitted_at: submissionRow.submittedAt ? asIso(submissionRow.submittedAt) : null,
      events,
    };
  }

  return {
    metrics,
    values,
    history,
    submission,
    names,
    failed: Boolean(valuesFailed || historyFailed || submissionFailed),
  };
}
