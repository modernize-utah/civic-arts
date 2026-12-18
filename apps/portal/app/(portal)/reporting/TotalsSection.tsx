import { Badge, ProblemMessage } from "@mc/portal-core/components/Notice";
import { hintClass, sectionClass, tableWrapClass, tableClass, cellSubClass, cellMissingClass, itemAddClass, detailsSummaryClass } from "@mc/portal-core/ui-classes";
import { totalsNameClass, totalsTableClass } from "@mc/portal-core/ui-charts";
import { ReportEntry, type EntryMetric } from "@/components/ReportEntry";
import { formatDay } from "@mc/portal-core/admin/history";
import { listMetrics } from "@/lib/admin/metrics";
import { callProcedure, currentActorId } from "@/lib/data/client";
import { getDb } from "@mc/db";
import { and } from "@prisma/orm-postgres/orm-client";
import {
  GOAL_WORDS,
  goalLabel,
  lastGoalText,
  numberText,
  periodMonths,
  progressText,
  runningTotal,
  type GoalStatus,
} from "@/lib/reporting/compare-format";
import { fieldKey, type OrgLite, type PeriodLite } from "@mc/portal-core/reporting/reporting-format";
import { loadTotals, type Row } from "@/lib/reporting/totals";
import { TotalsCharts, type ChartData } from "@/components/TotalsCharts";

const TONE: Record<GoalStatus, "good" | "warn" | "bad" | "muted"> = {
  none: "muted",
  "not-entered": "muted",
  reached: "good",
  within: "good",
  "not-reached": "warn",
  over: "bad",
};

const periodWord = (p: PeriodLite) =>
  p.kind === "calendar_year" || p.kind === "fiscal_year" ? "year" : p.kind === "season" ? "season" : "period";

