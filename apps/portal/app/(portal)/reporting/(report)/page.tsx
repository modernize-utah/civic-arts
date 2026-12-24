import { redirect } from "next/navigation";
import { Breadcrumb } from "@mc/portal-core/components/Breadcrumb";
import { Notice } from "@mc/portal-core/components/Notice";
import { hintClass } from "@mc/portal-core/ui-classes";
import { findOrgByRoute, orgRouteKey } from "@mc/portal-core/org-slug";
import { findPeriodByRoute, periodRouteKey } from "@mc/portal-core/period-slug";
import { myReportOrgs, periodsFor } from "@/lib/reporting/reporting";
import { reportingPath } from "@/lib/org-routes";
import { reportingOrgs } from "../../route-queries";
import { ReportingPicker } from "../ReportingPicker";

export const metadata = { title: "Reporting" };

type Search = { org?: string; period?: string; msg?: string; production?: string; dup?: string };

export default async function ReportingPage({ searchParams }: { searchParams: Promise<Search> }) {
  const s = await searchParams;
  const orgs = await myReportOrgs();
  if (s.org || s.period) {
    const org = findOrgByRoute(orgs, s.org) ?? (orgs.length === 1 ? orgs[0] : undefined);
    const periods = org ? await periodsFor(org.id) : [];
    const period = s.period ? findPeriodByRoute(periods, s.period) : undefined;
    redirect(reportingPath(org ? orgRouteKey(org) : s.org, period ? periodRouteKey(period) : undefined, s.msg, { production: s.production, dup: s.dup }));
  }
  if (orgs.length === 1) redirect(reportingPath(orgRouteKey(orgs[0]), undefined, s.msg));
  const routeOrgs = await reportingOrgs();

  return (
    <>
      <Breadcrumb items={[{ label: "Reporting" }]} />
      <h1>Reporting</h1>
      <p data-ui="hint" className={hintClass}>
        Choose an organization, then a period, then enter its numbers. Each number saves on its own. Leave a field empty when the
        number is not known; 0 means zero. Submitting is a separate step.
      </p>
      <Notice msg={s.msg} />
      {routeOrgs.length === 0 ? (
        <p>You do not have access to any organization&apos;s numbers.</p>
      ) : (
        <ReportingPicker orgs={routeOrgs} />
      )}
    </>
  );
}
