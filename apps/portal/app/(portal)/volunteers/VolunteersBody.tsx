"use client";

import { useQuery } from "@tanstack/react-query";
import { hintClass, sectionClass, tableWrapClass, tableClass, itemFactsClass, reportExtraClass, detailsSummaryClass } from "@mc/portal-core/ui-classes";
import { ProblemMessage } from "@mc/portal-core/components/Notice";
import { formatDay } from "@mc/portal-core/admin/history";
import { hoursText, monthLabel } from "@mc/portal-core/volunteers/volunteer-format";
import { loadVolunteerHours } from "./volunteer-queries";

export function Volunteers({ orgSlug, periodSlug }: { orgSlug: string; periodSlug: string }) {
  const query = useQuery({
    queryKey: ["volunteers", orgSlug, periodSlug],
    queryFn: () => loadVolunteerHours(orgSlug, periodSlug),
  });
  if (query.isLoading) return <p>Loading volunteer hours…</p>;
  const data = query.data;
  if (!data) return <p>That page is not available.</p>;
  const { org, period, totals: t, entries } = data;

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