// Task 2.5: per-period totals, goals, and comparisons with the equivalent earlier period, with charts.
export async function TotalsSection({
  org,
  period,
  periods,
  personName,
}: {
  org: OrgLite;
  period: PeriodLite;
  periods: PeriodLite[];
  personName: string;
}) {
  const actorId = await currentActorId();
  const [metrics, submission, people] = await Promise.all([
    listMetrics(),
    getDb()
      .orm.portal.ReportSubmission.where((row) => and(row.organizationId.eq(org.id), row.periodId.eq(period.id)))
      .first(),
    callProcedure(actorId, "report_people", { p_org: org.id }).catch(() => []),
  ]);
  const t = await loadTotals(org, period, periods, metrics);
  const locked = Boolean(submission?.locked);
  const names: Record<string, string> = {};
  for (const p of (people ?? []) as { id: string; display_name: string }[]) names[p.id] = p.display_name;
  const name = (id: string | null | undefined) => (id ? (names[id] ?? "someone") : "someone");
  const { spans, earlier } = t;
  const word = periodWord(period);
  const lastLabel = word === "year" ? "Last year" : `Last ${word}`;

  const comparedWith = !earlier
    ? period.kind === "grant" || period.kind === "custom"
      ? "Grant and custom periods are not compared with another period."
      : `There is no earlier ${period.kind === "season" ? "season of this organization" : word} of the same kind on the list, so nothing is compared.`
    : spans.notStarted
      ? "This period has not started yet."
      : spans.soFar && spans.earlier
        ? `So far, compared with the same dates in ${earlier.name}: ${formatDay(spans.current.from)} to ${formatDay(spans.current.to)}, and ${formatDay(spans.earlier.from)} to ${formatDay(spans.earlier.to)}. Typed numbers have no dates inside a period, so for them ${earlier.name} shows its full ${word}.`
        : `Compared with ${earlier.name}.`;

  const goalRows = t.rows.filter((r) => r.goalAllowed);
  const goalMetrics: EntryMetric[] = goalRows.map((r) => ({
    metricId: r.metric.id,
    name: `Goal: ${r.metric.name}`,
    unit: r.version.unit,
    definition: r.version.definition,
    version: r.version.version,
    open: false,
    fields: [
      {
        key: fieldKey(r.metric.id, 0),
        metricId: r.metric.id,
        month: 0,
        label: `Goal for ${r.metric.name}`,
        saved: {
          value: r.goal?.target ?? null,
          is_estimate: r.goal?.at_most ?? false,
          note: r.goal?.note ?? "",
          row_version: r.goal?.row_version ?? 0,
          at: r.goal?.updated_at ?? null,
          by: r.goal ? name(r.goal.updated_by) : null,
        },
        history: r.goal
          ? t.goalHistory
              .filter((h) => h.goal_id === r.goal!.id)
              .map((h) => ({ row_version: h.row_version, value: h.target, is_estimate: h.at_most, note: h.note, by: name(h.changed_by), at: h.changed_at }))
          : [],
      },
    ],
  }));

  // Charts (criterion 22): goals, attendance by month, and change from the earlier period.
  const months = periodMonths(period);
  const prevMonths = earlier ? periodMonths(earlier) : [];
  const byMonth = (list: { month: string; attendance: number | null }[] | undefined) =>
    Object.fromEntries((list ?? []).map((m) => [m.month, Number(m.attendance ?? 0)]));
  const attendanceRow = t.rows.find((r) => r.metric.name === "Attendance, period total");
  const chart: ChartData = {
    title: `${org.short_name} ${period.name}`,
    goals: t.rows
      .filter((r) => r.goal && r.goal.target !== null)
      .map((r) => ({
        name: r.metric.name,
        unit: r.unit,
        value: r.cur.value,
        target: r.goal!.target!,
        atMost: r.goal!.at_most,
        status: GOAL_WORDS[r.goalStatus],
        tone: TONE[r.goalStatus],
        progress: progressText(r.unit, r.cur.value, r.goal!.target),
      })),
    attendance:
      // Missing is never drawn as zero: no line for a period with no attendance entered.
      org.kind === "ao" && t.current && attendanceRow && attendanceRow.cur.value !== null
        ? {
            labels: months.map((m) => new Date(`${m}-15T12:00:00Z`).toLocaleDateString("en-US", { month: "short", timeZone: "UTC" })),
            current: runningTotal(months, byMonth(t.current.months), spans.current.to),
            earlier:
              t.previous && spans.earlier && attendanceRow.prev?.value != null
                ? runningTotal(prevMonths, byMonth(t.previous.months), spans.earlier.to)
                : null,
            currentName: period.name,
            earlierName: t.previous && attendanceRow.prev?.value != null ? (earlier?.name ?? null) : null,
            earlierMissing: Boolean(earlier && attendanceRow.prev?.value == null),
            incomplete: attendanceRow.cur.incomplete || Boolean(attendanceRow.prev?.incomplete),
          }
        : null,
    changes: earlier
      ? t.rows
          .filter((r) => r.prev)
          .map((r) => ({
            name: r.metric.name,
            unit: r.unit,
            kind: r.comparison.kind,
            value: r.comparison.kind === "change" ? (r.comparison.points ? r.comparison.diff : r.comparison.pct) : null,
            points: r.comparison.kind === "change" && r.comparison.points,
            text: r.comparisonText,
          }))
      : [],
    earlierName: earlier?.name ?? null,
  };

  return (
    <section aria-labelledby="totals-h" data-ui="section" className={sectionClass} id="totals">
      <h2 id="totals-h">Totals, goals, and comparisons</h2>
      <p data-ui="hint" className={hintClass}>{comparedWith}</p>
      {t.failed && (
        <ProblemMessage>
          <p>Some totals could not be loaded. Reload the page to try again.</p>
        </ProblemMessage>
      )}
      {org.kind === "ao" && t.current && (
        <p data-ui="hint" className={hintClass}>
          Counted from events and rehearsals dated in the period. Auditions are not activities ({t.current.auditions}). Cancelled:{" "}
          {t.current.cancelled_events} {t.current.cancelled_events === 1 ? "event" : "events"}, {t.current.cancelled_rehearsals}{" "}
          {t.current.cancelled_rehearsals === 1 ? "rehearsal" : "rehearsals"}. Removed items are left out.
        </p>
      )}

      {t.rows.length === 0 ? (
        <p>No totals for this kind of period yet.</p>
      ) : (
        <div data-ui="table-wrap" className={tableWrapClass}>
          <table className={`${tableClass} ${totalsTableClass}`} data-ui="table">
            <caption className="sr-only">Totals for {period.name}, with {earlier ? earlier.name : "no earlier period"} and goals</caption>
            <thead>
              <tr>
                <th scope="col">Number</th>
                <th scope="col" className="num">
                  {period.name}
                </th>
                <th scope="col" className="num">
                  {earlier ? earlier.name : "Earlier"}
                </th>
                <th scope="col">Change</th>
                <th scope="col">Goal</th>
              </tr>
            </thead>
            <tbody>
              {t.rows.map((r) => (
                <TotalRow key={r.metric.id} r={r} soFar={spans.soFar} hasEarlier={Boolean(earlier)} lastLabel={lastLabel} />
              ))}
            </tbody>
          </table>
        </div>
      )}

      <TotalsCharts data={chart} />

      {goalRows.length > 0 && (
        <div data-ui="section" className={sectionClass} id="goals">
          <h3>Goals</h3>
          {locked ? (
            <p data-ui="hint" className={hintClass}>The report is submitted, so goals are read-only until an administrator reopens it.</p>
          ) : org.can_submit ? (
            <details className={itemAddClass}>
              <summary className={detailsSummaryClass}>Set goals</summary>
              <p data-ui="hint" className={hintClass}>
                Leave a goal empty for no goal; 0 is a real goal. Tick &ldquo;At most&rdquo; when less is better. Goals save on their own.
              </p>
              <ReportEntry
                key={`goals:${org.id}:${period.id}:${locked}`}
                org={org.id}
                period={period.id}
                metrics={goalMetrics}
                locked={false}
                personName={personName}
                storeKey={`caswj-goal-draft:${org.id}:${period.id}`}
                goal
              />
            </details>
          ) : (
            <p data-ui="hint" className={hintClass}>The organization&apos;s leaders or an administrator set goals.</p>
          )}
        </div>
      )}
    </section>
  );
}

