import { redirect } from "next/navigation";
import { Breadcrumb } from "@mc/portal-core/components/Breadcrumb";
import { hintClass } from "@mc/portal-core/ui-classes";
import { orgRouteKey } from "@mc/portal-core/org-slug";
import { summaryPath } from "@/lib/org-routes";
import { getAccess } from "@/lib/data/client";
import { periodsForOrgSlug, reportingOrgs } from "../../route-queries";
import { SummaryPicker } from "@/components/SectionPicker";

export const metadata = { title: "Annual summary" };

export default async function SummaryOrgPage({ params }: { params: Promise<{ orgSlug: string }> }) {
  const { orgSlug } = await params;
  const access = await getAccess();
  const combined = Boolean(access?.sees_combined);
  if (orgSlug === "all" && !combined) redirect("/summary");
  const orgs = await reportingOrgs();
  const org = orgSlug === "all" ? null : (await periodsForOrgSlug(orgSlug)).org;
  if (org && orgRouteKey(org) !== orgSlug) redirect(summaryPath(orgRouteKey(org)));
  if (orgSlug !== "all" && !org) {
    return (
      <>
        <h1>Annual summary</h1>
        <p>That organization is not available.</p>
      </>
    );
  }
  return (
    <>
      <Breadcrumb items={[{ href: "/summary", label: "Annual summary" }, { label: org?.short_name ?? "All organizations" }]} />
      <h1>Annual summary</h1>
      <p data-ui="hint" className={hintClass}>Choose a calendar year.</p>
      <SummaryPicker orgs={orgs} orgSlug={org ? orgRouteKey(org) : "all"} combined={combined} />
    </>
  );
}
