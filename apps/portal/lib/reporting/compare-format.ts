// Task 2.5: comparisons and goal status, shared by the server and the browser. No database access, so tests
// can import it. Rules from docs/tasks/task-2-5-criteria.md criteria 13 to 21 and decisions 7 to 10 and 15.

import type { PeriodLite } from "@mc/portal-core/reporting/reporting-format";

export type Unit = "count" | "percent" | "dollars" | "hours" | "status";

// Decision 8: the previous period of the same kind. Calendar and fiscal years: the one starting a year
// earlier. Seasons: the same organization's previous season by start date. Grant and custom: none.
export function equivalentPeriod(period: PeriodLite, periods: PeriodLite[]): PeriodLite | null {
  if (period.kind === "calendar_year" || period.kind === "fiscal_year") {
    const start = shiftYears(period.starts_on, -1);
    return periods.find((p) => p.kind === period.kind && p.starts_on === start) ?? null;
  }
  if (period.kind === "season") {
    return (
      periods
        .filter((p) => p.kind === "season" && p.organization_id === period.organization_id && p.starts_on < period.starts_on)
        .sort((a, b) => b.starts_on.localeCompare(a.starts_on))[0] ?? null
    );
  }
  return null;
}

// A date moved by whole years; February 29 becomes February 28 in a year without it.
export function shiftYears(day: string, years: number): string {
  const [y, m, d] = day.split("-").map(Number);
  const ny = y + years;
  const leap = (ny % 4 === 0 && ny % 100 !== 0) || ny % 400 === 0;
  const dd = m === 2 && d === 29 && !leap ? 28 : d;
  return `${ny}-${String(m).padStart(2, "0")}-${String(dd).padStart(2, "0")}`;
}

const toTime = (day: string) => Date.parse(`${day}T00:00:00Z`);
const fromTime = (t: number) => new Date(t).toISOString().slice(0, 10);
const minDay = (a: string, b: string) => (a < b ? a : b);

export type Spans = {
  // Items are counted from `from` to `to` in each period.
  current: { from: string; to: string };
  earlier: { from: string; to: string } | null;
  // Criterion 16: the period has not ended, so both sides stop at the same point.
  soFar: boolean;
  notStarted: boolean;
};

// Criterion 16. `today` is the Utah date.
export function spansFor(period: PeriodLite, earlier: PeriodLite | null, today: string): Spans {
  const notStarted = today < period.starts_on;
  const soFar = !notStarted && today < period.ends_on;
  const to = soFar ? today : period.ends_on;
  let earlierSpan: Spans["earlier"] = null;
  if (earlier && !notStarted) {
    let eTo = earlier.ends_on;
    if (soFar) {
      const sameDay = period.starts_on.slice(5) === earlier.starts_on.slice(5);
      eTo = sameDay
        ? shiftYears(today, Number(earlier.starts_on.slice(0, 4)) - Number(period.starts_on.slice(0, 4)))
        : fromTime(toTime(earlier.starts_on) + (toTime(today) - toTime(period.starts_on)));
      eTo = minDay(eTo, earlier.ends_on);
    }
    earlierSpan = { from: earlier.starts_on, to: eTo };
  }
  return { current: { from: period.starts_on, to }, earlier: earlierSpan, soFar, notStarted };
}

// One side of a comparison.
export type Side = {
  value: number | null;
  // Criterion 6: some events have the number missing (or, for site visits, some months).
  incomplete: boolean;
  // The metric versions this number was made under; equal keys mean the same definition.
  versionKey: string;
  // Criterion 17: the definition changed inside the period.
  changedWithin: boolean;
};

export type Comparison =
  | { kind: "no-period" }
  | { kind: "not-entered" }
  | { kind: "no-earlier" }
  | { kind: "definition" }
  | { kind: "changed-within" }
  | { kind: "incomplete" }
  | { kind: "new" }
  | { kind: "no-change" }
  | { kind: "change"; diff: number; pct: number | null; points: boolean };

// Criteria 17 to 19, in this order. Never divides by zero.
export function compare(unit: Unit, cur: Side, prev: Side | null): Comparison {
  if (!prev) return { kind: "no-period" };
  if (cur.value === null) return { kind: "not-entered" };
  if (prev.value === null) return { kind: "no-earlier" };
  if (cur.changedWithin || prev.changedWithin) return { kind: "changed-within" };
  if (cur.versionKey !== prev.versionKey) return { kind: "definition" };
  if (cur.incomplete || prev.incomplete) return { kind: "incomplete" };
  if (unit === "percent") {
    const diff = round1(cur.value - prev.value);
    return diff === 0 ? { kind: "no-change" } : { kind: "change", diff, pct: null, points: true };
  }
  if (prev.value === 0) return cur.value === 0 ? { kind: "no-change" } : { kind: "new" };
  const diff = round2(cur.value - prev.value);
  if (diff === 0) return { kind: "no-change" };
  return { kind: "change", diff, pct: round1(((cur.value - prev.value) / prev.value) * 100), points: false };
}