function TotalRow({ r, soFar, hasEarlier, lastLabel }: { r: Row; soFar: boolean; hasEarlier: boolean; lastLabel: string }) {
  const g = r.goal && r.goal.target !== null ? r.goal : null;
  const missing = (v: number | null) => (v === null ? "cell-missing" : undefined);
  return (
    <tr>
      <td className={totalsNameClass}>
        <strong>{r.metric.name}</strong>
        <details className={cellSubClass}>
          <summary className={detailsSummaryClass}>Definition</summary>
          {r.version.definition} Version {r.version.version}.
        </details>
      </td>
      <td className="num">
        <span className={missing(r.cur.value)}>{numberText(r.unit, r.cur.value)}</span>
        {r.notes.map((n) => (
          <div key={n} className={cellSubClass}>
            {n}
          </div>
        ))}
      </td>
      <td className="num">
        {r.prev ? (
          <>
            <span className={missing(r.prev.value)}>{r.prev.value === null ? "No earlier number" : numberText(r.unit, r.prev.value)}</span>
            {r.prev.incomplete && r.prev.value !== null && <div className={cellSubClass}>Incomplete</div>}
            {soFar && !r.fromItems && r.prev.value !== null && <div className={cellSubClass}>Full {lastLabel.replace("Last ", "")}</div>}
          </>
        ) : (
          <span className={cellMissingClass}>{hasEarlier ? "Not compared" : "None"}</span>
        )}
      </td>
      <td>{r.comparisonText}</td>
      <td>
        {!r.goalAllowed ? (
          <span className={cellMissingClass}>No goal for this number</span>
        ) : g ? (
          <>
            <Badge tone={TONE[r.goalStatus]}>{GOAL_WORDS[r.goalStatus]}</Badge>
            <div>{goalLabel(r.unit, g.target!, g.at_most)}</div>
            <div className={cellSubClass}>{progressText(r.unit, r.cur.value, g.target)}</div>
          </>
        ) : (
          <span className={cellMissingClass}>No goal set</span>
        )}
        {r.goalAllowed && hasEarlier && (
          <div className={cellSubClass}>
            {lastGoalText(r.unit, r.prevGoal?.target ?? null, r.prevGoal?.at_most ?? false, r.prevResult, lastLabel)}
          </div>
        )}
      </td>
    </tr>
  );
}
