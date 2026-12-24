// Task 2.5: comparison and goal rules (docs/tasks/task-2-5-criteria.md). Values are made-up samples.
import { test } from "node:test";
import assert from "node:assert/strict";
import {
  compare,
  comparisonText,
  equivalentPeriod,
  goalStatus,
  lastGoalText,
  periodMonths,
  progressText,
  runningTotal,
  shiftYears,
  spansFor,
  type Side,
} from "../../lib/reporting/compare-format.ts";
import type { PeriodLite } from "@mc/portal-core/reporting/reporting-format";

const p = (id: string, kind: string, starts_on: string, ends_on: string, organization_id: string | null = null): PeriodLite => ({
  id, kind, organization_id, name: id, slug: id.toLowerCase(), starts_on, ends_on,
});
const y25 = p("2025", "calendar_year", "2025-01-01", "2025-12-31");
const y26 = p("2026", "calendar_year", "2026-01-01", "2026-12-31");
const fy25 = p("FY25", "fiscal_year", "2025-07-01", "2026-06-30");
const fy26 = p("FY26", "fiscal_year", "2026-07-01", "2027-06-30");
const s1 = p("S1", "season", "2025-08-15", "2026-05-31", "wjs");
const s2 = p("S2", "season", "2026-08-15", "2027-05-31", "wjs");
const other = p("O", "season", "2026-01-10", "2026-06-30", "wjyt");
const grant = p("G", "grant", "2026-03-01", "2026-09-30", "wjs");
const all = [y25, y26, fy25, fy26, s1, s2, other, grant];

const side = (value: number | null, over: Partial<Side> = {}): Side => ({ value, incomplete: false, versionKey: "v1", changedWithin: false, ...over });

test("15, decision 8. the equivalent earlier period is the previous one of the same kind", () => {
  assert.equal(equivalentPeriod(y26, all)?.id, "2025");
  assert.equal(equivalentPeriod(fy26, all)?.id, "FY25");
  assert.equal(equivalentPeriod(s2, all)?.id, "S1", "same organization's previous season");
  assert.equal(equivalentPeriod(other, all), null, "another organization's season is never used");
  assert.equal(equivalentPeriod(grant, all), null, "grant and custom periods: no comparison");
  assert.equal(equivalentPeriod(y25, all), null, "no earlier year on the list");
});

test("16. so far: the same dates in the earlier period, February 29 included", () => {
  assert.deepEqual(spansFor(y26, y25, "2026-11-06"), {
    current: { from: "2026-01-01", to: "2026-11-06" }, earlier: { from: "2025-01-01", to: "2025-11-06" }, soFar: true, notStarted: false,
  });
  assert.equal(spansFor(p("2028", "calendar_year", "2028-01-01", "2028-12-31"), p("2027", "calendar_year", "2027-01-01", "2027-12-31"), "2028-02-29").earlier?.to, "2027-02-28");
  assert.equal(spansFor(s2, s1, "2026-09-15").earlier?.to, "2025-09-15");
  const ended = spansFor(y25, null, "2026-11-06");
  assert.equal(ended.soFar, false);
  assert.equal(ended.current.to, "2025-12-31");
  assert.equal(spansFor(p("2027", "calendar_year", "2027-01-01", "2027-12-31"), y26, "2026-11-06").notStarted, true);
  assert.equal(shiftYears("2024-02-29", 1), "2025-02-28");
  assert.equal(shiftYears("2024-02-29", 4), "2028-02-29");
});

test("17 to 19. baselines: never a divide by zero; same definition only; percents in points", () => {
  const t = (c: ReturnType<typeof compare>, unit: "count" | "percent" | "dollars" = "count") => comparisonText(unit, c, "Jan 1, 2026");
  assert.equal(t(compare("count", side(5), null)), "No equivalent period");
  assert.equal(t(compare("count", side(null), side(5))), "Not entered");
  assert.equal(t(compare("count", side(5), side(null))), "No earlier number");
  assert.equal(t(compare("count", side(5), side(0))), "New");
  assert.equal(t(compare("count", side(0), side(0))), "No change");
  assert.equal(t(compare("count", side(0), side(10))), "-10, down 100.0%");
  assert.equal(t(compare("count", side(45), side(40))), "+5, up 12.5%");
  assert.equal(t(compare("dollars", side(900), side(1000)), "dollars"), "-$100.00, down 10.0%");
  assert.equal(t(compare("percent", side(65.5), side(62)), "percent"), "up 3.5 points");
  assert.equal(t(compare("percent", side(40), side(0)), "percent"), "up 40.0 points", "a percent baseline of 0 is a point change, not a divide");
  assert.equal(t(compare("count", side(5, { versionKey: "v2" }), side(4))), "Not compared: the definition changed on Jan 1, 2026");
  assert.equal(t(compare("count", side(5, { changedWithin: true }), side(4))), "Not compared: the definition changed during a period");
  assert.equal(t(compare("count", side(5, { incomplete: true }), side(4))), "Not compared: data incomplete");
  assert.equal(t(compare("count", side(5), side(4, { incomplete: true }))), "Not compared: data incomplete");
});

test("13, 14a. goal status is factual, with share reached; last year's goal and result", () => {
  assert.equal(goalStatus(82, 100, false), "not-reached");
  assert.equal(goalStatus(100, 100, false), "reached");
  assert.equal(goalStatus(4000, 5000, true), "within");
  assert.equal(goalStatus(5001, 5000, true), "over");
  assert.equal(goalStatus(null, 5, false), "not-entered");
  assert.equal(goalStatus(5, null, false), "none");
  assert.equal(progressText("count", 82, 100), "82 of 100, 82.0%");
  assert.equal(progressText("count", 3, 0), "3 of 0", "no share for a goal of 0");
  assert.equal(progressText("count", 3, null), "No goal set");
  assert.equal(lastGoalText("count", 100, false, 92), "Last year: goal at least 100, result 92, not reached yet");
  assert.equal(lastGoalText("count", null, false, 92), "No goal last year");
});

test("22. running total by month of the period; later months not drawn", () => {
  assert.deepEqual(periodMonths(fy26), ["2026-07", "2026-08", "2026-09", "2026-10", "2026-11", "2026-12", "2027-01", "2027-02", "2027-03", "2027-04", "2027-05", "2027-06"]);
  assert.deepEqual(runningTotal(["2026-01", "2026-02", "2026-03", "2026-04"], { "2026-01": 10, "2026-03": 5 }, "2026-03-15"), [10, 10, 15, null]);
});
