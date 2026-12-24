import { redirect } from "next/navigation";
import { Breadcrumb } from "@mc/portal-core/components/Breadcrumb";
import { Notice } from "@mc/portal-core/components/Notice";
import { hintClass } from "@mc/portal-core/ui-classes";
import { orgRouteKey } from "@mc/portal-core/org-slug";
import { periodRouteKey } from "@mc/portal-core/period-slug";
import { volunteersPath } from "@/lib/org-routes";
import { reportingOrgs, resolveOrgPeriod } from "../../../route-queries";
import { VolunteersPicker } from "@/components/SectionPicker";
import { Volunteers } from "../../VolunteersBody";
import { PeriodData } from "../../../PeriodData";

export const metadata = { title: "Volunteer hours" };

export default async function VolunteersPeriodPage({
  params,
  searchParams,
}: {
  params: Promise<{ orgSlug: string; periodSlug: string }>;
  searchParams: Promise<{ msg?: string }>;
}) {
  const [{ orgSlug, periodSlug }, s] = await Promise.all([params, searchParams]);
  const [orgs, resolved] = await Promise.all([reportingOrgs(), resolveOrgPeriod(orgSlug, periodSlug, "calendar_year")]);
  const { org, period } = resolved;
  if (org && period && (orgRouteKey(org) !== orgSlug || periodRouteKey(period) !== periodSlug)) {
    redirect(volunteersPath(orgRouteKey(org), periodRouteKey(period), s.msg));
  }
  return (
    <>
      <Breadcrumb items={[{ href: "/volunteers", label: "Volunteer hours" }, { href: org ? volunteersPath(orgRouteKey(org)) : "/volunteers", label: org?.short_name ?? "Organization" }, { label: period?.name ?? "Year" }]} />
      <h1>Volunteer hours</h1>
      <p data-ui="hint" className={hintClass}>Volunteer hours recorded in Time Track for each organization and calendar year. Paid and professional time is not included.</p>
      <Notice msg={s.msg} />
      <VolunteersPicker orgs={orgs} orgSlug={org ? orgRouteKey(org) : orgSlug} periodSlug={period ? periodRouteKey(period) : periodSlug} />
      {!org && <p>That organization is not available.</p>}
      {org && !period && <p>That calendar year is not available.</p>}
      {org && period && (
        <PeriodData orgSlug={orgRouteKey(org)} periodSlug={periodRouteKey(period)} kind="calendar_year">
          <Volunteers org={org} period={period} />
        </PeriodData>
      )}
    </>
  );
}
