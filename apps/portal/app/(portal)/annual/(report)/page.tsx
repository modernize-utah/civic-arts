import { redirect } from "next/navigation";
import { Breadcrumb } from "@mc/portal-core/components/Breadcrumb";
import { Notice } from "@mc/portal-core/components/Notice";
import { hintClass } from "@mc/portal-core/ui-classes";
import Link from "next/link";
import { findOrgByRoute, orgRouteKey } from "@mc/portal-core/org-slug";
import { getAccess } from "@/lib/data/client";
import { annualPath } from "@/lib/org-routes";
import { annualOrgsFor, annualYears } from "../annual-queries";
import { AnnualPicker } from "@/components/SectionPicker";
import type { RouteOrg } from "../../route-queries";

export const metadata = { title: "Annual report" };

function asRoute(orgs: { id: string; name: string; short_name: string; slug?: string }[]): RouteOrg[] {
  return orgs.map((o) => ({ id: o.id, name: o.name, short_name: o.short_name, slug: o.slug ? String(o.slug) : o.id, kind: "ao" as const, can_submit: false, can_enter: false }));
}

export default async function AnnualPage({ searchParams }: { searchParams: Promise<{ org?: string; year?: string; msg?: string }> }) {
  const s = await searchParams;
  const access = await getAccess();
  const years = await annualYears();
  const year = years.find((y) => String(y.year) === s.year) ?? years[0];
  const orgs = year ? await annualOrgsFor(year.year) : [];
  if (s.org || s.year) {
    const org = findOrgByRoute(orgs, s.org) ?? (orgs.length === 1 ? orgs[0] : undefined);
    redirect(annualPath(org ? orgRouteKey(org) : s.org, s.year && year ? year.year : undefined, s.msg));
  }
  if (orgs.length === 1) redirect(annualPath(orgRouteKey(orgs[0]), undefined, s.msg));
  return (
    <>
      <Breadcrumb items={[{ label: "Annual report" }]} />
      <h1>Annual report</h1>
      <p data-ui="hint" className={hintClass}>
        Choose an organization, then a report year. Answers save on their own as you type. The Chair or Vice Chair
        approves each section, then signs and submits.
        {access?.is_admin && <> Administrators set each year&apos;s dates and questions on <Link href="/annual/years">Report years</Link>.</>}
      </p>
      <Notice msg={s.msg} />
      {years.length === 0 ? (
        <p>No report years yet.</p>
      ) : orgs.length === 0 ? (
        <p>You do not have access to any organization&apos;s annual report.</p>
      ) : (
        <AnnualPicker orgs={asRoute(orgs)} years={years.map((y) => ({ value: String(y.year), label: String(y.year) }))} />
      )}
    </>
  );
}
