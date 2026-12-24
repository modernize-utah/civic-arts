import { redirect } from "next/navigation";
import { Breadcrumb } from "@mc/portal-core/components/Breadcrumb";
import { hintClass } from "@mc/portal-core/ui-classes";
import { formatDay } from "@mc/portal-core/admin/history";
import { findOrgByRoute, orgRouteKey } from "@mc/portal-core/org-slug";
import { findPeriodByRoute, periodRouteKey } from "@mc/portal-core/period-slug";
import { myReportOrgs, utahDay } from "@/lib/reporting/reporting";
import { summaryPath } from "@/lib/org-routes";
import { getAccess } from "@/lib/data/client";
import { reportingOrgs } from "../route-queries";
import { SummaryPicker } from "@/components/SectionPicker";
import { calendarYears } from "./summary-queries";

export const metadata = { title: "Annual summary" };

export default async function SummaryPage({ searchParams }: { searchParams: Promise<{ org?: string; period?: string }> }) {
  const s = await searchParams;
  const [access, orgs] = await Promise.all([getAccess(), myReportOrgs()]);
  const combined = Boolean(access?.sees_combined);
  if (s.org || s.period) {
    const years = await calendarYears();
    const period = s.period ? findPeriodByRoute(years, s.period) : undefined;
    const orgKey = s.org === "all" && combined ? "all" : findOrgByRoute(orgs, s.org) ? orgRouteKey(findOrgByRoute(orgs, s.org)!) : s.org;
    redirect(summaryPath(orgKey, period ? periodRouteKey(period) : undefined));
  }
  if (orgs.length === 1 && !combined) redirect(summaryPath(orgRouteKey(orgs[0])));
  const routeOrgs = await reportingOrgs();
  return (
    <>
      <Breadcrumb items={[{ label: "Annual summary" }]} />
      <h1>Annual summary</h1>
      <p data-ui="hint" className={hintClass}>
        Choose an organization, then a calendar year. A draft summary, as of {formatDay(utahDay(new Date().toISOString()))}. Not certified; worked out fresh each time it is opened.
      </p>
      {routeOrgs.length === 0 && !combined ? <p>You do not have access to any organization&apos;s summary.</p> : <SummaryPicker orgs={routeOrgs} combined={combined} />}
    </>
  );
}
