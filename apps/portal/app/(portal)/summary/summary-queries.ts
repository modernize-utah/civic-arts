"use server";

import { callProcedure, currentActorId, getAccess } from "@/lib/data/client";
import { getDb } from "@mc/db";
import { listMetrics } from "@/lib/admin/metrics";
import { periodsFor, type PeriodLite } from "@/lib/reporting/reporting";
import { loadTotals } from "@/lib/reporting/totals";
import { loadEnrollment } from "@/lib/reporting/enrollment";
import { budgetSummary } from "@/lib/finance/budgets";
import { volunteerTotals } from "@/lib/volunteers/volunteers";
import { findPeriodByRoute } from "@mc/portal-core/period-slug";
import { resolveOrgPeriod } from "../route-queries";
import type { OrgFigures } from "@/lib/summary/combine";

function asDay(value: Date | string | null | undefined) {
  if (value == null) return null;
  const iso = value instanceof Date ? value.toISOString() : String(value);
  return iso.slice(0, 10);
}

export async function calendarYears(): Promise<PeriodLite[]> {
  const yearRows = await getDb().orm.platform.ReportingPeriod.where((row) => row.kind.eq("calendar_year")).all();
  return [...yearRows]
    .filter((p) => !p.archivedAt)
    .sort((a, b) => asDay(b.startsOn)!.localeCompare(asDay(a.startsOn)!))
    .map((p) => ({
      id: p.id,
      kind: p.kind as PeriodLite["kind"],
      organization_id: p.organizationId,
      name: p.name,
      slug: String(p.slug),
      starts_on: asDay(p.startsOn)!,
      ends_on: asDay(p.endsOn)!,
    }));
}

export async function loadOneOrgSummary(orgSlug: string, periodSlug: string) {
  const { org, period } = await resolveOrgPeriod(orgSlug, periodSlug, "calendar_year");
  if (!org || !period) return null;
  const [periods, metrics] = await Promise.all([periodsFor(org.id), listMetrics()]);
  const fy = periods
    .filter((p) => p.kind === "fiscal_year" && p.ends_on >= period.starts_on && p.ends_on <= period.ends_on)
    .sort((a, b) => b.ends_on.localeCompare(a.ends_on))[0];
  const nfy = periods.find((p) => p.kind === "fiscal_year" && p.starts_on >= period.starts_on && p.starts_on <= period.ends_on);
  const [totals, enrollment, vol, fin, next] = await Promise.all([
    loadTotals(org, period, periods, metrics),
    loadEnrollment(org.id, period.id),
    volunteerTotals(org.id, period.starts_on, period.ends_on),
    fy ? budgetSummary(org.id, fy.id) : Promise.resolve(null),
    nfy ? budgetSummary(org.id, nfy.id) : Promise.resolve(null),
  ]);
  return { org, year: period, metrics, totals, enrollment, vol, fin, next, fy: fy ?? null, nfy: nfy ?? null };
}

export async function loadCombinedSummary(periodSlug: string) {
  const access = await getAccess();
  if (!access?.sees_combined) return null;
  const years = await calendarYears();
  const year = findPeriodByRoute(years, periodSlug);
  if (!year) return null;
  let data: unknown = null;
  try {
    data = await callProcedure(await currentActorId(), "combined_summary", { p_year: year.id });
  } catch {
    data = null;
  }
  if (!data) return { year, failed: true as const };
  const c = data as { fiscal_year: { name: string } | null; next_fiscal_year: { name: string } | null; orgs: OrgFigures[] };
  return { year, failed: false as const, fiscal_year: c.fiscal_year, next_fiscal_year: c.next_fiscal_year, orgs: c.orgs };
}
