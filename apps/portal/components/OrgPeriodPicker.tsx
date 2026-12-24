"use client";

import { useEffect, useState, useTransition } from "react";
import { useQuery } from "@tanstack/react-query";
import { useRouter } from "next/navigation";
import { fieldClass, filtersClass, hintClass, selectClass, inputClass } from "@mc/portal-core/ui-classes";
import { orgRouteKey } from "@mc/portal-core/org-slug";
import { periodRouteKey } from "@mc/portal-core/period-slug";
import type { PeriodLite } from "@mc/portal-core/reporting/reporting-format";
import type { RouteOrg } from "@/app/(portal)/route-queries";

type PeriodOption = { value: string; label: string };

type Draft = { org: string; period: string; month: string; year: string };

function draftFrom(orgSlug?: string, periodSlug?: string, month?: string, year?: string): Draft {
  return { org: orgSlug ?? "", period: periodSlug ?? "", month: month ?? "", year: year ?? "" };
}

function destinationParts(href: string) {
  return href.split("?")[0].split("#")[0].split("/").filter(Boolean);
}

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
  autoPeriod,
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
  autoPeriod?: boolean;
}) {
  const router = useRouter();
  const [, startTransition] = useTransition();
  const route = draftFrom(orgSlug, periodSlug, month, year);
  const [draft, setDraft] = useState(route);

  useEffect(() => {
    setDraft(draftFrom(orgSlug, periodSlug, month, year));
  }, [orgSlug, periodSlug, month, year]);

  const currentOrg = draft.org;
  const periodsQuery = useQuery({
    queryKey: ["periods", currentOrg, periodLabel],
    queryFn: async () => {
      if (!currentOrg || !loadPeriods) return [] as PeriodLite[];
      const result = await loadPeriods(currentOrg);
      if (Array.isArray(result)) return result;
      return Array.isArray(result?.periods) ? result.periods : [];
    },
    enabled: Boolean(currentOrg && loadPeriods),
  });
  const periods = Array.isArray(periodsQuery.data) ? periodsQuery.data : [];
  const periodOptions: PeriodOption[] = periods.map((p) => ({ value: periodRouteKey(p), label: p.name }));
  const chosenOrg = orgs.find((o) => orgRouteKey(o) === currentOrg || o.slug === currentOrg || o.id === currentOrg);

  useEffect(() => {
    if (!autoPeriod || !currentOrg || draft.period || !periodHref || periodsQuery.isLoading) return;
    if (periods.length === 1) {
      const only = periodRouteKey(periods[0]);
      setDraft((d) => ({ ...d, period: only }));
      startTransition(() => router.replace(periodHref(currentOrg, only), { scroll: false }));
    }
  }, [autoPeriod, currentOrg, draft.period, periodHref, periods, periodsQuery.isLoading, router, startTransition]);

  function go(href: string, next: Partial<Draft>) {
    setDraft((d) => ({ ...d, ...next }));
    startTransition(() => router.push(href, { scroll: false }));
  }

  return (
    <div data-ui="filters" className={filtersClass} aria-label="Choose an organization and period">
      <div data-ui="field" className={fieldClass}>
        <label htmlFor="route-org">Organization</label>
        <select
          id="route-org"
          value={currentOrg}
          required
          className={selectClass}
          onChange={(event) => {
            const next = event.target.value;
            if (!next) return;
            const href = orgHref(next);
            const parts = destinationParts(href);
            const last = parts[parts.length - 1] ?? "";
            go(href, {
              org: next,
              period: periodHref && last !== next ? last : "",
              month: monthHref && last !== next ? last : "",
              year: yearHref && last !== next ? last : "",
            });
          }}
        >
          {!currentOrg && <option value="">Choose</option>}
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
      {currentOrg && loadPeriods && periodHref && (
        <div data-ui="field" className={fieldClass}>
          <label htmlFor="route-period">{periodLabel}</label>
          <select
            id="route-period"
            value={draft.period}
            required
            className={selectClass}
            disabled={periodsQuery.isLoading}
            onChange={(event) => {
              const next = event.target.value;
              if (next) go(periodHref(currentOrg, next), { period: next });
            }}
          >
            {!draft.period && <option value="">Choose</option>}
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
      {currentOrg && monthHref && (
        <div data-ui="field" className={fieldClass}>
          <label htmlFor="route-month">Month</label>
          <input
            id="route-month"
            type="month"
            value={draft.month}
            required
            className={inputClass}
            onChange={(event) => {
              const next = event.target.value;
              if (next) go(monthHref(currentOrg, next), { month: next });
            }}
          />
        </div>
      )}
      {currentOrg && years && yearHref && (
        <div data-ui="field" className={fieldClass}>
          <label htmlFor="route-year">Report year</label>
          <select
            id="route-year"
            value={draft.year}
            className={selectClass}
            onChange={(event) => {
              const next = event.target.value;
              if (next) go(yearHref(currentOrg, next), { year: next });
            }}
          >
            {!draft.year && <option value="">Choose</option>}
            {years.map((y) => (
              <option key={y.value} value={y.value}>
                {y.label}
              </option>
            ))}
          </select>
        </div>
      )}
      {!chosenOrg && currentOrg && currentOrg !== "all" && (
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
  const [, startTransition] = useTransition();
  const [draft, setDraft] = useState(year ?? "");

  useEffect(() => {
    setDraft(year ?? "");
  }, [year]);

  return (
    <div data-ui="filters" className={filtersClass} aria-label={`Choose a ${label.toLowerCase()}`}>
      <div data-ui="field" className={fieldClass}>
        <label htmlFor="route-year-only">{label}</label>
        <select
          id="route-year-only"
          value={draft}
          className={selectClass}
          onChange={(event) => {
            const next = event.target.value;
            if (!next) return;
            setDraft(next);
            startTransition(() => router.push(href(next), { scroll: false }));
          }}
        >
          {!draft && <option value="">Choose</option>}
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
