// Task 5 criterion 9: a refusal says what went wrong. Dates read the same everywhere.
import { test } from "node:test";
import assert from "node:assert/strict";
import { errorCode, MESSAGES } from "@mc/portal-core/admin/messages";
import { formatDay } from "@mc/portal-core/admin/history";

test("an end date before the start date gets its own message", () => {
  const e = { code: "23514", message: 'new row for relation "memberships" violates check constraint "memberships_check"' };
  assert.equal(errorCode(e), "end-before-start");
  assert.match(MESSAGES["end-before-start"].text, /end date cannot be before the start date/);
});

test("other invalid values still get the general message, which no longer mentions highlighting", () => {
  const e = { code: "23514", message: 'violates check constraint "memberships_check1"' };
  assert.equal(errorCode(e), "invalid");
  assert.doesNotMatch(MESSAGES.invalid.text, /highlight/i);
});

test("calendar dates read as month, day, year with no time zone shift", () => {
  assert.equal(formatDay("2026-11-01"), "Nov 1, 2026");
  assert.equal(formatDay("2026-12-31"), "Dec 31, 2026");
  assert.equal(formatDay(null), "");
});
