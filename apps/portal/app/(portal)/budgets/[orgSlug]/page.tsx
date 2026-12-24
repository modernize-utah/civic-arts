import { redirect } from "next/navigation";
import { Breadcrumb } from "@mc/portal-core/components/Breadcrumb";
import { Notice } from "@mc/portal-core/components/Notice";
import { hintClass } from "@mc/portal-core/ui-classes";
import { orgRouteKey } from "@mc/portal-core/org-slug";
import { periodRouteKey } from "@mc/portal-core/period-slug";
import { budgetsPath } from "@/lib/org-routes";
import { financeOrgs, financePeriodsForOrgSlug } from "../../route-queries";
import { BudgetsPicker } from "@/components/SectionPicker";

export const metadata = { title: "Budgets" };

export default async function BudgetsOrgPage({
  params,
  searchParams,
}: {
  params: Promise<{ orgSlug: string }>;
  searchParams: Promise<{ msg?: string }>;
}) {
  const [{ orgSlug }, s] = await Promise.all([params, searchParams]);
  const [{ org, periods }, orgs] = await Promise.all([financePeriodsForOrgSlug(orgSlug), financeOrgs()]);
  if (org && orgRouteKey(org) !== orgSlug) redirect(budgetsPath(orgRouteKey(org), undefined, s.msg));
  if (org && periods.length === 1) redirect(budgetsPath(orgRouteKey(org), periodRouteKey(periods[0]), s.msg));
  return (
    <>
      <Breadcrumb items={[{ href: "/budgets", label: "Budgets" }, { label: org?.short_name ?? "Organization" }]} />
      <h1>Budgets</h1>
      <p data-ui="hint" className={hintClass}>Choose a fiscal year for this organization.</p>
      <Notice msg={s.msg} />
      <BudgetsPicker orgs={orgs} orgSlug={org ? orgRouteKey(org) : orgSlug} />
      {!org && <p>That organization is not available.</p>}
    </>
  );
}
