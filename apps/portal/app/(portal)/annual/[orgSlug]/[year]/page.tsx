import { Breadcrumb } from "@mc/portal-core/components/Breadcrumb";
import { Notice } from "@mc/portal-core/components/Notice";
import { hintClass } from "@mc/portal-core/ui-classes";
import { annualPath } from "@/lib/org-routes";
import { AnnualReport } from "../../AnnualBody";
import { annualOrgsFor, annualYears } from "../../annual-queries";
import { AnnualPicker } from "@/components/SectionPicker";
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
  const years = await annualYears();
  const year = years.find((y) => String(y.year) === yearParam);
  const orgs = year ? await annualOrgsFor(year.year) : years[0] ? await annualOrgsFor(years[0].year) : [];
  const routeOrgs: RouteOrg[] = orgs.map((o) => ({ id: o.id, name: o.name, short_name: o.short_name, slug: o.slug ? String(o.slug) : o.id, kind: "ao", can_submit: false, can_enter: false }));
  return (
    <>
      <Breadcrumb items={[{ href: "/annual", label: "Annual report" }, { href: annualPath(orgSlug), label: "Organization" }, { label: year ? String(year.year) : "Year" }]} />
      <h1>Annual report</h1>
      <p data-ui="hint" className={hintClass}>
        Each organization&apos;s annual report, answered in the portal. Answers save on their own as you type. The Chair or Vice Chair
        approves each section, then signs and submits.
      </p>
      <Notice msg={s.msg} />
      <AnnualPicker orgs={routeOrgs} orgSlug={orgSlug} year={year ? String(year.year) : yearParam} years={years.map((y) => ({ value: String(y.year), label: String(y.year) }))} />
      <AnnualReport orgSlug={orgSlug} year={yearParam} />
    </>
  );
}
