"use server";

import { getAccess } from "@/lib/data/client";
import { myFinanceOrgs } from "@/lib/finance/budgets";
import { myReportOrgs, periodsFor } from "@/lib/reporting/reporting";
import { findOrgByRoute, orgRouteKey } from "@mc/portal-core/org-slug";
import { findPeriodByRoute, periodRouteKey } from "@mc/portal-core/period-slug";
import type { OrgLite, PeriodLite } from "@mc/portal-core/reporting/reporting-format";
import { callProcedure, currentActorId } from "@/lib/data/client";

export type RouteOrg = { id: string; name: string; short_name: string; slug: string; kind: "society" | "ao"; can_submit: boolean; can_enter: boolean };

function asOrg(org: { id: string; name: string; short_name: string; slug?: string; kind?: "society" | "ao"; can_submit?: boolean; can_enter?: boolean }): RouteOrg {
  return {
    id: org.id,
    name: org.name,
    short_name: org.short_name,
    slug: org.slug ? String(org.slug) : org.id,
    kind: org.kind ?? "ao",
    can_submit: Boolean(org.can_submit),
    can_enter: Boolean(org.can_enter),
  };
}

export async function reportingOrgs(): Promise<RouteOrg[]> {
  return (await myReportOrgs()).map(asOrg);
}

export async function financeOrgs(): Promise<RouteOrg[]> {
  return (await myFinanceOrgs()).map(asOrg);
}

export async function checkinOrgs(): Promise<RouteOrg[]> {
  const rows = ((await callProcedure(await currentActorId(), "my_checkin_orgs").catch(() => [])) ?? []) as RouteOrg[];
  return rows.map(asOrg);
}

export async function annualOrgsForYear(year: number): Promise<RouteOrg[]> {
  const rows = ((await callProcedure(await currentActorId(), "my_annual_orgs", { p_year: year }).catch(() => [])) ?? []) as RouteOrg[];
  return rows.map(asOrg);
}

export async function periodsForOrgSlug(orgSlug: string, kind?: PeriodLite["kind"] | PeriodLite["kind"][]): Promise<{ org: RouteOrg | null; periods: PeriodLite[] }> {
  const orgs = await myReportOrgs();
  const org = findOrgByRoute(orgs, orgSlug);
  if (!org) return { org: null, periods: [] };
  const kinds = kind ? (Array.isArray(kind) ? kind : [kind]) : null;
  const periods = (await periodsFor(org.id)).filter((p) => !kinds || kinds.includes(p.kind));
  return { org: asOrg(org), periods };
}

export async function calendarPeriods(): Promise<PeriodLite[]> {
  const orgs = await myReportOrgs();
  if (orgs.length === 0) return [];
  return (await periodsFor(orgs[0].id)).filter((p) => p.kind === "calendar_year");
}

export async function financePeriodsForOrgSlug(orgSlug: string): Promise<{ org: RouteOrg | null; periods: PeriodLite[] }> {
  const orgs = await myFinanceOrgs();
  const org = findOrgByRoute(orgs, orgSlug);
  if (!org) return { org: null, periods: [] };
  const periods = (await periodsFor(org.id)).filter((p) => p.kind === "fiscal_year");
  return { org: asOrg(org), periods };
}

export async function resolveOrgPeriod(orgSlug: string, periodSlug: string, kind?: PeriodLite["kind"] | PeriodLite["kind"][]) {
  const { org, periods } = await periodsForOrgSlug(orgSlug, kind);
  const period = findPeriodByRoute(periods, periodSlug) ?? null;
  return { org, periods, period, orgKey: org ? orgRouteKey(org) : orgSlug, periodKey: period ? periodRouteKey(period) : periodSlug };
}

export async function resolveFinanceOrgPeriod(orgSlug: string, periodSlug: string) {
  const { org, periods } = await financePeriodsForOrgSlug(orgSlug);
  const period = findPeriodByRoute(periods, periodSlug) ?? null;
  return { org, periods, period, orgKey: org ? orgRouteKey(org) : orgSlug, periodKey: period ? periodRouteKey(period) : periodSlug };
}

export async function portalAccess() {
  const access = await getAccess();
  if (!access) return null;
  return {
    is_admin: access.is_admin,
    display_name: access.display_name,
    person_id: access.person_id,
    sees_combined: Boolean(access.sees_combined),
    sees_staff_review: Boolean(access.sees_staff_review),
    sees_board: Boolean(access.sees_board),
  };
}
