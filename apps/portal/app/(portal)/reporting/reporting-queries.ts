"use server";

import { getAccess, callProcedure, currentActorId } from "@/lib/data/client";
import { fieldKey, loadReport, metricsFor, MONTHS, utahDay } from "@/lib/reporting/reporting";
import { formatDay } from "@mc/portal-core/admin/history";
import type { EntryMetric } from "@/components/ReportEntry";
import { resolveOrgPeriod } from "../route-queries";
import { listItems, listProductions, listVenues } from "@mc/portal-core/reporting/items";
import { listMetrics } from "@/lib/admin/metrics";
import { loadEnrollment } from "@/lib/reporting/enrollment";
import { loadTotals } from "@/lib/reporting/totals";
import { equivalentPeriod } from "@/lib/reporting/compare-format";
import { getDb } from "@mc/db";
import { and } from "@prisma/orm-postgres/orm-client";

export async function loadReportingNumbers(orgSlug: string, periodSlug: string) {
  const access = await getAccess();
  const { org, period, periods } = await resolveOrgPeriod(orgSlug, periodSlug);
  if (!access || !org || !period) return null;
  const r = await loadReport(org.id, period.id);
  const name = (id: string | null | undefined) => (id ? (r.names[id] ?? "someone") : "someone");
  const locked = Boolean(r.submission?.locked);
  const title = `${org.short_name} ${period.name}`;
  const shown = metricsFor(r.metrics, org, period);
  const metrics: EntryMetric[] = shown.map(({ metric, version }) => {
    const months = metric.frequency === "monthly" ? MONTHS.map((_, i) => i + 1) : [0];
    return {
      metricId: metric.id,
      name: metric.name,
      unit: version.unit,
      definition: version.definition,
      version: version.version,
      open: metric.status === "open",
      fields: months.map((month) => {
        const v = r.values.find((x) => x.metric_id === metric.id && x.month === month);
        return {
          key: fieldKey(metric.id, month),
          metricId: metric.id,
          month,
          label: month ? `${metric.name}, ${MONTHS[month - 1]}` : metric.name,
          saved: {
            value: v?.value === null || v?.value === undefined ? null : Number(v.value),
            is_estimate: v?.is_estimate ?? false,
            note: v?.note ?? "",
            row_version: v?.row_version ?? 0,
            at: v?.updated_at ?? null,
            by: v ? name(v.updated_by) : null,
          },
          history: v
            ? r.history
                .filter((h) => h.value_id === v.id)
                .map((h) => ({
                  row_version: h.row_version,
                  value: h.value === null ? null : Number(h.value),
                  is_estimate: h.is_estimate,
                  note: h.note,
                  by: name(h.changed_by),
                  at: h.changed_at,
                }))
            : [],
        };
      }),
    };
  });
  return {
    org,
    period,
    periods,
    access: { is_admin: access.is_admin, display_name: access.display_name },
    title,
    range: `${formatDay(period.starts_on)} to ${formatDay(period.ends_on)}.`,
    failed: Boolean(r.failed),
    locked,
    submittedBy: r.submission ? name(r.submission.submitted_by) : null,
    submittedAt: r.submission?.submitted_at ? formatDay(utahDay(r.submission.submitted_at)) : "",
    metrics,
    events: (r.submission?.events ?? []).map((e) => ({
      key: e.created_at + e.action,
      text: `${e.action === "submitted" ? "Submitted" : "Reopened"} by ${name(e.actor_person_id)}, ${formatDay(utahDay(e.created_at))}${e.reason ? `. Why: ${e.reason}` : ""}`,
    })),
  };
}

export async function loadReportingItems(orgSlug: string, periodSlug: string) {
  const { org, period } = await resolveOrgPeriod(orgSlug, periodSlug);
  if (!org || !period) return null;
  if (org.kind !== "ao") return { org, period, society: true as const };
  const [{ items, values, failed }, productions, venues, metrics] = await Promise.all([
    listItems(org.id, period.starts_on, period.ends_on),
    listProductions(org.id),
    listVenues(),
    listMetrics(),
  ]);
  return { org, period, society: false as const, items, values, failed, productions, venues, metrics };
}

export async function loadReportingEnrollment(orgSlug: string, periodSlug: string) {
  const access = await getAccess();
  const { org, period, periods } = await resolveOrgPeriod(orgSlug, periodSlug);
  if (!access || !org || !period) return null;
  if (period.kind !== "calendar_year") return { org, period, periods, access, calendar: false as const };
  const actorId = await currentActorId();
  const lastYear = equivalentPeriod(period, periods);
  const [e, submission, people, participantRows, previousRows] = await Promise.all([
    loadEnrollment(org.id, period.id),
    getDb()
      .orm.portal.ReportSubmission.where((row) => and(row.organizationId.eq(org.id), row.periodId.eq(period.id)))
      .first(),
    callProcedure(actorId, "report_people", { p_org: org.id }).catch(() => []),
    getDb()
      .orm.portal.ReportValue.where((row) => and(row.organizationId.eq(org.id), row.periodId.eq(period.id), row.month.eq(0)))
      .all(),
    lastYear
      ? getDb()
          .orm.portal.EnrollmentCount.where((row) => and(row.organizationId.eq(org.id), row.periodId.eq(lastYear.id)))
          .all()
      : Promise.resolve([]),
  ]);
  return {
    org,
    period,
    periods,
    access: { is_admin: access.is_admin, display_name: access.display_name },
    calendar: true as const,
    lastYear,
    enrollment: e,
    locked: Boolean(submission?.locked),
    people: (people ?? []) as { id: string; display_name: string }[],
    participantRows: participantRows.map((row) => ({
      metric_id: row.metricId,
      value: row.value == null ? null : String(row.value),
      row_version: row.rowVersion,
    })),
    previousRows: previousRows.map((row) => ({
      metric_id: row.metricId,
      category: row.category,
      value: row.value == null ? null : Number(row.value),
      metric_version_id: row.metricVersionId,
    })),
  };
}

export async function loadReportingTotals(orgSlug: string, periodSlug: string) {
  const access = await getAccess();
  const { org, period, periods } = await resolveOrgPeriod(orgSlug, periodSlug);
  if (!access || !org || !period) return null;
  const actorId = await currentActorId();
  const [metrics, submission, people] = await Promise.all([
    listMetrics(),
    getDb()
      .orm.portal.ReportSubmission.where((row) => and(row.organizationId.eq(org.id), row.periodId.eq(period.id)))
      .first(),
    callProcedure(actorId, "report_people", { p_org: org.id }).catch(() => []),
  ]);
  const totals = await loadTotals(org, period, periods, metrics);
  return {
    org,
    period,
    periods,
    access: { display_name: access.display_name },
    locked: Boolean(submission?.locked),
    people: (people ?? []) as { id: string; display_name: string }[],
    totals,
  };
}
