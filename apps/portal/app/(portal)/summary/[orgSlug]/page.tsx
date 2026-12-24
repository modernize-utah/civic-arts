import { redirect } from "next/navigation";
import { Breadcrumb } from "@mc/portal-core/components/Breadcrumb";
import { hintClass } from "@mc/portal-core/ui-classes";
import { getAccess } from "@/lib/data/client";
import { reportingOrgs } from "../../route-queries";
import { SummaryPicker } from "@/components/SectionPicker";

export const metadata = { title: "Annual summary" };

export default async function SummaryOrgPage({ params }: { params: Promise<{ orgSlug: string }> }) {
  const { orgSlug } = await params;
  const access = await getAccess();
  const combined = Boolean(access?.sees_combined);
  if (orgSlug === "all" && !combined) redirect("/summary");
  const orgs = await reportingOrgs();
  return (
    <>
      <Breadcrumb items={[{ href: "/summary", label: "Annual summary" }, { label: orgSlug === "all" ? "All organizations" : "Organization" }]} />
      <h1>Annual summary</h1>
      <p data-ui="hint" className={hintClass}>Choose a calendar year.</p>
      <SummaryPicker orgs={orgs} orgSlug={orgSlug} combined={combined} />
    </>
  );
}
