"use client";

import { useQuery } from "@tanstack/react-query";
import { fieldClass, formActionsClass, formClass, hintClass, sectionClass, textareaClass, messageClass, historyClass } from "@mc/portal-core/ui-classes";
import { ProblemMessage } from "@mc/portal-core/components/Notice";
import { SubmitButton } from "@mc/portal-core/components/SubmitButton";
import { ReportEntry } from "@/components/ReportEntry";
import { ReportSubmit } from "@/components/ReportSubmit";
import { reopenReport } from "./actions";
import { loadReportingNumbers } from "./reporting-queries";
import { NumbersSkeleton } from "./ZoneSkeletons";

export function ReportingNumbers({ orgSlug, periodSlug }: { orgSlug: string; periodSlug: string }) {
  const query = useQuery({
    queryKey: ["reporting-numbers", orgSlug, periodSlug],
    queryFn: () => loadReportingNumbers(orgSlug, periodSlug),
  });
  if (query.isLoading) return <NumbersSkeleton />;
  const data = query.data;
  if (!data) return <p>That report is not available.</p>;

  return (
    <section aria-labelledby="report-h" data-ui="section" className={sectionClass} id="report">
      <h2 id="report-h">{data.title}</h2>
      <p data-ui="hint" className={hintClass}>
        {data.range}
      </p>
      {data.failed && (
        <ProblemMessage>
          <p>Some numbers could not be loaded. Reload the page before entering anything.</p>
        </ProblemMessage>
      )}
      {data.locked && (
        <div className={messageClass} role="status" data-ui="message">
          <p>
            Submitted by {data.submittedBy} on {data.submittedAt}. The numbers are read-only.
          </p>
        </div>
      )}
      {data.metrics.length === 0 ? (
        <p>No numbers are entered here for this kind of period yet. Events and rehearsals are below; later tasks add budgets and volunteer hours.</p>
      ) : (
        <ReportEntry
          key={`${data.org.id}:${data.period.id}:${data.locked}`}
          org={data.org.id}
          period={data.period.id}
          metrics={data.metrics}
          locked={data.locked || data.failed}
          personName={data.access.display_name}
        />
      )}

      <div data-ui="section" className={sectionClass} id="submit">
        <h3>Submit</h3>
        {data.locked ? (
          data.access.is_admin ? (
            <form action={reopenReport} data-ui="form" className={formClass}>
              <input type="hidden" name="org" value={data.org.id} />
              <input type="hidden" name="period" value={data.period.id} />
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
        ) : data.org.can_submit && data.metrics.length > 0 ? (
          <ReportSubmit org={data.org.id} period={data.period.id} title={data.title} />
        ) : (
          <p data-ui="hint" className={hintClass}>
            {data.metrics.length === 0 ? "Nothing to submit for this period." : "The organization's leaders or an administrator submit the report."}
          </p>
        )}
        {data.events.length > 0 && (
          <ol className={historyClass}>
            {data.events.map((e) => (
              <li key={e.key}>{e.text}</li>
            ))}
          </ol>
        )}
      </div>
    </section>
  );
}
