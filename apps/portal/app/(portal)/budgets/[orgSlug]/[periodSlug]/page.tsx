import { redirect } from "next/navigation";
import { Breadcrumb } from "@mc/portal-core/components/Breadcrumb";
import { Notice } from "@mc/portal-core/components/Notice";
import { hintClass } from "@mc/portal-core/ui-classes";
import { orgRouteKey } from "@mc/portal-core/org-slug";
import { periodRouteKey } from "@mc/portal-core/period-slug";
import { getAccess } from "@/lib/data/client";
import { budgetLines } from "@/lib/finance/budgets";
import { budgetsPath } from "@/lib/org-routes";
import { financeOrgs, resolveFinanceOrgPeriod } from "../../../route-queries";
import { BudgetsPicker } from "@/components/SectionPicker";
import { Budget } from "../../BudgetBody";
import { BudgetPeriodData } from "../../BudgetPeriodData";

export const metadata = { title: "Budgets" };

export default async function BudgetsPeriodPage({
  params,
  searchParams,
}: {
  params: Promise<{ orgSlug: string; periodSlug: string }>;
  searchParams: Promise<{ msg?: string }>;
}) {
  const [{ orgSlug, periodSlug }, s] = await Promise.all([params, searchParams]);
  const [access, orgs, resolved, lines] = await Promise.all([getAccess(), financeOrgs(), resolveFinanceOrgPeriod(orgSlug, periodSlug), budgetLines()]);
  const { org, period } = resolved;
  if (org && period && (orgRouteKey(org) !== orgSlug || periodRouteKey(period) !== periodSlug)) {
    redirect(budgetsPath(orgRouteKey(org), periodRouteKey(period), s.msg));
  }
  return (
    <>
      <Breadcrumb items={[{ href: "/budgets", label: "Budgets" }, { href: org ? budgetsPath(orgRouteKey(org)) : "/budgets", label: org?.short_name ?? "Organization" }, { label: period?.name ?? "Fiscal year" }]} />
      <h1>Budgets</h1>
      <p data-ui="hint" className={hintClass}>
        Each organization&apos;s General Operating budget and actual figures for a fiscal year (July to June), from its Budget &amp; Actuals
        sheet. Actuals are from the AO sheet; QuickBooks is the official record and is not connected to the portal.
      </p>
      <Notice msg={s.msg} />
      <BudgetsPicker orgs={orgs} orgSlug={org ? orgRouteKey(org) : orgSlug} periodSlug={period ? periodRouteKey(period) : periodSlug} />
      {!org && <p>That organization is not available.</p>}
      {org && !period && <p>That fiscal year is not available.</p>}
      {org && period && access && (
        <BudgetPeriodData orgSlug={orgRouteKey(org)} periodSlug={periodRouteKey(period)}>
          <Budget org={org} period={period} lines={lines} isAdmin={access.is_admin} />
        </BudgetPeriodData>
      )}
    </>
  );
}
