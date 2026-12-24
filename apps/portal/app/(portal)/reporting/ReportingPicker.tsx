"use client";

import { OrgPeriodPicker } from "@/components/OrgPeriodPicker";
import { reportingPath } from "@/lib/org-routes";
import { periodsForOrgSlug, type RouteOrg } from "../route-queries";

export function ReportingPicker({ orgs, orgSlug, periodSlug }: { orgs: RouteOrg[]; orgSlug?: string; periodSlug?: string }) {
  return (
    <OrgPeriodPicker
      orgs={orgs}
      orgSlug={orgSlug}
      periodSlug={periodSlug}
      orgHref={(slug) => reportingPath(slug)}
      periodHref={(org, period) => reportingPath(org, period)}
      loadPeriods={(slug) => periodsForOrgSlug(slug)}
      emptyPeriodHint="There are no reporting periods yet. An administrator adds them on Reporting periods."
    />
  );
}
