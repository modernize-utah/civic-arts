"use client";

import { usePathname } from "next/navigation";
import { OrgPeriodPicker } from "@/components/OrgPeriodPicker";
import {
  annualPath,
  annualRoute,
  annualYearsPath,
  annualYearsRoute,
  boardPath,
  boardPresentPath,
  boardPresentRoute,
  boardResultsPath,
  boardResultsRoute,
  boardRoute,
  budgetsPath,
  budgetsRoute,
  checkinsPath,
  checkinsRoute,
  reportingPath,
  reportingRoute,
  reviewPath,
  reviewRoute,
  summaryPath,
  summaryRoute,
  volunteersPath,
  volunteersRoute,
} from "@/lib/org-routes";
import { YearPicker } from "@/components/OrgPeriodPicker";
import { calendarPeriods, financePeriodsForOrgSlug, periodsForOrgSlug, type RouteOrg } from "@/app/(portal)/route-queries";

export function BudgetsPicker(props: { orgs: RouteOrg[]; orgSlug?: string; periodSlug?: string }) {
  const route = budgetsRoute(usePathname());
  return (
    <OrgPeriodPicker
      orgs={props.orgs}
      orgSlug={route.orgSlug ?? props.orgSlug}
      periodSlug={route.periodSlug ?? props.periodSlug}
      periodLabel="Fiscal year"
      orgHref={(slug) => budgetsPath(slug)}
      periodHref={(org, period) => budgetsPath(org, period)}
      loadPeriods={(slug) => financePeriodsForOrgSlug(slug)}
      emptyPeriodHint="There are no fiscal-year periods yet. An administrator adds them on Reporting periods."
      autoPeriod
    />
  );
}

export function VolunteersPicker(props: { orgs: RouteOrg[]; orgSlug?: string; periodSlug?: string }) {
  const route = volunteersRoute(usePathname());
  return (
    <OrgPeriodPicker
      orgs={props.orgs}
      orgSlug={route.orgSlug ?? props.orgSlug}
      periodSlug={route.periodSlug ?? props.periodSlug}
      periodLabel="Calendar year"
      orgHref={(slug) => volunteersPath(slug)}
      periodHref={(org, period) => volunteersPath(org, period)}
      loadPeriods={(slug) => periodsForOrgSlug(slug, "calendar_year")}
      emptyPeriodHint="There are no calendar-year periods yet. An administrator adds them on Reporting periods."
      autoPeriod
    />
  );
}

export function SummaryPicker(props: { orgs: RouteOrg[]; orgSlug?: string; periodSlug?: string; combined?: boolean }) {
  const route = summaryRoute(usePathname());
  return (
    <OrgPeriodPicker
      orgs={props.orgs}
      orgSlug={route.orgSlug ?? props.orgSlug}
      periodSlug={route.periodSlug ?? props.periodSlug}
      periodLabel="Calendar year"
      extraOrgs={props.combined ? [{ value: "all", label: "All organizations (combined CASWJ view)" }] : undefined}
      orgHref={(slug) => summaryPath(slug)}
      periodHref={(org, period) => summaryPath(org, period)}
      loadPeriods={(slug) => (slug === "all" ? calendarPeriods() : periodsForOrgSlug(slug, "calendar_year"))}
    />
  );
}

export function CheckinsPicker(props: { orgs: RouteOrg[]; orgSlug?: string; month?: string }) {
  const route = checkinsRoute(usePathname());
  return (
    <OrgPeriodPicker
      orgs={props.orgs}
      orgSlug={route.orgSlug ?? props.orgSlug}
      month={route.month ?? props.month}
      orgHref={(slug) => checkinsPath(slug)}
      monthHref={(org, month) => checkinsPath(org, month)}
    />
  );
}

export function AnnualPicker(props: { orgs: RouteOrg[]; orgSlug?: string; year?: string; years: { value: string; label: string }[] }) {
  const route = annualRoute(usePathname());
  return (
    <OrgPeriodPicker
      orgs={props.orgs}
      orgSlug={route.orgSlug ?? props.orgSlug}
      year={route.year ?? props.year}
      years={props.years}
      orgHref={(slug) => annualPath(slug)}
      yearHref={(org, year) => annualPath(org, year)}
    />
  );
}

export function BoardYearPicker({ years, year }: { years: { value: string; label: string }[]; year?: string }) {
  const route = boardRoute(usePathname());
  return <YearPicker years={years} year={route.year ?? year} href={(next) => boardPath(next)} />;
}

export function ReviewYearPicker({ years, year }: { years: { value: string; label: string }[]; year?: string }) {
  const route = reviewRoute(usePathname());
  return <YearPicker years={years} year={route.year ?? year} href={(next) => reviewPath(next)} />;
}

export function AnnualYearsPicker({ years, year }: { years: { value: string; label: string }[]; year?: string }) {
  const route = annualYearsRoute(usePathname());
  return <YearPicker years={years} year={route.year ?? year} href={(next) => annualYearsPath(next)} label="Year" />;
}

export function BoardResultsPicker(props: { orgs: RouteOrg[]; orgSlug?: string; year?: string; years: { value: string; label: string }[] }) {
  const route = boardResultsRoute(usePathname());
  const year = route.year ?? props.year;
  return (
    <OrgPeriodPicker
      orgs={props.orgs}
      orgSlug={route.orgSlug ?? props.orgSlug}
      year={year}
      years={props.years}
      orgHref={(slug) => boardResultsPath(slug, year)}
      yearHref={(org, next) => boardResultsPath(org, next)}
    />
  );
}

export function BoardPresentPicker(props: { orgs: RouteOrg[]; orgSlug?: string; year?: string; years: { value: string; label: string }[] }) {
  const route = boardPresentRoute(usePathname());
  const year = route.year ?? props.year;
  return (
    <OrgPeriodPicker
      orgs={props.orgs}
      orgSlug={route.orgSlug ?? props.orgSlug}
      year={year}
      years={props.years}
      orgHref={(slug) => boardPresentPath(slug, year)}
      yearHref={(org, next) => boardPresentPath(org, next)}
    />
  );
}

export function ReportingPicker({ orgs, orgSlug, periodSlug }: { orgs: RouteOrg[]; orgSlug?: string; periodSlug?: string }) {
  const route = reportingRoute(usePathname());
  return (
    <OrgPeriodPicker
      orgs={orgs}
      orgSlug={route.orgSlug ?? orgSlug}
      periodSlug={route.periodSlug ?? periodSlug}
      orgHref={(slug) => reportingPath(slug)}
      periodHref={(org, period) => reportingPath(org, period)}
      loadPeriods={(slug) => periodsForOrgSlug(slug)}
      emptyPeriodHint="There are no reporting periods yet. An administrator adds them on Reporting periods."
    />
  );
}
