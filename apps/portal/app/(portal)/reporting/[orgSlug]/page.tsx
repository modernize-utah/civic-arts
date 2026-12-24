import { redirect } from "next/navigation";
import { Breadcrumb } from "@mc/portal-core/components/Breadcrumb";
import { Notice } from "@mc/portal-core/components/Notice";
import { hintClass } from "@mc/portal-core/ui-classes";
import { orgRouteKey } from "@mc/portal-core/org-slug";
import { reportingPath } from "@/lib/org-routes";
import { periodsForOrgSlug, reportingOrgs } from "../../route-queries";
import { ReportingPicker } from "../ReportingPicker";

export const metadata = { title: "Reporting" };

export default async function ReportingOrgPage({
  params,
  searchParams,
}: {
  params: Promise<{ orgSlug: string }>;
  searchParams: Promise<{ msg?: string }>;
}) {
  const [{ orgSlug }, s] = await Promise.all([params, searchParams]);
  const [{ org, periods }, orgs] = await Promise.all([periodsForOrgSlug(orgSlug), reportingOrgs()]);
  if (org && orgRouteKey(org) !== orgSlug) redirect(reportingPath(orgRouteKey(org), undefined, s.msg));

  return (
    <>
      <Breadcrumb items={[{ href: "/reporting", label: "Reporting" }, { label: org?.short_name ?? "Organization" }]} />
      <h1>Reporting</h1>
      <p data-ui="hint" className={hintClass}>
        Choose a period for this organization, then enter its numbers. Each number saves on its own. Leave a field empty when the
        number is not known; 0 means zero. Submitting is a separate step.
      </p>
      <Notice msg={s.msg} />
      {orgs.length === 0 ? (
        <p>You do not have access to any organization&apos;s numbers.</p>
      ) : (
        <ReportingPicker orgs={orgs} orgSlug={org ? orgRouteKey(org) : orgSlug} />
      )}
      {org && periods.length === 0 && (
        <p>There are no reporting periods yet. An administrator adds them on Reporting periods.</p>
      )}
      {!org && <p>That organization is not available.</p>}
    </>
  );
}
