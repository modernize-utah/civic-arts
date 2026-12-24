import { redirect } from "next/navigation";
import Link from "next/link";
import { Breadcrumb } from "@mc/portal-core/components/Breadcrumb";
import { Badge, Notice } from "@mc/portal-core/components/Notice";
import { cardClass, hintClass, tableWrapClass, tableClass } from "@mc/portal-core/ui-classes";
import { orgRouteKey } from "@mc/portal-core/org-slug";
import { CHECKIN_STATUS, dayText, monthTitle, monthValue, type CheckinStatus } from "@mc/portal-core/annual/format";
import { callProcedure, currentActorId } from "@/lib/data/client";
import { checkinsPath } from "@/lib/org-routes";
import { checkinOrgs } from "../../route-queries";
import { CheckinsPicker } from "@/components/SectionPicker";

export const metadata = { title: "Monthly check-in" };

type MonthRow = { year: number; month: number; due_on: string; status: CheckinStatus; submitted_at: string | null; checkin_id: string | null };

export default async function CheckinsOrgPage({
  params,
  searchParams,
}: {
  params: Promise<{ orgSlug: string }>;
  searchParams: Promise<{ msg?: string }>;
}) {
  const [{ orgSlug }, s] = await Promise.all([params, searchParams]);
  const orgs = await checkinOrgs();
  const org = orgs.find((o) => orgRouteKey(o) === orgSlug || o.id === orgSlug);
  if (org && orgRouteKey(org) !== orgSlug) redirect(checkinsPath(orgRouteKey(org), undefined, s.msg));
  const months = org ? (((await callProcedure(await currentActorId(), "checkin_months", { p_org: org.id }).catch(() => [])) ?? []) as MonthRow[]) : [];
  return (
    <>
      <Breadcrumb items={[{ href: "/checkins", label: "Monthly check-in" }, { label: org?.short_name ?? "Organization" }]} />
      <h1>Monthly check-in</h1>
      <p data-ui="hint" className={hintClass}>Choose a month for this organization.</p>
      <Notice msg={s.msg} />
      <CheckinsPicker orgs={orgs} orgSlug={org ? orgRouteKey(org) : orgSlug} />
      {!org && <p>That organization is not available.</p>}
      {org && (
        <section data-ui="card" className={cardClass} aria-labelledby="months-h">
          <h2 id="months-h">{org.short_name} months</h2>
          {months.length === 0 ? (
            <p data-ui="hint" className={hintClass}>No submitted check-ins yet.</p>
          ) : (
            <div data-ui="table-wrap" className={tableWrapClass}>
              <table className={tableClass} data-ui="table">
                <thead><tr><th scope="col">Month</th><th scope="col">Due</th><th scope="col">Status</th></tr></thead>
                <tbody>
                  {months.map((m) => (
                    <tr key={`${m.year}-${m.month}`}>
                      <td><Link href={checkinsPath(orgRouteKey(org), monthValue(m.year, m.month))}>{monthTitle(m.year, m.month)}</Link></td>
                      <td>{dayText(m.due_on)}</td>
                      <td><Badge tone={CHECKIN_STATUS[m.status].tone}>{CHECKIN_STATUS[m.status].text}</Badge></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
          <p data-ui="hint" className={hintClass}>Check-ins start with December 2026. Earlier months can be filled in, but they are never marked overdue.</p>
        </section>
      )}
    </>
  );
}
