import { Breadcrumb } from "@mc/portal-core/components/Breadcrumb";
import { Notice } from "@mc/portal-core/components/Notice";
import { hintClass } from "@mc/portal-core/ui-classes";
import { budgetsPath } from "@/lib/org-routes";
import { financeOrgs } from "../../../route-queries";
import { BudgetsPicker } from "@/components/SectionPicker";
import { Budget } from "../../BudgetBody";

export const metadata = { title: "Budgets" };

export default async function BudgetsPeriodPage({
  params,
  searchParams,
}: {
  params: Promise<{ orgSlug: string; periodSlug: string }>;
  searchParams: Promise<{ msg?: string }>;
}) {
  const [{ orgSlug, periodSlug }, s] = await Promise.all([params, searchParams]);
  const orgs = await financeOrgs();
  return (
    <>
      <Breadcrumb items={[{ href: "/budgets", label: "Budgets" }, { href: budgetsPath(orgSlug), label: "Organization" }, { label: "Fiscal year" }]} />
      <h1>Budgets</h1>
      <p data-ui="hint" className={hintClass}>
        Each organization&apos;s General Operating budget and actual figures for a fiscal year (July to June), from its Budget &amp; Actuals
        sheet. Actuals are from the AO sheet; QuickBooks is the official record and is not connected to the portal.
      </p>
      <Notice msg={s.msg} />
      <BudgetsPicker orgs={orgs} orgSlug={orgSlug} periodSlug={periodSlug} />
      <Budget orgSlug={orgSlug} periodSlug={periodSlug} />
    </>
  );
}
