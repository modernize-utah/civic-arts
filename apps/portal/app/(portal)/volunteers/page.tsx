import Form from "next/form";
import { SubmitButton } from "@/components/SubmitButton";
import { Breadcrumb } from "@/components/Breadcrumb";
import { Notice, ProblemMessage } from "@/components/Notice";
import { VolunteerCsv } from "@/components/VolunteerCsv";
import { getAccess } from "@/lib/data/client";
import { formatDay } from "@/lib/admin/history";
import { myReportOrgs, periodsFor, utahDay } from "@/lib/reporting/reporting";
import { hoursText, monthLabel } from "@/lib/volunteers/volunteer-format";
import { activeOrgs, taskCategories, volunteerEntries, volunteerImports, volunteerTotals } from "@/lib/volunteers/volunteers";

export const metadata = { title: "Volunteer hours" };

type Search = { org?: string; period?: string; msg?: string };

// Task 2.7: an organization's volunteer hours for a calendar year, from the Volunteer Log or Clockify.
export default async function VolunteersPage({ searchParams }: { searchParams: Promise<Search> }) {
  const s = await searchParams;
  const [access, orgs] = await Promise.all([getAccess(), myReportOrgs()]);
  const org = orgs.find((o) => o.id === s.org) ?? (orgs.length === 1 ? orgs[0] : undefined);
  const periods = org ? (await periodsFor(org.id)).filter((p) => p.kind === "calendar_year") : [];
  const period = periods.find((p) => p.id === s.period) ?? (periods.length === 1 ? periods[0] : undefined);

  return (
    <>
      <Breadcrumb items={[{ label: "Volunteer hours" }]} />
      <h1>Volunteer hours</h1>
      <p className="hint">
        Volunteer hours for each organization and calendar year, from the Volunteer Log or a Clockify export. Youth volunteers appear only
        as &quot;Youth 1&quot;, &quot;Youth 2&quot;. The dollar value of volunteer time is not worked out yet.
      </p>
      <Notice msg={s.msg} />
      {orgs.length === 0 ? (
        <p>You do not have access to any organization&apos;s numbers.</p>
      ) : (
        <Form prefetch={false} action="/volunteers" key={JSON.stringify(s)} className="filters" aria-label="Choose an organization and year">
          <div className="field">
            <label htmlFor="vol-org">Organization</label>
            <select id="vol-org" name="org" defaultValue={org?.id ?? ""} required>
              {!org && <option value="">Choose</option>}
              {orgs.map((o) => (
                <option key={o.id} value={o.id}>
                  {o.name}
                </option>
              ))}
            </select>
          </div>
          {org && (
            <div className="field">
              <label htmlFor="vol-period">Calendar year</label>
              <select id="vol-period" name="period" defaultValue={period?.id ?? ""} required>
                {!period && <option value="">Choose</option>}
                {periods.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name}
                  </option>
                ))}
              </select>
            </div>
          )}
          <SubmitButton label={org ? "Open" : "Next"} pendingLabel="Opening…" className="btn btn-primary" />
        </Form>
      )}
      {org && periods.length === 0 && <p>There are no calendar-year periods yet. An administrator adds them on Reporting periods.</p>}
      {org && period && access && <Volunteers org={org} period={period} isAdmin={access.is_admin} />}
    </>
  );
}

async function Volunteers({
  org,
  period,
  isAdmin,
}: {
  org: { id: string; name: string; short_name: string };
  period: { id: string; name: string; starts_on: string; ends_on: string };
  isAdmin: boolean;
}) {
  const today = utahDay(new Date().toISOString());
  const [t, entries, imports, allOrgs, categories] = await Promise.all([
    volunteerTotals(org.id, period.starts_on, period.ends_on),
    volunteerEntries(org.id, period.id),
    isAdmin ? volunteerImports(period.id) : Promise.resolve([]),
    isAdmin ? activeOrgs() : Promise.resolve([]),
    isAdmin ? taskCategories() : Promise.resolve([]),
  ]);
  const source = t?.sources.find((x) => x.period_id === period.id);
  const orgName = (id: string) => allOrgs.find((o) => o.id === id)?.short_name ?? "";

  return (
    <section className="section" aria-labelledby="vol-h">
      <h2 id="vol-h">
        {org.short_name} {period.name}
      </h2>
      {!t ? (
        <ProblemMessage>
          <p>The volunteer hours could not be loaded. Reload the page.</p>
        </ProblemMessage>
      ) : !t.imported ? (
        <p>Not imported yet for {period.name}. Missing is not zero.</p>
      ) : (
        <>
          <p className="hint">
            From {source?.kind === "clockify" ? "a Clockify export" : "the Volunteer Log"}, imported{" "}
            {source ? `${formatDay(utahDay(source.imported_at))} by ${source.imported_by}` : ""}.
          </p>
          <dl className="item-facts">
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
          <div className="table-wrap">
            <table className="table">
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
          <div className="table-wrap">
            <table className="table">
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
          <div className="table-wrap">
            <table className="table">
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
            <details className="report-extra">
              <summary>Entries ({entries.length})</summary>
              <p className="hint">Names and emails are shown only to administrators, CASWJ staff, and the organization&apos;s leaders.</p>
              <div className="table-wrap">
                <table className="table">
                  <caption className="visually-hidden">Volunteer entries</caption>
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

      {isAdmin && (
        <VolunteerCsv
          period={{ id: period.id, name: period.name, starts_on: period.starts_on, ends_on: period.ends_on }}
          orgs={allOrgs}
          categories={categories}
          today={today}
        />
      )}
      {isAdmin && imports.length > 0 && (
        <details className="report-extra">
          <summary>Import history for {period.name} ({imports.length})</summary>
          <ol className="history">
            {imports.map((i) => (
              <li key={i.id}>
                {i.file_name} ({i.kind === "clockify" ? "Clockify" : "Volunteer Log"}), {formatDay(utahDay(i.created_at))} by{" "}
                {i.creator?.display_name ?? "someone"}: {i.rows_ready} entries for {i.organizations.map(orgName).join(", ")};{" "}
                {i.rows_problem} rows not imported
                {i.problems.length > 0 && (
                  <ul>
                    {i.problems.slice(0, 100).map((p) => (
                      <li key={`${p.row}:${p.reason}`}>
                        Row {p.row}: {p.reason}
                      </li>
                    ))}
                  </ul>
                )}
              </li>
            ))}
          </ol>
        </details>
      )}
    </section>
  );
}
