import { Suspense } from "react";
import { fieldClass, filtersClass, formActionsClass, formClass, hintClass, sectionClass, selectClass, textareaClass, messageClass, historyClass } from "@mc/portal-core/ui-classes";
import Form from "next/form";
import { Breadcrumb } from "@mc/portal-core/components/Breadcrumb";
import { Notice, ProblemMessage } from "@mc/portal-core/components/Notice";
import { SubmitButton } from "@mc/portal-core/components/SubmitButton";
import { ReportEntry, type EntryMetric } from "@/components/ReportEntry";
import { ReportSubmit } from "@/components/ReportSubmit";
import { getAccess } from "@/lib/data/client";
import { findOrgByRoute, orgRouteKey } from "@mc/portal-core/org-slug";
import { formatDay } from "@mc/portal-core/admin/history";
import { fieldKey, utahDay, loadReport, metricsFor, MONTHS, myReportOrgs, periodsFor } from "@/lib/reporting/reporting";
import { reopenReport } from "../actions";
import { ItemsSection } from "../ItemsSection";
import { EnrollmentSection } from "../EnrollmentSection";
import { TotalsSection } from "../TotalsSection";
import { EnrollmentSkeleton, ItemsSkeleton, NumbersSkeleton, TotalsSkeleton } from "../ZoneSkeletons";
import { UUID } from "@mc/portal-core/validation";

export const metadata = { title: "Reporting" };

type Search = { org?: string; period?: string; msg?: string; production?: string; dup?: string };

