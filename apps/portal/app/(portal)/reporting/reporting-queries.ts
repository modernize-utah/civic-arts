"use server";

import { getAccess } from "@/lib/data/client";
import { fieldKey, loadReport, metricsFor, MONTHS, utahDay } from "@/lib/reporting/reporting";
import { formatDay } from "@mc/portal-core/admin/history";
import type { EntryMetric } from "@/components/ReportEntry";
import { resolveOrgPeriod } from "../route-queries";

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
