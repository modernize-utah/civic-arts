// Task 2.4: event and rehearsal rules on the screen (the database checks them again). Values are made-up samples.
import { test } from "node:test";
import assert from "node:assert/strict";
import {
  calcText,
  calculate,
  EVENT_CALCS,
  EVENT_METRICS,
  ITEM_PROBLEMS,
  itemMetrics,
  itemProblem,
  itemStoreKey,
  REHEARSAL_CALCS,
  REHEARSAL_METRICS,
  typeLabel,
  versionOn,
} from "@mc/portal-core/reporting/items-format";
import { DRAFT_PREFIX } from "@mc/portal-core/reporting/reporting-format";
import type { Metric, MetricVersion } from "@mc/portal-core/admin/metrics-format";
import { MESSAGES } from "@mc/portal-core/admin/messages";
import { navLinks } from "../../lib/nav.ts";

const ver = (over: Partial<MetricVersion> = {}): MetricVersion => ({
  id: "v1",
  version: 1,
  definition: "Sample.",
  unit: "count",
  calculated: false,
  formula: null,
  period_type: "calendar_year",
  effective_on: null,
  reason: null,
  created_at: "2026-11-06T00:00:00Z",
  ...over,
});
const metric = (name: string, frequency: Metric["frequency"], versions = [ver()]): Metric => ({
  id: name,
  name,
  area: "attendance",
  reported_by: "each_ao",
  source: null,
  frequency,
  status: "confirmed",
  entry: "events",
  current_version: versions.length,
  retired_at: null,
  updated_at: "2026-11-06T00:00:00Z",
  versions,
});

test("4. calculated counts are N/A when an input is missing or the divisor is zero, never a guess", () => {
  assert.equal(calculate("minus", [100, 60, 30]), 10);
  assert.equal(calculate("minus", [100, null, 30]), null);
  assert.equal(calculate("sum", [80, 10]), 90);
  assert.equal(calculate("sum", [80, null]), null);
  assert.equal(calculate("ratio", [150, 300]), 50);
  assert.equal(calculate("ratio", [350, 300]), 116.7, "above 100% is shown");
  assert.equal(calculate("ratio", [5, 0]), null, "none called or no capacity");
  assert.equal(calculate("ratio", [null, 300]), null);
  assert.equal(calcText("ratio", 50), "50%");
  assert.equal(calcText("sum", 1200), "1,200");
  assert.equal(calcText("minus", null), "N/A");
});

test("calculations follow the catalog formulas and use only screen metrics", () => {
  assert.deepEqual(EVENT_CALCS.map((c) => c.name), ["Residency unknown at the event", "Capacity utilization", "Tickets issued"]);
  assert.deepEqual(REHEARSAL_CALCS.map((c) => c.name), ["Rehearsal participation rate"]);
  for (const c of EVENT_CALCS) for (const n of c.of) assert.ok((EVENT_METRICS as readonly string[]).includes(n), n);
  for (const c of REHEARSAL_CALCS) for (const n of c.of) assert.ok((REHEARSAL_METRICS as readonly string[]).includes(n), n);
});

test("8. the version in effect on the item's date; calculated metrics are not typed", () => {
  const called = metric("Participants called to a rehearsal", "per_rehearsal", [
    ver({ id: "a", version: 1, definition: "Expected or enrolled." }),
    ver({ id: "b", version: 2, definition: "Called.", effective_on: "2026-01-01" }),
  ]);
  assert.equal(versionOn(called, "2025-12-31")?.id, "a");
  assert.equal(versionOn(called, "2026-01-01")?.id, "b");
  const all = [
    called,
    metric("Participants present at a rehearsal", "per_rehearsal"),
    metric("Rehearsal participation rate", "per_rehearsal", [ver({ calculated: true, formula: "x", unit: "percent" })]),
    metric("Attendance per event", "per_event"),
  ];
  assert.deepEqual(itemMetrics(all, "rehearsal", "2026-02-01").map((x) => x.metric.name), [
    "Participants present at a rehearsal",
    "Participants called to a rehearsal",
  ]);
  assert.deepEqual(itemMetrics(all, "event", "2026-02-01").map((x) => x.metric.name), ["Attendance per event"]);
});

test("labels, problems, and messages", () => {
  assert.equal(typeLabel({ kind: "event", activity_type: "audition", rehearsal_kind: null }), "Audition (not a public activity)");
  assert.equal(typeLabel({ kind: "rehearsal", activity_type: null, rehearsal_kind: "member_class" }), "Rehearsal: Class or workshop for members");
  assert.equal(itemProblem("ERROR: residency_over_attendance"), "residency_over_attendance");
  assert.equal(itemProblem("something else"), undefined);
  for (const k of Object.keys(ITEM_PROBLEMS)) assert.equal(MESSAGES[`program-${k}`]?.tone, "problem", k);
  for (const k of ["program-added", "program-cancelled", "program-restored", "program-removed", "production-added", "venue-added"]) {
    assert.equal(MESSAGES[k]?.tone, "info", k);
  }
  // Onboarding codes are unchanged.
  assert.equal(MESSAGES["item-added"].text, "Item added to this person's checklist.");
  for (const text of Object.values(ITEM_PROBLEMS)) assert.ok(!text.includes("—"), "no long dashes");
});

test("3. unsaved typing for an item is stored under the shared prefix, so sign-out clears it", () => {
  assert.ok(itemStoreKey(DRAFT_PREFIX, "abc").startsWith(DRAFT_PREFIX));
});

test("12. venues are managed in Admin, so the portal menu links there instead", () => {
  assert.equal(navLinks().some((item) => item.href.endsWith("/venues")), false);
  const admin = navLinks().find((item) => item.label === "Admin");
  assert.equal(admin?.onlyIf, "admin");
  assert.equal(new URL(admin!.href).pathname, "/");
});