// Task 2.3: enter an organization's numbers for a period. Numbers save as you type; Submit is separate.
// Task 2.4: its events and rehearsals for the period follow (ItemsSection).
// Task 2.4b: then its enrollment counts for a calendar year (EnrollmentSection).
// Task 2.5: then totals, goals, and comparisons with the equivalent earlier period (TotalsSection).
export default async function ReportingPage({ searchParams }: { searchParams: Promise<Search> }) {
  const s = await searchParams;
  const [access, orgs] = await Promise.all([getAccess(), myReportOrgs()]);
  const org = findOrgByRoute(orgs, s.org) ?? (orgs.length === 1 ? orgs[0] : undefined);
  const periods = org ? await periodsFor(org.id) : [];
  const period = periods.find((p) => p.id === s.period);
  const zone = `${org?.id}:${period?.id}`;

  return (
    <>
      <Breadcrumb items={[{ label: "Reporting" }]} />
      <h1>Reporting</h1>
      <p data-ui="hint" className={hintClass}>
        Choose an organization and a period, then enter its numbers. Each number saves on its own. Leave a field empty when the
        number is not known; 0 means zero. Submitting is a separate step.
      </p>
      <Notice msg={s.msg} />

      {orgs.length === 0 ? (
        <p>You do not have access to any organization&apos;s numbers.</p>
      ) : (
        <Form prefetch={false} action="/reporting" data-ui="filters" className={filtersClass} aria-label="Choose a report" key={zone}>
          <div data-ui="field" className={fieldClass}>
            <label htmlFor="report-org">Organization</label>
            <select id="report-org" name="org" defaultValue={org ? orgRouteKey(org) : ""} required className={selectClass}>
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
              <label htmlFor="report-period">Period</label>
              <select id="report-period" name="period" defaultValue={period?.id ?? ""} required className={selectClass}>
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
      {org && periods.length === 0 && (
        <p>There are no reporting periods yet. An administrator adds them on Reporting periods.</p>
      )}

      {/* Step 9 (criterion 4): each zone loads on its own behind its own skeleton. Keyed by organization and period,
          so the skeleton shows again only when Open picks a new report; a refresh after saving keeps the zone on screen. */}
      {org && period && access && (
        <>
          <Suspense key={`report:${zone}`} fallback={<NumbersSkeleton />}>
            <Report access={access} org={org} period={period} />
          </Suspense>
          <Suspense key={`items:${zone}`} fallback={<ItemsSkeleton />}>
            <ItemsSection
              org={org}
              period={period}
              canEnter
              production={s.production && UUID.test(s.production) ? s.production : undefined}
              dup={s.dup && UUID.test(s.dup) ? s.dup : undefined}
            />
          </Suspense>
          <Suspense key={`enrollment:${zone}`} fallback={<EnrollmentSkeleton />}>
            <EnrollmentSection org={org} period={period} periods={periods} isAdmin={access.is_admin} personName={access.display_name} />
          </Suspense>
          <Suspense key={`totals:${zone}`} fallback={<TotalsSkeleton />}>
            <TotalsSection org={org} period={period} periods={periods} personName={access.display_name} />
          </Suspense>
        </>
      )}
    </>
  );
}

async function Report({
  access,
  org,
  period,
}: {
  access: NonNullable<Awaited<ReturnType<typeof getAccess>>>;
  org: Awaited<ReturnType<typeof myReportOrgs>>[number];
  period: Awaited<ReturnType<typeof periodsFor>>[number];
}) {
  const r = await loadReport(org.id, period.id);
  const name = (id: string | null | undefined) => (id ? (r.names[id] ?? "someone") : "someone");
  const locked = Boolean(r.submission?.locked);
  const title = `${org.short_name} ${period.name}`;
  const shown = metricsFor(r.metrics, org, period);

  const metrics: EntryMetric[] = shown.map(({ metric, version }) => {
    const months = metric.frequency === "monthly" ? MONTHS.map((_, i) => i + 1) : [0];
    return {
      metricId: metric.id,
      name: metric.name,
      unit: version.unit,
      definition: version.definition,
      version: version.version,
      open: metric.status === "open",
      fields: months.map((month) => {
        const v = r.values.find((x) => x.metric_id === metric.id && x.month === month);
        return {
          key: fieldKey(metric.id, month),
          metricId: metric.id,
          month,
          label: month ? `${metric.name}, ${MONTHS[month - 1]}` : metric.name,
          saved: {
            value: v?.value === null || v?.value === undefined ? null : Number(v.value),
            is_estimate: v?.is_estimate ?? false,
            note: v?.note ?? "",
            row_version: v?.row_version ?? 0,
            at: v?.updated_at ?? null,
            by: v ? name(v.updated_by) : null,
          },
          history: v
            ? r.history
                .filter((h) => h.value_id === v.id)
                .map((h) => ({
                  row_version: h.row_version,
                  value: h.value === null ? null : Number(h.value),
                  is_estimate: h.is_estimate,
                  note: h.note,
                  by: name(h.changed_by),
                  at: h.changed_at,
                }))
            : [],
        };
      }),
    };
  });

  return (
    <section aria-labelledby="report-h" data-ui="section" className={sectionClass} id="report">
      <h2 id="report-h">{title}</h2>
      <p data-ui="hint" className={hintClass}>
        {formatDay(period.starts_on)} to {formatDay(period.ends_on)}.
      </p>
      {r.failed && (
        <ProblemMessage>
          <p>Some numbers could not be loaded. Reload the page before entering anything.</p>
        </ProblemMessage>
      )}
      {locked && r.submission && (
        <div className={messageClass} role="status" data-ui="message">
          <p>
            Submitted by {name(r.submission.submitted_by)} on {r.submission.submitted_at ? formatDay(utahDay(r.submission.submitted_at)) : ""}.
            The numbers are read-only.
          </p>
        </div>
      )}
      {metrics.length === 0 ? (
        <p>No numbers are entered here for this kind of period yet. Events and rehearsals are below; later tasks add budgets and volunteer hours.</p>
      ) : (
        <ReportEntry
          key={`${org.id}:${period.id}:${locked}`}
          org={org.id}
          period={period.id}
          metrics={metrics}
          locked={locked || Boolean(r.failed)}
          personName={access.display_name}
        />
      )}

      <div data-ui="section" className={sectionClass} id="submit">
        <h3>Submit</h3>
        {locked ? (
          access.is_admin ? (
            <form action={reopenReport} data-ui="form" className={formClass}>
              <input type="hidden" name="org" value={org.id} />
              <input type="hidden" name="period" value={period.id} />
              <div data-ui="field" className={fieldClass}>
                <label htmlFor="reopen-reason">Why it is being reopened</label>
                <textarea id="reopen-reason" name="reason" required maxLength={1000} rows={2} className={textareaClass} />
              </div>
              <div data-ui="form-actions" className={formActionsClass}>
                <SubmitButton label="Reopen report" pendingLabel="Reopening…" variant="outline" />
              </div>
            </form>
          ) : (
            <p data-ui="hint" className={hintClass}>Only an administrator can reopen a submitted report.</p>
          )
        ) : org.can_submit && metrics.length > 0 ? (
          <ReportSubmit org={org.id} period={period.id} title={title} />
        ) : (
          <p data-ui="hint" className={hintClass}>
            {metrics.length === 0 ? "Nothing to submit for this period." : "The organization's leaders or an administrator submit the report."}
          </p>
        )}
        {r.submission && r.submission.events.length > 0 && (
          <ol className={historyClass}>
            {r.submission.events.map((e) => (
              <li key={e.created_at + e.action}>
                {e.action === "submitted" ? "Submitted" : "Reopened"} by {name(e.actor_person_id)}, {formatDay(utahDay(e.created_at))}
                {e.reason ? `. Why: ${e.reason}` : ""}
              </li>
            ))}
          </ol>
        )}
      </div>
    </section>
  );
}
