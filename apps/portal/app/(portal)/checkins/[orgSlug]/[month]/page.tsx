import { redirect } from "next/navigation";
import { Breadcrumb } from "@mc/portal-core/components/Breadcrumb";
import { Notice } from "@mc/portal-core/components/Notice";
import { hintClass } from "@mc/portal-core/ui-classes";
import { orgRouteKey } from "@mc/portal-core/org-slug";
import { monthTitle, monthValue, parseMonth } from "@mc/portal-core/annual/format";
import { callProcedure, currentActorId, getAccess } from "@/lib/data/client";
import { checkinsPath } from "@/lib/org-routes";
import { checkinOrgs } from "../../../route-queries";
import { CheckinsPicker } from "@/components/SectionPicker";
import { Checkin, type MonthRow } from "../../CheckinsBody";
import { CheckinMonthData } from "../../CheckinMonthData";

export const metadata = { title: "Monthly check-in" };

export default async function CheckinsMonthPage({
  params,
  searchParams,
}: {
  params: Promise<{ orgSlug: string; month: string }>;
  searchParams: Promise<{ msg?: string }>;
}) {
  const [{ orgSlug, month }, s] = await Promise.all([params, searchParams]);
  const [orgs, access] = await Promise.all([checkinOrgs(), getAccess()]);
  const org = orgs.find((o) => orgRouteKey(o) === orgSlug || o.id === orgSlug);
  const chosen = parseMonth(month);
  if (org && chosen && (orgRouteKey(org) !== orgSlug || monthValue(chosen.year, chosen.month) !== month)) {
    redirect(checkinsPath(orgRouteKey(org), monthValue(chosen.year, chosen.month), s.msg));
  }
  const months = org ? (((await callProcedure(await currentActorId(), "checkin_months", { p_org: org.id }).catch(() => [])) ?? []) as MonthRow[]) : [];
  return (
    <>
      <Breadcrumb items={[{ href: "/checkins", label: "Monthly check-in" }, { href: org ? checkinsPath(orgRouteKey(org)) : "/checkins", label: org?.short_name ?? "Organization" }, { label: chosen ? monthTitle(chosen.year, chosen.month) : "Month" }]} />
      <h1>Monthly check-in</h1>
      <p data-ui="hint" className={hintClass}>
        A short report for each month: the month&apos;s numbers from the portal, five written answers, and photos. Answers save on
        their own as you type. Submitting is a separate step. Each month is due the second Wednesday of the next month.
      </p>
      <Notice msg={s.msg} />
      <CheckinsPicker orgs={orgs} orgSlug={org ? orgRouteKey(org) : orgSlug} month={chosen ? monthValue(chosen.year, chosen.month) : month} />
      {!org && <p>That organization is not available.</p>}
      {org && !chosen && <p>That month is not available.</p>}
      {org && chosen && access && (
        <CheckinMonthData orgSlug={orgRouteKey(org)} month={monthValue(chosen.year, chosen.month)}>
          <Checkin org={org} year={chosen.year} month={chosen.month} months={months} personName={access.display_name} isAdmin={access.is_admin} />
        </CheckinMonthData>
      )}
    </>
  );
}
