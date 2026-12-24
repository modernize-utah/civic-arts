import { redirect } from "next/navigation";
import { Breadcrumb } from "@mc/portal-core/components/Breadcrumb";
import { Notice } from "@mc/portal-core/components/Notice";
import { hintClass } from "@mc/portal-core/ui-classes";
import { findOrgByRoute, orgRouteKey } from "@mc/portal-core/org-slug";
import { findPeriodByRoute, periodRouteKey } from "@mc/portal-core/period-slug";
import { myFinanceOrgs } from "@/lib/finance/budgets";
import { periodsFor } from "@/lib/reporting/reporting";
import { budgetsPath } from "@/lib/org-routes";
import { financeOrgs } from "../route-queries";
import { BudgetsPicker } from "@/components/SectionPicker";

export const metadata = { title: "Budgets" };

export default async function BudgetsPage({ searchParams }: { searchParams: Promise<{ org?: string; period?: string; msg?: string }> }) {
  const s = await searchParams;
  const orgs = await myFinanceOrgs();
  if (s.org || s.period) {
    const org = findOrgByRoute(orgs, s.org) ?? (orgs.length === 1 ? orgs[0] : undefined);
    const periods = org ? (await periodsFor(org.id)).filter((p) => p.kind === "fiscal_year") : [];
    const period = s.period ? findPeriodByRoute(periods, s.period) : periods.length === 1 ? periods[0] : undefined;
    redirect(budgetsPath(org ? orgRouteKey(org) : s.org, period ? periodRouteKey(period) : undefined, s.msg));
  }
  if (orgs.length === 1) redirect(budgetsPath(orgRouteKey(orgs[0]), undefined, s.msg));
  const routeOrgs = await financeOrgs();
  return (
    <>
      <Breadcrumb items={[{ label: "Budgets" }]} />
      <h1>Budgets</h1>
      <p data-ui="hint" className={hintClass}>
        Choose an organization, then a fiscal year. Each organization&apos;s General Operating budget and actual figures come from its Budget &amp; Actuals
        sheet. Actuals are from the AO sheet; QuickBooks is the official record and is not connected to the portal.
      </p>
      <Notice msg={s.msg} />
      {routeOrgs.length === 0 ? <p>You do not have access to any organization&apos;s finance figures.</p> : <BudgetsPicker orgs={routeOrgs} />}
    </>
  );
}
