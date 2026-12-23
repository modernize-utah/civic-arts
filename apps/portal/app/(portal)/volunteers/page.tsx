import Form from "next/form";
import { fieldClass, filtersClass, hintClass, sectionClass, tableWrapClass, selectClass, tableClass, itemFactsClass, reportExtraClass, detailsSummaryClass } from "@mc/portal-core/ui-classes";
import { SubmitButton } from "@mc/portal-core/components/SubmitButton";
import { Breadcrumb } from "@mc/portal-core/components/Breadcrumb";
import { Notice, ProblemMessage } from "@mc/portal-core/components/Notice";
import { getAccess } from "@/lib/data/client";
import { formatDay } from "@mc/portal-core/admin/history";
import { myReportOrgs, periodsFor } from "@/lib/reporting/reporting";
import { findOrgByRoute, orgRouteKey } from "@mc/portal-core/org-slug";
import { hoursText, monthLabel } from "@mc/portal-core/volunteers/volunteer-format";
import { volunteerEntries, volunteerTotals } from "@/lib/volunteers/volunteers";

export const metadata = { title: "Volunteer hours" };

type Search = { org?: string; period?: string; msg?: string };

// Task 2.7: an organization's volunteer hours for a calendar year, from the Volunteer Log or Clockify.
export default async function VolunteersPage({ searchParams }: { searchParams: Promise<Search> }) {
  const s = await searchParams;
  const [access, orgs] = await Promise.all([getAccess(), myReportOrgs()]);
  const org = findOrgByRoute(orgs, s.org) ?? (orgs.length === 1 ? orgs[0] : undefined);
  const periods = org ? (await periodsFor(org.id)).filter((p) => p.kind === "calendar_year") : [];
  const period = periods.find((p) => p.id === s.period) ?? (periods.length === 1 ? periods[0] : undefined);

  return (
    <>
      <Breadcrumb items={[{ label: "Volunteer hours" }]} />
      <h1>Volunteer hours</h1>
      <p data-ui="hint" className={hintClass}>
        Volunteer hours recorded in Time Track for each organization and calendar year. Paid and professional time is not included.
      </p>
      <Notice msg={s.msg} />
      {orgs.length === 0 ? (
        <p>You do not have access to any organization&apos;s numbers.</p>
      ) : (
        <Form prefetch={false} action="/volunteers" key={JSON.stringify(s)} data-ui="filters" className={filtersClass} aria-label="Choose an organization and year">
          <div data-ui="field" className={fieldClass}>
            <label htmlFor="vol-org">Organization</label>
            <select id="vol-org" name="org" defaultValue={org ? orgRouteKey(org) : ""} required className={selectClass}>
              {!org && <option value="">Choose</option>}
              {orgs.map((o) => (
                <option key={o.id} value={orgRouteKey(o)}>
                  {o.name}
                </option>
              ))}
            </select>
          </div>
          {org && (
            <div data-ui="field" className={fieldClass}>
              <label htmlFor="vol-period">Calendar year</label>
              <select id="vol-period" name="period" defaultValue={period?.id ?? ""} required className={selectClass}>
                {!period && <option value="">Choose</option>}
                {periods.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name}
                  </option>
                ))}
              </select>
            </div>
          )}
          <SubmitButton label={org ? "Open" : "Next"} pendingLabel="Opening…" />
        </Form>
      )}
      {org && periods.length === 0 && <p>There are no calendar-year periods yet. An administrator adds them on Reporting periods.</p>}
      {org && period && access && <Volunteers org={org} period={period} />}
    </>
  );
}

async function Volunteers({
  org,
  period,
}: {
  org: { id: string; name: string; short_name: string };
  period: { id: string; name: string; starts_on: string; ends_on: string };
}) {
  const [t, entries] = await Promise.all([
    volunteerTotals(org.id, period.starts_on, period.ends_on),
    volunteerEntries(org.id, period.starts_on, period.ends_on),
  ]);

  return (
    <section data-ui="section" className={sectionClass} aria-labelledby="vol-h">
      <h2 id="vol-h">
        {org.short_name} {period.name}
      </h2>
      {!t ? (
        <ProblemMessage>
          <p>The volunteer hours could not be loaded. Reload the page.</p>
        </ProblemMessage>
      ) : (
        <>
          <p data-ui="hint" className={hintClass}>From Time Track.</p>
          <dl className={itemFactsClass}>
            <dt>Volunteer hours</dt>
            <dd>{hoursText(t.hours ?? 0)}</dd>
            <dt>Different volunteers</dt>
            <dd>{t.unique_volunteers}</dd>
            <dt>Entries</dt>
            <dd>
              {t.entries}
              {t.youth_entries > 0 ? ` (${t.youth_entries} by youth volunteers)` : ""}
            </dd>
          </dl>
          <div data-ui="table-wrap" className={tableWrapClass}>
            <table className={tableClass} data-ui="table">
              <caption>Hours by month</caption>
              <thead>
                <tr>
                  <th scope="col">Month</th>
                  <th scope="col">Hours</th>
                </tr>
              </thead>
              <tbody>
                {t.by_month.map((m) => (
                  <tr key={m.month}>
                    <th scope="row">{monthLabel(m.month)}</th>
                    <td>{m.hours}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <div data-ui="table-wrap" className={tableWrapClass}>
            <table className={tableClass} data-ui="table">
              <caption>Hours by task category</caption>
              <thead>
                <tr>
                  <th scope="col">Task category</th>
                  <th scope="col">Hours</th>
                </tr>
              </thead>
              <tbody>
                {t.by_category.map((c) => (
                  <tr key={c.name}>
                    <th scope="row">{c.name}</th>
                    <td>{c.hours}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <div data-ui="table-wrap" className={tableWrapClass}>
            <table className={tableClass} data-ui="table">
              <caption>Hours by project or event</caption>
              <thead>
                <tr>
                  <th scope="col">Project or event</th>
                  <th scope="col">Hours</th>
                </tr>
              </thead>
              <tbody>
                {t.by_project.map((p) => (
                  <tr key={p.name}>
                    <th scope="row">{p.name}</th>
                    <td>{p.hours}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          {entries.length > 0 && (
            <details className={reportExtraClass}>
              <summary className={detailsSummaryClass}>Entries ({entries.length})</summary>
              <p data-ui="hint" className={hintClass}>Names and emails are shown only to administrators, CASWJ staff, and the organization&apos;s leaders.</p>
              <div data-ui="table-wrap" className={tableWrapClass}>
                <table className={tableClass} data-ui="table">
                  <caption className="sr-only">Volunteer entries</caption>
                  <thead>
                    <tr>
                      <th scope="col">Date</th>
                      <th scope="col">Volunteer</th>
                      <th scope="col">Task category</th>
                      <th scope="col">Project or event</th>
                      <th scope="col">Hours</th>
                    </tr>
                  </thead>
                  <tbody>
                    {entries.map((e) => (
                      <tr key={e.id}>
                        <td>{formatDay(e.entry_date)}</td>
                        <td>{e.youth_label ?? [e.volunteer_name, e.volunteer_email].filter(Boolean).join(", ")}</td>
                        <td>{e.task?.name ?? ""}</td>
                        <td>{e.project ?? ""}</td>
                        <td>{e.hours}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </details>
          )}
        </>
      )}

    </section>
  );
}