export const round1 = (n: number) => Math.round(n * 10) / 10;
const round2 = (n: number) => Math.round(n * 100) / 100;

// Decision 15: one decimal place for percents.
export const pctText = (n: number) => `${n.toFixed(1)}%`;

export function numberText(unit: Unit, v: number | null): string {
  if (v === null) return "Not entered";
  if (unit === "dollars") return v.toLocaleString("en-US", { style: "currency", currency: "USD" });
  if (unit === "percent") return pctText(v);
  return v.toLocaleString("en-US", { maximumFractionDigits: 2 });
}

function diffText(unit: Unit, diff: number): string {
  const sign = diff > 0 ? "+" : "-";
  const abs = Math.abs(diff);
  if (unit === "dollars") return `${sign}${abs.toLocaleString("en-US", { style: "currency", currency: "USD" })}`;
  return `${sign}${abs.toLocaleString("en-US", { maximumFractionDigits: 2 })}`;
}

export function comparisonText(unit: Unit, c: Comparison, definitionDate?: string | null): string {
  switch (c.kind) {
    case "no-period":
      return "No equivalent period";
    case "not-entered":
      return "Not entered";
    case "no-earlier":
      return "No earlier number";
    case "changed-within":
      return "Not compared: the definition changed during a period";
    case "definition":
      return definitionDate ? `Not compared: the definition changed on ${definitionDate}` : "Not compared: the definition changed";
    case "incomplete":
      return "Not compared: data incomplete";
    case "new":
      return "New";
    case "no-change":
      return "No change";
    case "change":
      if (c.points) return `${c.diff > 0 ? "up" : "down"} ${Math.abs(c.diff).toFixed(1)} points`;
      return `${diffText(unit, c.diff)}, ${c.diff > 0 ? "up" : "down"} ${pctText(Math.abs(c.pct ?? 0))}`;
  }
}

// Decision 7: factual goal status only, with words (the screen adds an icon).
export type GoalStatus = "none" | "not-entered" | "reached" | "not-reached" | "within" | "over";

export function goalStatus(value: number | null, target: number | null, atMost: boolean): GoalStatus {
  if (target === null) return "none";
  if (value === null) return "not-entered";
  if (atMost) return value <= target ? "within" : "over";
  return value >= target ? "reached" : "not-reached";
}

export const GOAL_WORDS: Record<GoalStatus, string> = {
  none: "No goal set",
  "not-entered": "Not entered",
  reached: "Goal reached",
  "not-reached": "Not reached yet",
  within: "Within goal",
  over: "Over goal",
};

// Criterion 13: "82 of 100, 82.0%". The share is left out when the goal is 0.
export function progressText(unit: Unit, value: number | null, target: number | null): string {
  if (target === null) return GOAL_WORDS.none;
  if (value === null) return `${GOAL_WORDS["not-entered"]} (goal ${numberText(unit, target)})`;
  const share = target === 0 ? "" : `, ${pctText(round1((value / target) * 100))}`;
  return `${numberText(unit, value)} of ${numberText(unit, target)}${share}`;
}

export const goalLabel = (unit: Unit, target: number, atMost: boolean) => `${atMost ? "At most" : "At least"} ${numberText(unit, target)}`;

// Criterion 14a: "Last year: goal at least 100, result 92, not reached".
export function lastGoalText(unit: Unit, target: number | null, atMost: boolean, result: number | null, label = "Last year"): string {
  if (target === null) return `No goal ${label === "Last year" ? "last year" : `for ${label.toLowerCase()}`}`;
  const s = goalStatus(result, target, atMost);
  return `${label}: goal ${goalLabel(unit, target, atMost).toLowerCase()}, result ${numberText(unit, result).toLowerCase()}, ${GOAL_WORDS[s].toLowerCase()}`;
}

// Months of a period, for the running-total chart: ["2026-01", ...] from the start month to the end month.
export function periodMonths(p: Pick<PeriodLite, "starts_on" | "ends_on">): string[] {
  const out: string[] = [];
  let [y, m] = p.starts_on.split("-").map(Number);
  const end = p.ends_on.slice(0, 7);
  for (let i = 0; i < 24; i++) {
    const key = `${y}-${String(m).padStart(2, "0")}`;
    out.push(key);
    if (key >= end) break;
    m += 1;
    if (m > 12) {
      m = 1;
      y += 1;
    }
  }
  return out;
}

// Running total by month; months after `to` are null (not drawn), months with no events add 0.
export function runningTotal(months: string[], byMonth: Record<string, number>, to: string): (number | null)[] {
  let sum = 0;
  return months.map((mo) => {
    if (mo > to.slice(0, 7)) return null;
    sum += byMonth[mo] ?? 0;
    return sum;
  });
}
