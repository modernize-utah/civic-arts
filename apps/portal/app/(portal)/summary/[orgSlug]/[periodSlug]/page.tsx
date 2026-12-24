import { redirect } from "next/navigation";
import { Breadcrumb } from "@mc/portal-core/components/Breadcrumb";
import { hintClass } from "@mc/portal-core/ui-classes";
import { formatDay } from "@mc/portal-core/admin/history";
import { utahDay } from "@/lib/reporting/reporting";
import { summaryPath } from "@/lib/org-routes";
import { getAccess } from "@/lib/data/client";
import { reportingOrgs } from "../../../route-queries";
import { SummaryPicker } from "@/components/SectionPicker";
import { Combined, OneOrg } from "../../SummaryBody";

export const metadata = { title: "Annual summary" };

export default async function SummaryPeriodPage({ params }: { params: Promise<{ orgSlug: string; periodSlug: string }> }) {
  const { orgSlug, periodSlug } = await params;
  const [access, orgs] = await Promise.all([getAccess(), reportingOrgs()]);
  const combined = Boolean(access?.sees_combined);
  if (orgSlug === "all" && !combined) redirect("/summary");
  return (
    <>
      <Breadcrumb items={[{ href: "/summary", label: "Annual summary" }, { href: summaryPath(orgSlug), label: orgSlug === "all" ? "All organizations" : "Organization" }, { label: "Year" }]} />
      <h1>Annual summary</h1>
      <p data-ui="hint" className={hintClass}>A draft summary, as of {formatDay(utahDay(new Date().toISOString()))}. Not certified; worked out fresh each time it is opened.</p>
      <SummaryPicker orgs={orgs} orgSlug={orgSlug} periodSlug={periodSlug} combined={combined} />
      {orgSlug === "all" ? <Combined periodSlug={periodSlug} /> : <OneOrg orgSlug={orgSlug} periodSlug={periodSlug} />}
    </>
  );
}
