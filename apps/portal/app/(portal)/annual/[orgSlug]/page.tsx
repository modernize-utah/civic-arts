import { Breadcrumb } from "@mc/portal-core/components/Breadcrumb";
import { Notice } from "@mc/portal-core/components/Notice";
import { hintClass } from "@mc/portal-core/ui-classes";
import { annualOrgsFor, annualYears } from "../annual-queries";
import { AnnualPicker } from "@/components/SectionPicker";
import type { RouteOrg } from "../../route-queries";

export const metadata = { title: "Annual report" };

export default async function AnnualOrgPage({
  params,
  searchParams,
}: {
  params: Promise<{ orgSlug: string }>;
  searchParams: Promise<{ msg?: string }>;
}) {
  const [{ orgSlug }, s] = await Promise.all([params, searchParams]);
  const years = await annualYears();
  const year = years[0];
  const orgs = year ? await annualOrgsFor(year.year) : [];
  const routeOrgs: RouteOrg[] = orgs.map((o) => ({ id: o.id, name: o.name, short_name: o.short_name, slug: o.slug ? String(o.slug) : o.id, kind: "ao", can_submit: false, can_enter: false }));
  return (
    <>
      <Breadcrumb items={[{ href: "/annual", label: "Annual report" }, { label: "Organization" }]} />
      <h1>Annual report</h1>
      <p data-ui="hint" className={hintClass}>Choose a report year for this organization.</p>
      <Notice msg={s.msg} />
      <AnnualPicker orgs={routeOrgs} orgSlug={orgSlug} years={years.map((y) => ({ value: String(y.year), label: String(y.year) }))} />
    </>
  );
}
