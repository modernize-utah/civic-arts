import { redirect } from "next/navigation";
import { findOrgByRoute, orgRouteKey } from "@mc/portal-core/org-slug";
import { findPeriodByRoute, periodRouteKey } from "@mc/portal-core/period-slug";
import type { PeriodLite } from "@mc/portal-core/reporting/reporting-format";

type OrgRef = { id: string; slug?: string | null; short_name?: string | null };

export function redirectLegacyOrgPeriod(opts: {
  search: { org?: string; period?: string; msg?: string; production?: string; dup?: string };
  orgs: OrgRef[];
  periods?: PeriodLite[];
  path: (org?: string, period?: string, msg?: string, extra?: Record<string, string | undefined>) => string;
}) {
  const { search, orgs, periods = [], path } = opts;
  if (!search.org && !search.period) return;
  const org = findOrgByRoute(orgs, search.org);
  const period = search.period ? findPeriodByRoute(periods, search.period) : undefined;
  const extra = { production: search.production, dup: search.dup };
  redirect(path(org ? orgRouteKey(org) : search.org, period ? periodRouteKey(period) : search.period, search.msg, extra));
}
