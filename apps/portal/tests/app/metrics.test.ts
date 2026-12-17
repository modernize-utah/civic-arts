// Task 2.2: the catalog's current version and its refusals read in plain words.
import { test } from "node:test";
import assert from "node:assert/strict";
import { currentVersion, isKey, UNITS } from "@mc/portal-core/admin/metrics-format";
import { errorCode, MESSAGES } from "@mc/portal-core/admin/messages";

test("the current version is the one the metric points at", () => {
  const versions = [
    { version: 2, definition: "new" },
    { version: 1, definition: "old" },
  ] as never;
  assert.equal(currentVersion({ current_version: 1, versions })?.definition, "old");
  assert.equal(currentVersion({ current_version: 2, versions })?.definition, "new");
});

test("only listed units are accepted by the form helper", () => {
  assert.equal(isKey(UNITS, "count"), true);
  assert.equal(isKey(UNITS, "euros"), false);
  assert.equal(isKey(UNITS, "toString"), false);
});

test("each catalog refusal maps to a plain message", () => {
  const cases: [Record<string, string>, string][] = [
    [{ code: "P0001", message: "reason_required" }, "metric-reason-required"],
    [{ code: "P0001", message: "effective_required" }, "metric-effective-required"],
    [{ code: "23514", message: 'violates check constraint "metric_versions_formula"' }, "metric-formula-required"],
  ];
  for (const [e, want] of cases) {
    assert.equal(errorCode(e), want);
    assert.ok(MESSAGES[want]);
  }
  for (const k of ["metric-added", "metric-saved", "metric-version-added", "metric-retired", "metric-restored", "metric-name-exists"]) {
    assert.ok(MESSAGES[k], k);
  }
});
