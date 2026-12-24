import { redirect } from "next/navigation";
import { Breadcrumb } from "@mc/portal-core/components/Breadcrumb";
import { Notice } from "@mc/portal-core/components/Notice";
import { hintClass } from "@mc/portal-core/ui-classes";
import { findOrgByRoute, orgRouteKey } from "@mc/portal-core/org-slug";
import { checkinsPath } from "@/lib/org-routes";
import { checkinOrgs } from "../route-queries";
import { CheckinsPicker } from "@/components/SectionPicker";

export const metadata = { title: "Monthly check-in" };

export default async function CheckinsPage({ searchParams }: { searchParams: Promise<{ org?: string; month?: string; msg?: string }> }) {
  const s = await searchParams;
  const orgs = await checkinOrgs();
  if (s.org || s.month) {
    const org = findOrgByRoute(orgs, s.org) ?? (orgs.length === 1 ? orgs[0] : undefined);
    redirect(checkinsPath(org ? orgRouteKey(org) : s.org, s.month, s.msg));
  }
  if (orgs.length === 1) redirect(checkinsPath(orgRouteKey(orgs[0]), undefined, s.msg));
  return (
    <>
      <Breadcrumb items={[{ label: "Monthly check-in" }]} />
      <h1>Monthly check-in</h1>
      <p data-ui="hint" className={hintClass}>
        Choose an organization, then a month. A short report: the month&apos;s numbers from the portal, five written answers, and photos.
        Answers save on their own as you type. Submitting is a separate step. Each month is due the second Wednesday of the next month.
      </p>
      <Notice msg={s.msg} />
      {orgs.length === 0 ? <p>You do not have access to any organization&apos;s check-ins.</p> : <CheckinsPicker orgs={orgs} />}
    </>
  );
}
