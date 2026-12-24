import { redirect } from "next/navigation";
import { Breadcrumb } from "@mc/portal-core/components/Breadcrumb";
import { hintClass } from "@mc/portal-core/ui-classes";
import { formatDay } from "@mc/portal-core/admin/history";
import { orgRouteKey } from "@mc/portal-core/org-slug";
import { findPeriodByRoute, periodRouteKey } from "@mc/portal-core/period-slug";
import { utahDay } from "@/lib/reporting/reporting";
import { summaryPath } from "@/lib/org-routes";
import { getAccess } from "@/lib/data/client";
import { periodsForOrgSlug, reportingOrgs } from "../../../route-queries";
import { SummaryPicker } from "@/components/SectionPicker";
import { calendarYears, Combined, OneOrg } from "../../SummaryBody";
import { PeriodData } from "../../../PeriodData";
import type { OrgLite } from "@/lib/reporting/reporting";

export const metadata = { title: "Annual summary" };

export default async function SummaryPeriodPage({ params }: { params: Promise<{ orgSlug: string; periodSlug: string }> }) {
  const { orgSlug, periodSlug } = await params;
  const [access, orgs, years] = await Promise.all([getAccess(), reportingOrgs(), calendarYears()]);
  const combined = Boolean(access?.sees_combined);
  const period = findPeriodByRoute(years, periodSlug);
  const org = orgSlug === "all" ? null : (await periodsForOrgSlug(orgSlug)).org;
  if (orgSlug === "all" && !combined) redirect("/summary");
  if (org && period && (orgRouteKey(org) !== orgSlug || periodRouteKey(period) !== periodSlug)) redirect(summaryPath(orgRouteKey(org), periodRouteKey(period)));
  if (orgSlug === "all" && period && periodRouteKey(period) !== periodSlug) redirect(summaryPath("all", periodRouteKey(period)));
  return (
    <>
      <Breadcrumb items={[{ href: "/summary", label: "Annual summary" }, { href: summaryPath(org ? orgRouteKey(org) : "all"), label: org?.short_name ?? "All organizations" }, { label: period?.name ?? "Year" }]} />
      <h1>Annual summary</h1>
      <p data-ui="hint" className={hintClass}>A draft summary, as of {formatDay(utahDay(new Date().toISOString()))}. Not certified; worked out fresh each time it is opened.</p>
      <SummaryPicker orgs={orgs} orgSlug={org ? orgRouteKey(org) : "all"} periodSlug={period ? periodRouteKey(period) : periodSlug} combined={combined} />
      {!period && <p>That calendar year is not available.</p>}
      {orgSlug !== "all" && !org && <p>That organization is not available.</p>}
      {period && orgSlug === "all" && <Combined year={period} />}
      {period && org && (
        <PeriodData orgSlug={orgRouteKey(org)} periodSlug={periodRouteKey(period)} kind="calendar_year">
          <OneOrg org={{ id: org.id, name: org.name, short_name: org.short_name, slug: org.slug, kind: org.kind ?? "ao", can_submit: Boolean(org.can_submit) } satisfies OrgLite} year={period} />
        </PeriodData>
      )}
    </>
  );
}
