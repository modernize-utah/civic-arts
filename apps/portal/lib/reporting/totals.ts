import { callProcedure, currentActorId } from "@/lib/data/client";
import { getDb } from "@mc/db";
import { formatDay } from "@mc/portal-core/admin/history";
import type { Metric, MetricVersion } from "@mc/portal-core/admin/metrics-format";
import {
  compare,
  comparisonText,
  numberText,
  equivalentPeriod,
  goalStatus,
  spansFor,
  type Comparison,
  type GoalStatus,
  type Side,
  type Spans,
  type Unit,
} from "./compare-format";
import { metricsFor, utahDay, versionInEffect, type OrgLite, type PeriodLite } from "@mc/portal-core/reporting/reporting-format";
import { budgetSummary, type BudgetSummary } from "@/lib/finance/budgets";
import type { Category } from "@mc/portal-core/finance/budget-format";
import { volunteerTotals, type VolunteerTotals } from "@/lib/volunteers/volunteers";

// Task 2.5: totals, goals, and comparisons for one organization and period. The database decides who sees
// what (item_totals refuses other organizations; goals and numbers are read through row-level security).

type ItemSum = { value: number | null; entered: number; missing: number; estimates: number };
export type ItemTotals = {
  activities: number;
  free_activities: number;
  free_unknown: number;
  rehearsals: number;
  cancelled_events: number;
  cancelled_rehearsals: number;
  auditions: number;
  sums: Record<string, ItemSum>;
  months: { month: string; attendance: number | null; events: number }[];
};

export type GoalSaved = {
  id: string;
  metric_id: string;
  metric_version_id: string;
  target: number | null;
  at_most: boolean;
  note: string | null;
  row_version: number;
  updated_by: string;
  updated_at: string;
};
export type GoalHistory = {
  goal_id: string;
  row_version: number;
  target: number | null;
  at_most: boolean;
  note: string | null;
  changed_by: string;
  changed_at: string;
};

export type Row = {
  metric: Metric;
  version: MetricVersion;
  unit: Unit;
  // From events and rehearsals (counted to the same date in both periods while a period is running).
  fromItems: boolean;
  // Words under the number: "from 8 of 10 events; 2 not entered", "Includes estimates", ...
  notes: string[];
  cur: Side;
  prev: Side | null;
  comparison: Comparison;
  comparisonText: string;
  goalAllowed: boolean;
  goal: GoalSaved | null;
  goalStatus: GoalStatus;
  prevGoal: { target: number | null; at_most: boolean } | null;
  // Criterion 14a: the earlier period's whole result, for "Last year: goal ..., result ...".
  prevResult: number | null;
};

export type TotalsView = {
  spans: Spans;
  earlier: PeriodLite | null;
  current: ItemTotals | null;
  previous: ItemTotals | null;
  rows: Row[];
  goalHistory: GoalHistory[];
  failed: boolean;
};

// Per-event metric behind each summed total, for the definition check (criterion 17).
const SUM_SOURCES: Record<string, string[]> = {
  attendance: ["Attendance per event"],
  west_jordan: ["West Jordan residents at the event"],
  other_residents: ["Non-West Jordan residents at the event"],
  unknown: ["Attendance per event", "West Jordan residents at the event", "Non-West Jordan residents at the event"],
  free_used: ["Free or discounted tickets used"],
  sold: ["Tickets sold"],
  complimentary: ["Complimentary tickets"],
  issued: ["Tickets sold", "Complimentary tickets"],
  checked_in: ["Tickets checked in"],
};
// Total metric name for each part played (app.total_metrics in the database).
const TOTAL_NAMES: [string, string][] = [
  ["activities", "Activities"],
  ["free_activities", "Fully free activities"],
  ["rehearsals", "Rehearsals held"],
  ["attendance", "Attendance, period total"],
  ["west_jordan", "West Jordan residents at events, period total"],
  ["other_residents", "Non-West Jordan residents at events, period total"],
  ["unknown", "Residency unknown at events, period total"],
  ["free_used", "Free or discounted tickets used, period total"],
  ["sold", "Tickets sold, period total"],
  ["complimentary", "Complimentary tickets, period total"],
  ["issued", "Tickets issued, period total"],
  ["checked_in", "Tickets checked in, period total"],
];

const num = (v: unknown) => (v === null || v === undefined ? null : Number(v));

