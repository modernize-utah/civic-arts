"use client";

import { OrgPeriodPicker } from "@/components/OrgPeriodPicker";
import { annualPath, annualYearsPath, boardPath, boardPresentPath, boardResultsPath, budgetsPath, checkinsPath, reportingPath, reviewPath, summaryPath, volunteersPath } from "@/lib/org-routes";
import { YearPicker } from "@/components/OrgPeriodPicker";
import { calendarPeriods, financePeriodsForOrgSlug, periodsForOrgSlug, type RouteOrg } from "@/app/(portal)/route-queries";

export function BudgetsPicker(props: { orgs: RouteOrg[]; orgSlug?: string; periodSlug?: string }) {
  return (
    <OrgPeriodPicker
      {...props}
      periodLabel="Fiscal year"
      orgHref={(slug) => budgetsPath(slug)}
      periodHref={(org, period) => budgetsPath(org, period)}
      loadPeriods={(slug) => financePeriodsForOrgSlug(slug)}
      emptyPeriodHint="There are no fiscal-year periods yet. An administrator adds them on Reporting periods."
    />
  );
}

export function VolunteersPicker(props: { orgs: RouteOrg[]; orgSlug?: string; periodSlug?: string }) {
  return (
    <OrgPeriodPicker
      {...props}
      periodLabel="Calendar year"
      orgHref={(slug) => volunteersPath(slug)}
      periodHref={(org, period) => volunteersPath(org, period)}
      loadPeriods={(slug) => periodsForOrgSlug(slug, "calendar_year")}
      emptyPeriodHint="There are no calendar-year periods yet. An administrator adds them on Reporting periods."
    />
  );
}

export function SummaryPicker(props: { orgs: RouteOrg[]; orgSlug?: string; periodSlug?: string; combined?: boolean }) {
  return (
    <OrgPeriodPicker
      orgs={props.orgs}
      orgSlug={props.orgSlug}
      periodSlug={props.periodSlug}
      periodLabel="Calendar year"
      extraOrgs={props.combined ? [{ value: "all", label: "All organizations (combined CASWJ view)" }] : undefined}
      orgHref={(slug) => summaryPath(slug)}
      periodHref={(org, period) => summaryPath(org, period)}
      loadPeriods={(slug) => (slug === "all" ? calendarPeriods() : periodsForOrgSlug(slug, "calendar_year"))}
    />
  );
}

export function CheckinsPicker(props: { orgs: RouteOrg[]; orgSlug?: string; month?: string }) {
  return (
    <OrgPeriodPicker
      orgs={props.orgs}
      orgSlug={props.orgSlug}
      month={props.month}
      orgHref={(slug) => checkinsPath(slug)}
      monthHref={(org, month) => checkinsPath(org, month)}
    />
  );
}

export function AnnualPicker(props: { orgs: RouteOrg[]; orgSlug?: string; year?: string; years: { value: string; label: string }[] }) {
  return (
    <OrgPeriodPicker
      orgs={props.orgs}
      orgSlug={props.orgSlug}
      year={props.year}
      years={props.years}
      orgHref={(slug) => annualPath(slug)}
      yearHref={(org, year) => annualPath(org, year)}
    />
  );
}

export function BoardYearPicker({ years, year }: { years: { value: string; label: string }[]; year?: string }) {
  return <YearPicker years={years} year={year} href={(next) => boardPath(next)} />;
}

export function ReviewYearPicker({ years, year }: { years: { value: string; label: string }[]; year?: string }) {
  return <YearPicker years={years} year={year} href={(next) => reviewPath(next)} />;
}

export function AnnualYearsPicker({ years, year }: { years: { value: string; label: string }[]; year?: string }) {
  return <YearPicker years={years} year={year} href={(next) => annualYearsPath(next)} label="Year" />;
}

export function BoardResultsPicker(props: { orgs: RouteOrg[]; orgSlug?: string; year?: string; years: { value: string; label: string }[] }) {
  return (
    <OrgPeriodPicker
      orgs={props.orgs}
      orgSlug={props.orgSlug}
      year={props.year}
      years={props.years}
      orgHref={(slug) => boardResultsPath(slug, props.year)}
      yearHref={(org, year) => boardResultsPath(org, year)}
    />
  );
}

export function BoardPresentPicker(props: { orgs: RouteOrg[]; orgSlug?: string; year?: string; years: { value: string; label: string }[] }) {
  return (
    <OrgPeriodPicker
      orgs={props.orgs}
      orgSlug={props.orgSlug}
      year={props.year}
      years={props.years}
      orgHref={(slug) => boardPresentPath(slug, props.year)}
      yearHref={(org, year) => boardPresentPath(org, year)}
    />
  );
}
