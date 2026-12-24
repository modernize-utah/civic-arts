import { redirect } from "next/navigation";
import { Breadcrumb } from "@mc/portal-core/components/Breadcrumb";
import { Notice } from "@mc/portal-core/components/Notice";
import { hintClass } from "@mc/portal-core/ui-classes";
import { orgRouteKey } from "@mc/portal-core/org-slug";
import { periodRouteKey } from "@mc/portal-core/period-slug";
import { volunteersPath } from "@/lib/org-routes";
import { periodsForOrgSlug, reportingOrgs } from "../../route-queries";
import { VolunteersPicker } from "@/components/SectionPicker";

export const metadata = { title: "Volunteer hours" };

export default async function VolunteersOrgPage({ params, searchParams }: { params: Promise<{ orgSlug: string }>; searchParams: Promise<{ msg?: string }> }) {
  const [{ orgSlug }, s] = await Promise.all([params, searchParams]);
  const [{ org, periods }, orgs] = await Promise.all([periodsForOrgSlug(orgSlug, "calendar_year"), reportingOrgs()]);
  if (org && orgRouteKey(org) !== orgSlug) redirect(volunteersPath(orgRouteKey(org), undefined, s.msg));
  if (org && periods.length === 1) redirect(volunteersPath(orgRouteKey(org), periodRouteKey(periods[0]), s.msg));
  return (
    <>
      <Breadcrumb items={[{ href: "/volunteers", label: "Volunteer hours" }, { label: org?.short_name ?? "Organization" }]} />
      <h1>Volunteer hours</h1>
      <p data-ui="hint" className={hintClass}>Choose a calendar year for this organization.</p>
      <Notice msg={s.msg} />
      <VolunteersPicker orgs={orgs} orgSlug={org ? orgRouteKey(org) : orgSlug} />
      {!org && <p>That organization is not available.</p>}
    </>
  );
}
