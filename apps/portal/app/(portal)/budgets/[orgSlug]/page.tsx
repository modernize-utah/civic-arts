import { Breadcrumb } from "@mc/portal-core/components/Breadcrumb";
import { Notice } from "@mc/portal-core/components/Notice";
import { hintClass } from "@mc/portal-core/ui-classes";
import { financeOrgs } from "../../route-queries";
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
  const orgs = await financeOrgs();
  return (
    <>
      <Breadcrumb items={[{ href: "/budgets", label: "Budgets" }, { label: "Organization" }]} />
      <h1>Budgets</h1>
      <p data-ui="hint" className={hintClass}>Choose a fiscal year for this organization.</p>
      <Notice msg={s.msg} />
      <BudgetsPicker orgs={orgs} orgSlug={orgSlug} />
    </>
  );
}
