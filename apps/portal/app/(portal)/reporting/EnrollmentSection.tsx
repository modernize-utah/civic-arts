import { ReportEntry, type EntryField, type EntryMetric } from "@/components/ReportEntry";
import { fieldClass, formActionsClass, formClass, formGridClass, hintClass, sectionClass, tableWrapClass, inputClass, historyClass, tableClass, reportExtraClass, itemAddClass, detailsSummaryClass } from "@mc/portal-core/ui-classes";
import { EnrollmentCsv } from "@/components/EnrollmentCsv";
import { SubmitButton } from "@mc/portal-core/components/SubmitButton";
import { callProcedure, currentActorId } from "@/lib/data/client";
import { getDb } from "@mc/db";
import { and } from "@prisma/orm-postgres/orm-client";
import { formatDay } from "@mc/portal-core/admin/history";
import { utahDay, versionInEffect, type OrgLite, type PeriodLite } from "@mc/portal-core/reporting/reporting-format";
import {
  BREAKDOWN_METRICS,
  BREAKDOWNS,
  categoryLabel,
  loadEnrollment,
  NOT_VALID_ZIP,
  type BreakdownRole,
} from "@/lib/reporting/enrollment";
import { compare, comparisonText, equivalentPeriod } from "@/lib/reporting/compare-format";
import { addEnrollmentZip, copyEnrollmentToParticipants } from "./enrollment-actions";
import { ProblemMessage } from "@mc/portal-core/components/Notice";

const HINTS: Partial<Record<BreakdownRole, string>> = {
  role: "People may choose several roles, so these can add up to more than the total.",
  heard: "People may choose several answers or none, so these need not add up to the total.",
  age_range: "Age ranges add up to no more than the total. Never crossed with ZIP codes.",
  zip: "ZIP codes add up to no more than the total. Never crossed with age ranges.",
};

