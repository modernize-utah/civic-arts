// Email reminders Part 2 (criteria 26 to 28): how My reminders describes each reminder. Sample values only.
import { test } from "node:test";
import assert from "node:assert/strict";
import { whenText, STATUS_TEXT, KIND_LABELS, NOTE_HINT } from "../../lib/reminders/personal.ts";

test("28. how often, in words, with Utah calendar dates", () => {
  assert.equal(whenText("once", "2027-01-13"), "Once, on Wednesday, January 13, 2027");
  assert.equal(whenText("daily", "2026-12-31"), "Every day from Thursday, December 31, 2026");
  assert.equal(whenText("weekly", "2027-01-01"), "Every Friday from Friday, January 1, 2027");
});

test("26. statuses and kinds have plain names; the note hint is exact", () => {
  assert.deepEqual(Object.keys(STATUS_TEXT).sort(), ["active", "done", "missed", "paused", "sent"]);
  assert.match(STATUS_TEXT.paused.detail, /cannot see this item right now/);
  assert.equal(KIND_LABELS.action, "Your board action items");
  assert.equal(NOTE_HINT, "Do not put youth names in notes.");
});
