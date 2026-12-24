import { redirect } from "next/navigation";
import { Breadcrumb } from "@mc/portal-core/components/Breadcrumb";
import { Notice } from "@mc/portal-core/components/Notice";
import { hintClass } from "@mc/portal-core/ui-classes";
import { orgRouteKey } from "@mc/portal-core/org-slug";
import { getAccess } from "@/lib/data/client";
import { annualPath } from "@/lib/org-routes";
import { AnnualReport, annualOrgsFor, annualYears } from "../../AnnualBody";
import { AnnualPicker } from "@/components/SectionPicker";
import { AnnualYearData } from "../../AnnualYearData";
import type { RouteOrg } from "../../../route-queries";

export const metadata = { title: "Annual report" };

export default async function AnnualYearPage({
  params,
  searchParams,
}: {
  params: Promise<{ orgSlug: string; year: string }>;
  searchParams: Promise<{ msg?: string }>;
}) {
  const [{ orgSlug, year: yearParam }, s] = await Promise.all([params, searchParams]);
  const [access, years] = await Promise.all([getAccess(), annualYears()]);
  const year = years.find((y) => String(y.year) === yearParam);
  const orgs = year ? await annualOrgsFor(year.year) : years[0] ? await annualOrgsFor(years[0].year) : [];
  const org = orgs.find((o) => orgRouteKey(o) === orgSlug || o.id === orgSlug);
  if (org && year && orgRouteKey(org) !== orgSlug) redirect(annualPath(orgRouteKey(org), year.year, s.msg));
  const routeOrgs: RouteOrg[] = orgs.map((o) => ({ id: o.id, name: o.name, short_name: o.short_name, slug: o.slug ? String(o.slug) : o.id, kind: "ao", can_submit: false, can_enter: false }));
  return (
    <>
      <Breadcrumb items={[{ href: "/annual", label: "Annual report" }, { href: org ? annualPath(orgRouteKey(org)) : "/annual", label: org?.short_name ?? "Organization" }, { label: year ? String(year.year) : "Year" }]} />
      <h1>Annual report</h1>
      <p data-ui="hint" className={hintClass}>
        Each organization&apos;s annual report, answered in the portal. Answers save on their own as you type. The Chair or Vice Chair
        approves each section, then signs and submits.
      </p>
      <Notice msg={s.msg} />
      <AnnualPicker orgs={routeOrgs} orgSlug={org ? orgRouteKey(org) : orgSlug} year={year ? String(year.year) : yearParam} years={years.map((y) => ({ value: String(y.year), label: String(y.year) }))} />
      {!org && <p>That organization is not available.</p>}
      {org && !year && <p>That report year is not available.</p>}
      {org && year && access && (
        <AnnualYearData orgSlug={orgRouteKey(org)} year={String(year.year)}>
          <AnnualReport org={org} year={year} personName={access.display_name} isAdmin={access.is_admin} personId={access.person_id} staff={Boolean(access.sees_staff_review)} />
        </AnnualYearData>
      )}
    </>
  );
}
