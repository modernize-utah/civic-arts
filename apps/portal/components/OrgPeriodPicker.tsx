"use client";

import { useQuery } from "@tanstack/react-query";
import { useRouter } from "next/navigation";
import { fieldClass, filtersClass, hintClass, selectClass, inputClass } from "@mc/portal-core/ui-classes";
import { orgRouteKey } from "@mc/portal-core/org-slug";
import { periodRouteKey } from "@mc/portal-core/period-slug";
import type { PeriodLite } from "@mc/portal-core/reporting/reporting-format";
import type { RouteOrg } from "@/app/(portal)/route-queries";

type PeriodOption = { value: string; label: string };

export function OrgPeriodPicker({
  orgs,
  orgSlug,
  periodSlug,
  orgHref,
  periodHref,
  loadPeriods,
  periodLabel = "Period",
  extraOrgs,
  month,
  monthHref,
  year,
  years,
  yearHref,
  emptyPeriodHint,
}: {
  orgs: RouteOrg[];
  orgSlug?: string;
  periodSlug?: string;
  orgHref: (orgSlug: string) => string;
  periodHref?: (orgSlug: string, periodSlug: string) => string;
  loadPeriods?: (orgSlug: string) => Promise<{ periods: PeriodLite[] } | PeriodLite[]>;
  periodLabel?: string;
  extraOrgs?: { value: string; label: string }[];
  month?: string;
  monthHref?: (orgSlug: string, month: string) => string;
  year?: string;
  years?: { value: string; label: string }[];
  yearHref?: (orgSlug: string, year: string) => string;
  emptyPeriodHint?: string;
}) {
  const router = useRouter();
  const periodsQuery = useQuery({
    queryKey: ["periods", orgSlug, periodLabel],
    queryFn: async () => {
      if (!orgSlug || !loadPeriods) return [] as PeriodLite[];
      const result = await loadPeriods(orgSlug);
      return Array.isArray(result) ? result : result.periods;
    },
    enabled: Boolean(orgSlug && loadPeriods),
  });
  const periods = periodsQuery.data ?? [];
  const periodOptions: PeriodOption[] = periods.map((p) => ({ value: periodRouteKey(p), label: p.name }));
  const chosenOrg = orgs.find((o) => orgRouteKey(o) === orgSlug || o.slug === orgSlug || o.id === orgSlug);

  return (
    <div data-ui="filters" className={filtersClass} aria-label="Choose an organization and period">
      <div data-ui="field" className={fieldClass}>
        <label htmlFor="route-org">Organization</label>
        <select
          id="route-org"
          value={orgSlug ?? ""}
          required
          className={selectClass}
          onChange={(event) => {
            const next = event.target.value;
            if (next) router.push(orgHref(next));
          }}
        >
          {!orgSlug && <option value="">Choose</option>}
          {extraOrgs?.map((o) => (
            <option key={o.value} value={o.value}>
              {o.label}
            </option>
          ))}
          {orgs.map((o) => (
            <option key={o.id} value={orgRouteKey(o)}>
              {o.name}
            </option>
          ))}
        </select>
      </div>
      {orgSlug && loadPeriods && periodHref && (
        <div data-ui="field" className={fieldClass}>
          <label htmlFor="route-period">{periodLabel}</label>
          <select
            id="route-period"
            value={periodSlug ?? ""}
            required
            className={selectClass}
            disabled={periodsQuery.isLoading}
            onChange={(event) => {
              const next = event.target.value;
              if (next) router.push(periodHref(orgSlug, next));
            }}
          >
            {!periodSlug && <option value="">Choose</option>}
            {periodOptions.map((p) => (
              <option key={p.value} value={p.value}>
                {p.label}
              </option>
            ))}
          </select>
          {periodsQuery.isLoading && (
            <p data-ui="hint" className={hintClass}>
              Loading periods…
            </p>
          )}
          {!periodsQuery.isLoading && periods.length === 0 && emptyPeriodHint && (
            <p data-ui="hint" className={hintClass}>
              {emptyPeriodHint}
            </p>
          )}
        </div>
      )}
      {orgSlug && monthHref && (
        <div data-ui="field" className={fieldClass}>
          <label htmlFor="route-month">Month</label>
          <input
            id="route-month"
            type="month"
            value={month ?? ""}
            required
            className={inputClass}
            onChange={(event) => {
              const next = event.target.value;
              if (next) router.push(monthHref(orgSlug, next));
            }}
          />
        </div>
      )}
      {orgSlug && years && yearHref && (
        <div data-ui="field" className={fieldClass}>
          <label htmlFor="route-year">Report year</label>
          <select
            id="route-year"
            value={year ?? ""}
            className={selectClass}
            onChange={(event) => {
              const next = event.target.value;
              if (next) router.push(yearHref(orgSlug, next));
            }}
          >
            {!year && <option value="">Choose</option>}
            {years.map((y) => (
              <option key={y.value} value={y.value}>
                {y.label}
              </option>
            ))}
          </select>
        </div>
      )}
      {!chosenOrg && orgSlug && orgSlug !== "all" && (
        <p data-ui="hint" className={hintClass}>
          That organization is not available.
        </p>
      )}
    </div>
  );
}

export function YearPicker({
  years,
  year,
  href,
  label = "Report year",
}: {
  years: { value: string; label: string }[];
  year?: string;
  href: (year: string) => string;
  label?: string;
}) {
  const router = useRouter();
  return (
    <div data-ui="filters" className={filtersClass} aria-label={`Choose a ${label.toLowerCase()}`}>
      <div data-ui="field" className={fieldClass}>
        <label htmlFor="route-year-only">{label}</label>
        <select
          id="route-year-only"
          value={year ?? ""}
          className={selectClass}
          onChange={(event) => {
            const next = event.target.value;
            if (next) router.push(href(next));
          }}
        >
          {!year && <option value="">Choose</option>}
          {years.map((y) => (
            <option key={y.value} value={y.value}>
              {y.label}
            </option>
          ))}
        </select>
      </div>
    </div>
  );
}
