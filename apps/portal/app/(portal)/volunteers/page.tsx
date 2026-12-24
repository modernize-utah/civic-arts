import { redirect } from "next/navigation";
import { Breadcrumb } from "@mc/portal-core/components/Breadcrumb";
import { Notice } from "@mc/portal-core/components/Notice";
import { hintClass } from "@mc/portal-core/ui-classes";
import { findOrgByRoute, orgRouteKey } from "@mc/portal-core/org-slug";
import { findPeriodByRoute, periodRouteKey } from "@mc/portal-core/period-slug";
import { myReportOrgs, periodsFor } from "@/lib/reporting/reporting";
import { volunteersPath } from "@/lib/org-routes";
import { reportingOrgs } from "../route-queries";
import { VolunteersPicker } from "@/components/SectionPicker";

export const metadata = { title: "Volunteer hours" };

export default async function VolunteersPage({ searchParams }: { searchParams: Promise<{ org?: string; period?: string; msg?: string }> }) {
  const s = await searchParams;
  const orgs = await myReportOrgs();
  if (s.org || s.period) {
    const org = findOrgByRoute(orgs, s.org) ?? (orgs.length === 1 ? orgs[0] : undefined);
    const periods = org ? (await periodsFor(org.id)).filter((p) => p.kind === "calendar_year") : [];
    const period = s.period ? findPeriodByRoute(periods, s.period) : periods.length === 1 ? periods[0] : undefined;
    redirect(volunteersPath(org ? orgRouteKey(org) : s.org, period ? periodRouteKey(period) : undefined, s.msg));
  }
  if (orgs.length === 1) redirect(volunteersPath(orgRouteKey(orgs[0]), undefined, s.msg));
  const routeOrgs = await reportingOrgs();
  return (
    <>
      <Breadcrumb items={[{ label: "Volunteer hours" }]} />
      <h1>Volunteer hours</h1>
      <p data-ui="hint" className={hintClass}>
        Choose an organization, then a calendar year. Volunteer hours are recorded in Time Track. Paid and professional time is not included.
      </p>
      <Notice msg={s.msg} />
      {routeOrgs.length === 0 ? <p>You do not have access to any organization&apos;s numbers.</p> : <VolunteersPicker orgs={routeOrgs} />}
    </>
  );
}
