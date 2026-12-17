// Task 2.1: year periods fill in their own dates and names; period refusals say what went wrong.
import { test } from "node:test";
import assert from "node:assert/strict";
import { yearPeriod } from "@mc/portal-core/admin/periods-format";
import { errorCode, MESSAGES } from "@mc/portal-core/admin/messages";

test("calendar and fiscal years fill in their dates and names", () => {
  assert.deepEqual(yearPeriod("calendar_year", 2026), { name: "2026", starts_on: "2026-01-01", ends_on: "2026-12-31" });
  assert.deepEqual(yearPeriod("fiscal_year", 2026), { name: "FY 2026-2027", starts_on: "2026-07-01", ends_on: "2027-06-30" });
});

test("each period refusal maps to a plain message", () => {
  const cases: [Record<string, string>, string][] = [
    [{ code: "P0001", message: "season_overlap" }, "season-overlap"],
    [{ code: "P0001", message: "inactive_org" }, "inactive-org"],
    [{ code: "23514", message: 'violates check constraint "reporting_periods_calendar_dates"' }, "period-dates"],
    [{ code: "23514", message: 'violates check constraint "reporting_periods_fiscal_dates"' }, "period-dates"],
    [{ code: "23514", message: 'violates check constraint "reporting_periods_owner"' }, "period-owner"],
    [{ code: "23514", message: 'violates check constraint "reporting_periods_order"' }, "end-before-start"],
  ];
  for (const [e, want] of cases) {
    assert.equal(errorCode(e), want, e.message);
    assert.ok(MESSAGES[want], want);
  }
  for (const k of ["period-added", "period-saved", "period-archived", "period-restored", "period-year-exists"]) assert.ok(MESSAGES[k], k);
});