function asIso(value: Date | string) {
  return value instanceof Date ? value.toISOString() : String(value);
}

// Decision 4: who may have a goal. The database checks again.
export function goalAllowed(m: Metric, v: MetricVersion, org: Pick<OrgLite, "kind">, period: PeriodLite) {
  return (
    m.status === "confirmed" &&
    !m.retired_at &&
    m.frequency === "per_period" &&
    (m.reported_by === "caswj") === (org.kind === "society") &&
    ["count", "dollars", "hours", "percent"].includes(v.unit) &&
    (v.period_type === "any" || v.period_type === period.kind)
  );
}

async function itemTotals(org: string, from: string, to: string): Promise<ItemTotals | null> {
  try {
    const data = await callProcedure(await currentActorId(), "item_totals", { p_org: org, p_from: from, p_to: to });
    return (data as ItemTotals) ?? null;
  } catch {
    return null;
  }
}

export async function loadTotals(org: OrgLite, period: PeriodLite, periods: PeriodLite[], metrics: Metric[]): Promise<TotalsView> {
  const db = getDb();
  const today = utahDay(new Date().toISOString());
  const earlier = equivalentPeriod(period, periods);
  const spans = spansFor(period, earlier, today);
  const periodIds = [period.id, ...(earlier ? [earlier.id] : [])];

  const fullEarlier = earlier && spans.soFar ? { from: earlier.starts_on, to: earlier.ends_on } : null;
  let valuesFailed = false;
  let goalsFailed = false;
  let historyFailed = false;

  const [current, previous, previousFull, valueRows, goalRowsRaw, historyRowsRaw] = await Promise.all([
    spans.notStarted ? Promise.resolve(null) : itemTotals(org.id, spans.current.from, spans.current.to),
    spans.earlier ? itemTotals(org.id, spans.earlier.from, spans.earlier.to) : Promise.resolve(null),
    fullEarlier ? itemTotals(org.id, fullEarlier.from, fullEarlier.to) : Promise.resolve(null),
    Promise.resolve(db.orm.portal.ReportValue.where((row) => row.organizationId.eq(org.id)).all()).catch(() => {
      valuesFailed = true;
      return [];
    }),
    Promise.resolve(db.orm.portal.ReportGoal.where((row) => row.organizationId.eq(org.id)).all()).catch(() => {
      goalsFailed = true;
      return [];
    }),
    Promise.resolve(db.orm.portal.ReportGoalHistory.where((row) => row.organizationId.eq(org.id)).all()).catch(() => {
      historyFailed = true;
      return [];
    }),
  ]);

  const byName = new Map(metrics.map((m) => [m.name, m]));
  const vals = valueRows
    .filter((row) => periodIds.includes(row.periodId))
    .map((row) => ({
      period_id: row.periodId,
      metric_id: row.metricId,
      month: row.month,
      metric_version_id: row.metricVersionId,
      value: row.value as unknown,
    }));
  const goalRows = goalRowsRaw
    .filter((g) => periodIds.includes(g.periodId))
    .map((g) => ({
      id: g.id,
      period_id: g.periodId,
      metric_id: g.metricId,
      metric_version_id: g.metricVersionId,
      target: num(g.target),
      at_most: g.atMost,
      note: g.note,
      row_version: g.rowVersion,
      updated_by: g.updatedById,
      updated_at: asIso(g.updatedAt),
    }));

  const goalIdsForPeriod = new Set(goalRowsRaw.filter((g) => g.periodId === period.id).map((g) => g.id));
  const goalHistory: GoalHistory[] = historyRowsRaw
    .filter((h) => goalIdsForPeriod.has(h.goalId))
    .map((h) => ({
      goal_id: h.goalId,
      row_version: h.rowVersion,
      target: num(h.target),
      at_most: h.atMost,
      note: h.note,
      changed_by: h.changedById,
      changed_at: asIso(h.changedAt),
    }))
    .sort((left, right) => right.row_version - left.row_version);

  const verAt = (m: Metric, day: string) => versionInEffect(m, day);
  // Version key and "changed inside" for a set of metrics over a span.
  const versionSide = (names: string[], from: string, to: string) => {
    const ms = names.map((n) => byName.get(n)).filter((m): m is Metric => Boolean(m));
    const key = ms.map((m) => verAt(m, from)?.id ?? "").join("+");
    const changedWithin = ms.some((m) => verAt(m, from)?.id !== verAt(m, to)?.id);
    return { key, changedWithin };
  };
  const firstChange = (names: string[]) => {
    const dates = names
      .map((n) => byName.get(n))
      .flatMap((m) => (m ? m.versions.map((v) => v.effective_on).filter((d): d is string => Boolean(d)) : []))
      .filter((d) => (earlier ? d > earlier.starts_on : true) && d <= period.ends_on)
      .sort();
    return dates[0] ? formatDay(dates[0]) : null;
  };

  const rows: Row[] = [];
  const add = (
    m: Metric | undefined,
    make: (
      v: MetricVersion,
    ) => Omit<
      Row,
      | "metric"
      | "version"
      | "unit"
      | "fromItems"
      | "comparison"
      | "comparisonText"
      | "goalAllowed"
      | "goal"
      | "goalStatus"
      | "prevGoal"
      | "prevResult"
    > & { prevResult?: number | null },
    defNames: string[],
    fromItems = false,
  ) => {
    if (!m || m.retired_at) return;
    const v = verAt(m, period.starts_on);
    if (!v) return;
    const part = make(v);
    const unit = v.unit as Unit;
    const comparison = compare(unit, part.cur, part.prev);
    const goal = goalRows.find((g) => g.period_id === period.id && g.metric_id === m.id) ?? null;
    const prevGoal = earlier ? (goalRows.find((g) => g.period_id === earlier.id && g.metric_id === m.id) ?? null) : null;
    rows.push({
      ...part,
      metric: m,
      version: v,
      unit,
      fromItems,
      comparison,
      comparisonText: comparisonText(unit, comparison, firstChange(defNames)),
      goalAllowed: goalAllowed(m, v, org, period),
      goal,
      goalStatus: goalStatus(part.cur.value, goal?.target ?? null, goal?.at_most ?? false),
      prevGoal: prevGoal ? { target: prevGoal.target, at_most: prevGoal.at_most } : null,
      prevResult: part.prevResult !== undefined ? part.prevResult : (part.prev?.value ?? null),
    });
  };

  // 1. Totals from events and rehearsals (criteria 3 to 6).
  if (current && org.kind === "ao") {
    for (const [role, name] of TOTAL_NAMES) {
      const sources = [name, ...(SUM_SOURCES[role] ?? [])];
      const sideOf = (t: ItemTotals | null, span: { from: string; to: string } | null): Side | null => {
        if (!t || !span) return null;
        const vs = versionSide(sources, span.from, span.to);
        if (role === "activities" || role === "rehearsals") {
          return { value: t[role], incomplete: false, versionKey: vs.key, changedWithin: vs.changedWithin };
        }
        if (role === "free_activities") {
          return { value: t.free_activities, incomplete: t.free_unknown > 0, versionKey: vs.key, changedWithin: vs.changedWithin };
        }
        const s = t.sums[role];
        return { value: num(s?.value), incomplete: (s?.missing ?? 0) > 0, versionKey: vs.key, changedWithin: vs.changedWithin };
      };
      add(
        byName.get(name),
        () => {
          const notes: string[] = [];
          if (role === "free_activities" && current.free_unknown > 0) {
            notes.push(`${current.free_unknown} not marked free or paid`);
          } else if (SUM_SOURCES[role]) {
            const s = current.sums[role];
            if (s && s.missing > 0 && s.entered > 0) {
              notes.push(`from ${s.entered} of ${s.entered + s.missing} events; ${s.missing} not entered`, "Incomplete");
            }
            if (s && s.estimates > 0) notes.push("Includes estimates");
          }
          const prev = sideOf(previous, spans.earlier);
          const full = fullEarlier ? sideOf(previousFull, fullEarlier) : prev;
          return { notes, cur: sideOf(current, spans.current)!, prev, prevResult: full?.value ?? null };
        },
        sources,
        true,
      );
    }
  }

  // 2. Typed per-period numbers (Task 2.3 and any added later), compared by the version they were saved under.
  const typedSide = (pid: string | undefined, m: Metric, p: PeriodLite | null): Side | null => {
    if (!pid || !p) return null;
    const v = vals.find((x) => x.period_id === pid && x.metric_id === m.id && x.month === 0);
    const inEffect = verAt(m, p.starts_on);
    return { value: num(v?.value), incomplete: false, versionKey: v?.metric_version_id ?? inEffect?.id ?? "", changedWithin: false };
  };
  const typed = metricsFor(metrics, org, period).filter((x) => x.metric.frequency === "per_period");
  for (const { metric } of typed) {
    add(metric, () => ({ notes: [], cur: typedSide(period.id, metric, period)!, prev: typedSide(earlier?.id, metric, earlier) }), [
      metric.name,
    ]);
  }

  // 3. Calculated from typed numbers (criterion 7).
  const wj = byName.get("Participants who live in West Jordan");
  const others = byName.get("Participants from other communities");
  const participants = (pid: string | undefined, p: PeriodLite | null) => {
    if (!pid || !p || !wj || !others) return null;
    const a = typedSide(pid, wj, p)!;
    const b = typedSide(pid, others, p)!;
    return { a, b, total: a.value === null || b.value === null ? null : a.value + b.value };
  };
  const calcSide = (m: Metric, p: PeriodLite | null, value: number | null | undefined, incomplete = false): Side | null =>
    p && value !== undefined ? { value, incomplete, versionKey: verAt(m, p.starts_on)?.id ?? "", changedWithin: false } : null;
  const total = byName.get("Total participants");
  const pctWj = byName.get("Percent of participants from West Jordan");
  if (org.kind === "ao" && total && verAt(total, period.starts_on)?.period_type === period.kind) {
    const c = participants(period.id, period);
    const e = participants(earlier?.id, earlier);
    add(total, () => ({ notes: [], cur: calcSide(total, period, c?.total ?? null)!, prev: e ? calcSide(total, earlier, e.total) : null }), [
      "Total participants",
    ]);
    if (pctWj) {
      const pct = (x: ReturnType<typeof participants>) =>
        x && x.total && x.a.value !== null ? Math.round((x.a.value / x.total) * 1000) / 10 : null;
      add(pctWj, () => ({ notes: [], cur: calcSide(pctWj, period, pct(c))!, prev: e ? calcSide(pctWj, earlier, pct(e)) : null }), [
        pctWj.name,
      ]);
    }
  }

  // 4. Funding request growth (fiscal years): its catalog formula, "New" for a zero or missing baseline.
  const request = byName.get("CASWJ funding request");
  const growth = byName.get("Funding request growth");
  if (org.kind === "ao" && request && growth && period.kind === "fiscal_year") {
    const c = typedSide(period.id, request, period);
    const e = typedSide(earlier?.id, request, earlier);
    const g = compare("dollars", c!, e);
    const value = g.kind === "change" ? g.pct : g.kind === "no-change" ? 0 : null;
    // The catalog formula: N/A (new) when last year's request was zero or missing.
    const note =
      g.kind === "change" || g.kind === "no-change"
        ? ""
        : g.kind === "new" || g.kind === "no-earlier"
          ? "New"
          : comparisonText("dollars", g);
    add(
      growth,
      () => ({ notes: note ? [note] : [], cur: { value, incomplete: false, versionKey: "", changedWithin: false }, prev: null }),
      [growth.name],
    );
  }

  // 5. Yearly website site visits: the twelve months added up (criterion 6a).
  const visits = byName.get("Website site visits");
  const visitsYear = byName.get("Website site visits, yearly");
  if (org.kind === "society" && visits && visitsYear && period.kind === "calendar_year") {
    const year = (pid: string | undefined, p: PeriodLite | null): Side | null => {
      if (!pid || !p) return null;
      const months = vals.filter((x) => x.period_id === pid && x.metric_id === visits.id && x.month > 0 && x.value !== null);
      const value = months.length ? months.reduce((s, x) => s + Number(x.value), 0) : null;
      return { value, incomplete: months.length < 12, versionKey: verAt(visits, p.starts_on)?.id ?? "", changedWithin: false };
    };
    const c = year(period.id, period);
    const entered = vals.filter((x) => x.period_id === period.id && x.metric_id === visits.id && x.month > 0 && x.value !== null).length;
    add(
      visitsYear,
      () => ({
        notes: entered > 0 && entered < 12 ? [`${entered} of 12 months entered`, "Incomplete"] : [],
        cur: c!,
        prev: year(earlier?.id, earlier),
      }),
      ["Website site visits"],
    );
  }

  // 6. Finance totals for fiscal years (Task 2.6 criterion 25): Actual from the AO sheet, for finance readers
  //    only (budgetSummary is null for anyone else, so the rows are left out with no blanks).
  if (period.kind === "fiscal_year") {
    const [fin, finPrev] = await Promise.all([
      budgetSummary(org.id, period.id),
      earlier ? budgetSummary(org.id, earlier.id) : Promise.resolve(null),
    ]);
    if (fin) {
      const side = (
        s: BudgetSummary | null,
        m: Metric,
        p: PeriodLite | null,
        pick: (x: Extract<BudgetSummary, { imported: true }>) => { value: number | null; incomplete: boolean },
      ): Side | null => {
        if (!p || !s) return null;
        const v = s.imported ? pick(s) : { value: null, incomplete: false };
        return { value: v.value, incomplete: v.incomplete, versionKey: verAt(m, p.starts_on)?.id ?? "", changedWithin: false };
      };
      const cats: [string, Category[]][] = [
        ["Total earned income", ["earned"]],
        ["Total public support", ["public"]],
        ["Total private support", ["private"]],
        ["Total operating revenue", ["earned", "public", "private"]],
        ["Total operating expenses", ["expense"]],
        ["In-kind donations", ["inkind"]],
      ];
      for (const [name, cs] of cats) {
        const m = byName.get(name);
        if (!m) continue;
        const pick = (x: Extract<BudgetSummary, { imported: true }>) => {
          const vals = cs.map((c) => (x.actual[c] === null ? null : Number(x.actual[c])));
          return {
            value: vals.every((v) => v === null) ? null : Math.round(vals.reduce<number>((s, v) => s + (v ?? 0), 0) * 100) / 100,
            // In-kind has only a proposed column in the template (decision 18), so a missing in-kind actual is not a gap.
            incomplete: cs.some((c) => c !== "inkind" && x.actual_missing[c] > 0),
          };
        };
        // Dillon 2026-11-10: the budget columns are Proposed and Projected.
        const colOf = (x: Extract<BudgetSummary, { imported: true }>, col: "proposed" | "projected") => {
          const vals = cs.map((c) => (x[col][c] === null ? null : Number(x[col][c])));
          return vals.every((v) => v === null) ? null : Math.round(vals.reduce<number>((s, v) => s + (v ?? 0), 0) * 100) / 100;
        };
        const note = fin.imported
          ? `Actual from AO sheet, imported ${formatDay(utahDay(fin.imported_at))}. Proposed: ${numberText("dollars", colOf(fin, "proposed"))}. Projected: ${numberText("dollars", colOf(fin, "projected"))}`
          : "Not imported";
        add(
          m,
          () => ({
            notes: [note, ...(fin.imported && pick(fin).incomplete ? ["Incomplete"] : [])],
            cur: side(fin, m, period, pick)!,
            prev: side(finPrev, m, earlier, pick),
          }),
          [name],
        );
      }
    }
  }

  // 7. Volunteer hours (Task 2.7 criterion 15), for calendar years, counted to the same dates as events.
  if (period.kind === "calendar_year" && !spans.notStarted) {
    const [vc, vp] = await Promise.all([
      volunteerTotals(org.id, spans.current.from, spans.current.to),
      spans.earlier ? volunteerTotals(org.id, spans.earlier.from, spans.earlier.to) : Promise.resolve(null),
    ]);
    if (vc) {
      const vside = (
        t: VolunteerTotals | null,
        m: Metric,
        p: PeriodLite | null,
        pick: (x: VolunteerTotals) => number | null,
      ): Side | null =>
        p && t
          ? { value: t.imported ? pick(t) : null, incomplete: false, versionKey: verAt(m, p.starts_on)?.id ?? "", changedWithin: false }
          : null;
      const items: [string, (x: VolunteerTotals) => number | null][] = [
        ["Volunteer hours", (x) => x.hours ?? 0],
        ["Unique volunteers", (x) => x.unique_volunteers],
        ["Volunteer entries", (x) => x.entries],
      ];
      for (const [name, pick] of items) {
        const m = byName.get(name);
        if (!m) continue;
        add(m, () => ({ notes: ["Logged in Time Track."], cur: vside(vc, m, period, pick)!, prev: vside(vp, m, earlier, pick) }), [name]);
      }
    }
  }

  return {
    spans,
    earlier,
    current,
    previous,
    rows,
    goalHistory,
    failed: Boolean(valuesFailed || goalsFailed || historyFailed || (!spans.notStarted && !current)),
  };
}