// Task 2.4b: an organization's enrollment counts for a calendar year, typed (autosave) or, for
// administrators, counted from the website's participant export on their own device.
export async function EnrollmentSection({
  org,
  period,
  isAdmin,
  personName,
  periods = [],
}: {
  org: OrgLite;
  period: PeriodLite;
  periods?: PeriodLite[];
  isAdmin: boolean;
  personName: string;
}) {
  if (period.kind !== "calendar_year") {
    return (
      <section data-ui="section" className={sectionClass} aria-labelledby="enrollment-h" id="enrollment">
        <h2 id="enrollment-h">Enrollment</h2>
        <p>Enrollment is counted by calendar year, since it renews each January 1. Choose a calendar-year period to see it.</p>
      </section>
    );
  }

  const actorId = await currentActorId();
  // Task 2.5 criterion 20: last year's counts beside this year's.
  const lastYear = equivalentPeriod(period, periods);
  const [e, submission, people, participantRows, previousRows] = await Promise.all([
    loadEnrollment(org.id, period.id),
    getDb()
      .orm.portal.ReportSubmission.where((row) => and(row.organizationId.eq(org.id), row.periodId.eq(period.id)))
      .first(),
    callProcedure(actorId, "report_people", { p_org: org.id }).catch(() => []),
    getDb()
      .orm.portal.ReportValue.where((row) =>
        and(row.organizationId.eq(org.id), row.periodId.eq(period.id), row.month.eq(0)),
      )
      .all(),
    lastYear
      ? getDb()
          .orm.portal.EnrollmentCount.where((row) =>
            and(row.organizationId.eq(org.id), row.periodId.eq(lastYear.id)),
          )
          .all()
      : Promise.resolve([]),
  ]);
  const names: Record<string, string> = {};
  for (const p of (people ?? []) as { id: string; display_name: string }[]) names[p.id] = p.display_name;
  const name = (id: string) => names[id] ?? "someone";
  const locked = Boolean(submission?.locked) || e.failed;
  const participants = {
    data: participantRows.map((row) => ({
      metric_id: row.metricId,
      value: row.value == null ? null : String(row.value),
      row_version: row.rowVersion,
    })),
  };
  const previous = {
    data: previousRows.map((row) => ({
      metric_id: row.metricId,
      category: row.category,
      value: row.value == null ? null : Number(row.value),
      metric_version_id: row.metricVersionId,
    })),
  };
  const metricOf = (role: BreakdownRole) => e.metrics.find((m) => m.name === BREAKDOWN_METRICS[role]);

  const field = (role: BreakdownRole, metricId: string, category: string, title: string): EntryField => {
    const c = e.counts.find((x) => x.metric_id === metricId && x.category === category);
    return {
      key: `${metricId}:${category}`,
      metricId,
      month: 0,
      category,
      label: `${title}, ${categoryLabel(role, category)}`,
      saved: {
        value: c?.value === null || c?.value === undefined ? null : Number(c.value),
        is_estimate: c?.is_estimate ?? false,
        note: c?.note ?? "",
        row_version: c?.row_version ?? 0,
        at: c?.updated_at ?? null,
        by: c ? name(c.updated_by) : null,
      },
      history: c
        ? e.history
            .filter((h) => h.count_id === c.id)
            .map((h) => ({
              row_version: h.row_version,
              value: h.value === null ? null : Number(h.value),
              is_estimate: h.is_estimate,
              note: h.note,
              by: h.source === "csv" ? `${name(h.changed_by)} (counted from a file)` : name(h.changed_by),
              at: h.changed_at,
            }))
        : [],
    };
  };

  const metrics: EntryMetric[] = [];
  for (const b of BREAKDOWNS) {
    const m = metricOf(b.role);
    const v = m && versionInEffect(m, period.starts_on);
    if (!m || !v || m.retired_at) continue;
    const cats = b.choices
      ? Object.keys(b.choices)
      : e.counts
          .filter((c) => c.metric_id === m.id)
          .map((c) => c.category)
          .sort((a, z) => (a === NOT_VALID_ZIP ? 1 : z === NOT_VALID_ZIP ? -1 : a.localeCompare(z)));
    metrics.push({
      metricId: m.id,
      name: m.name,
      unit: "count",
      definition: [v.definition, HINTS[b.role]].filter(Boolean).join(" "),
      version: v.version,
      open: m.status === "open",
      fields: cats.map((c) => field(b.role, m.id, c, m.name)),
    });
  }

  // Criterion 20: every count with last year's and the change. A row only one year has reads "New" or "None this year".
  type Prev = { metric_id: string; category: string; value: unknown; metric_version_id: string };
  const prevRows = (previous.data ?? []) as Prev[];
  const curVersion = (metricId: string, category: string) =>
    e.counts.find((x) => x.metric_id === metricId && x.category === category)?.metric_version_id;
  const yearRows = lastYear
    ? BREAKDOWNS.flatMap((b) => {
        const m = metricOf(b.role);
        if (!m) return [];
        const cats = Array.from(
          new Set([...e.counts.filter((c) => c.metric_id === m.id).map((c) => c.category), ...prevRows.filter((c) => c.metric_id === m.id).map((c) => c.category)]),
        ).sort((a, z) => {
          // The form's order for fixed choices; ZIP codes in number order with "Not given" last.
          const order = b.choices ? Object.keys(b.choices) : null;
          if (order) return order.indexOf(a) - order.indexOf(z);
          return a === NOT_VALID_ZIP ? 1 : z === NOT_VALID_ZIP ? -1 : a.localeCompare(z);
        });
        return cats.map((cat) => {
          const c = e.counts.find((x) => x.metric_id === m.id && x.category === cat);
          const pr = prevRows.find((x) => x.metric_id === m.id && x.category === cat);
          const cur = c?.value === null || c?.value === undefined ? null : Number(c.value);
          const pv = pr?.value === null || pr?.value === undefined ? null : Number(pr.value);
          const text =
            !c && pr ? "None this year" : !pr && c ? (cur === null ? "Not entered" : cur === 0 ? "No earlier number" : "New")
            : comparisonText("count", compare("count",
                { value: cur, incomplete: false, versionKey: curVersion(m.id, cat) ?? "", changedWithin: false },
                { value: pv, incomplete: false, versionKey: pr?.metric_version_id ?? "", changedWithin: false }));
          return { key: `${m.id}:${cat}`, breakdown: cat === "all" ? m.name : `${m.name}: ${categoryLabel(b.role, cat)}`, cur, pv, text, hasPrev: Boolean(pr) };
        });
      })
    : [];

  const zipMetric = metricOf("zip");
  const count = (role: BreakdownRole) => {
    const m = metricOf(role);
    const c = m && e.counts.find((x) => x.metric_id === m.id && x.category === "all");
    return c?.value === null || c?.value === undefined ? null : Number(c.value);
  };
  const participantMetric = (n: string) => e.metrics.find((m) => m.name === n);
  const wjP = participantMetric("Participants who live in West Jordan");
  const otherP = participantMetric("Participants from other communities");
  const pv = (id?: string) => ((participants.data ?? []) as { metric_id: string; value: string | null; row_version: number }[]).find((x) => x.metric_id === id);
  const wj = count("west_jordan");
  const other = count("other_residents");
  const canCopy = org.kind === "ao" && !locked && wjP && otherP && wj !== null && other !== null;

  return (
    <section data-ui="section" className={sectionClass} aria-labelledby="enrollment-h" id="enrollment">
      <h2 id="enrollment-h">Enrollment</h2>
      <p data-ui="hint" className={hintClass}>
        Counts from the Program Participant Enrollment form for {org.short_name}, {period.name}. Counts only: never names,
        emails, or anything that describes one person.
        {org.kind === "society" ? " For CASWJ, these are the people who chose General Volunteer/Participant." : ""}
      </p>
      {e.failed && (
        <ProblemMessage>
          <p>Some enrollment counts could not be loaded. Reload the page before entering anything.</p>
        </ProblemMessage>
      )}
      {submission?.locked && (
        <p data-ui="hint" className={hintClass}>This year&apos;s report is submitted, so these counts are read-only until an administrator reopens it.</p>
      )}

      {isAdmin && !locked && (
        <EnrollmentCsv org={{ id: org.id, name: org.name, kind: org.kind }} period={period.id} year={Number(period.starts_on.slice(0, 4))} />
      )}
      {e.imports.length > 0 && (
        <details className={reportExtraClass}>
          <summary className={detailsSummaryClass}>Counted from a file ({e.imports.length})</summary>
          <ol className={historyClass}>
            {e.imports.map((i) => (
              <li key={i.id}>
                {i.rows_counted.toLocaleString("en-US")} counted, {i.rows_skipped.toLocaleString("en-US")} not counted, by {name(i.created_by)},{" "}
                {formatDay(utahDay(i.created_at))}
              </li>
            ))}
          </ol>
        </details>
      )}

      <ReportEntry
        // A new ZIP row or a count from a file starts the area afresh with the saved counts.
        key={`enrollment:${org.id}:${period.id}:${locked}:${e.imports.length}:${metrics.flatMap((m) => m.fields.map((x) => x.category)).join(",")}`}
        org={org.id}
        period={period.id}
        metrics={metrics}
        locked={locked}
        personName={personName}
        storeKey={`caswj-report-draft:enrollment:${org.id}:${period.id}`}
        enrollment
      />

      {lastYear && (
        <details className={reportExtraClass} id="enrollment-compare">
          <summary className={detailsSummaryClass}>Compared with {lastYear.name}</summary>
          {yearRows.length === 0 ? (
            <p>No enrollment counts in either year yet.</p>
          ) : (
            <div data-ui="table-wrap" className={tableWrapClass}>
              <table className={tableClass} data-ui="table">
                <thead>
                  <tr>
                    <th scope="col">Count</th>
                    <th scope="col" className="num">{lastYear.name}</th>
                    <th scope="col" className="num">{period.name}</th>
                    <th scope="col">Change</th>
                  </tr>
                </thead>
                <tbody>
                  {yearRows.map((r) => (
                    <tr key={r.key}>
                      <td>
                        <strong>{r.breakdown}</strong>
                      </td>
                      <td className="num">{r.hasPrev ? (r.pv === null ? "Not entered" : r.pv.toLocaleString("en-US")) : "None"}</td>
                      <td className="num">{r.cur === null ? "Not entered" : r.cur.toLocaleString("en-US")}</td>
                      <td>{r.text}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </details>
      )}

      {!locked && zipMetric && (
        <form action={addEnrollmentZip} data-ui="form form-grid" className={formGridClass + " " + itemAddClass} aria-labelledby="add-zip-h">
          <h3 id="add-zip-h">Add a ZIP code</h3>
          <input type="hidden" name="org" value={org.id} />
          <input type="hidden" name="period" value={period.id} />
          <input type="hidden" name="metric" value={zipMetric.id} />
          <div data-ui="field" className={fieldClass}>
            <label htmlFor="enroll-zip">ZIP code</label>
            <input id="enroll-zip" name="zip" inputMode="numeric" pattern="\d{5}" maxLength={5} required className={inputClass} />
          </div>
          <div data-ui="field" className={fieldClass}>
            <label htmlFor="enroll-zip-count">Participants enrolled from it</label>
            <input id="enroll-zip-count" name="count" inputMode="numeric" pattern="\d+" required className={inputClass} />
          </div>
          <div data-ui="form-actions" className={formActionsClass}>
            <SubmitButton label="Add ZIP code" pendingLabel="Adding…" variant="outline" />
          </div>
        </form>
      )}

      {canCopy && (
        <form action={copyEnrollmentToParticipants} data-ui="form" className={formClass}>
          <h3>Use for the participant numbers</h3>
          <p data-ui="hint" className={hintClass}>
            Copies {wj.toLocaleString("en-US")} West Jordan and {other.toLocaleString("en-US")} other enrolled participants into
            &quot;Participants who live in West Jordan&quot; and &quot;Participants from other communities&quot; above (now{" "}
            {pv(wjP.id)?.value ?? "not entered"} and {pv(otherP.id)?.value ?? "not entered"}). Use it only if everyone who took part
            enrolled. If someone changed those numbers since this page loaded, nothing is copied.
          </p>
          <input type="hidden" name="org" value={org.id} />
          <input type="hidden" name="period" value={period.id} />
          <input type="hidden" name="wj_metric" value={wjP.id} />
          <input type="hidden" name="wj_value" value={wj} />
          <input type="hidden" name="wj_expected" value={pv(wjP.id)?.row_version ?? 0} />
          <input type="hidden" name="other_metric" value={otherP.id} />
          <input type="hidden" name="other_value" value={other} />
          <input type="hidden" name="other_expected" value={pv(otherP.id)?.row_version ?? 0} />
          <div data-ui="form-actions" className={formActionsClass}>
            <SubmitButton label="Copy into participant numbers" pendingLabel="Copying…" variant="outline" />
          </div>
        </form>
      )}
    </section>
  );
}
