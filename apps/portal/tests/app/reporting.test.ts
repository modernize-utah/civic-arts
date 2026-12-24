// Task 2.3: entry rules on the screen (the database checks them again). Values are made-up samples.
import { test } from "node:test";
import assert from "node:assert/strict";
import {
  displayValue,
  draftKey,
  DRAFT_PREFIX,
  ENTRY_METRICS,
  metricsFor,
  parseValue,
  saveProblem,
  SAVE_PROBLEMS,
  utahDay,
  valueText,
  versionInEffect,
  type PeriodLite,
} from "@mc/portal-core/reporting/reporting-format";
import type { Metric, MetricVersion } from "@mc/portal-core/admin/metrics-format";
import { MESSAGES } from "@mc/portal-core/admin/messages";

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
  created_at: "2026-11-05T00:00:00Z",
  ...over,
});

const metric = (name: string, over: Partial<Metric> = {}, versions = [ver()]): Metric => ({
  id: name,
  name,
  area: "participation",
  reported_by: "each_ao",
  source: null,
  frequency: "per_period",
  status: "confirmed",
  entry: "typed",
  current_version: versions.length,
  retired_at: null,
  updated_at: "2026-11-05T00:00:00Z",
  versions,
  ...over,
});

const year: PeriodLite = { id: "y", kind: "calendar_year", organization_id: null, name: "2026", slug: "2026", starts_on: "2026-01-01", ends_on: "2026-12-31" };
const fy: PeriodLite = { id: "f", kind: "fiscal_year", organization_id: null, name: "FY 2026-2027", slug: "fy-2026-2027", starts_on: "2026-07-01", ends_on: "2027-06-30" };

test("5, 6. empty is not entered, 0 is zero, and unit rules give plain problems", () => {
  assert.deepEqual(parseValue("count", "  "), { ok: true, value: null });
  assert.deepEqual(parseValue("count", "0"), { ok: true, value: 0 });
  assert.deepEqual(parseValue("count", "1,250"), { ok: true, value: 1250 });
  assert.equal(parseValue("count", "2.5").ok, false);
  assert.equal(parseValue("count", "-3").ok, false);
  assert.equal(parseValue("count", "abc").ok, false);
  assert.deepEqual(parseValue("dollars", "$1,500.50"), { ok: true, value: 1500.5 });
  assert.equal(parseValue("dollars", "10.999").ok, false);
  assert.equal(parseValue("percent", "101").ok, false);
});

test("5. stored numbers show back the same way; missing shows Not entered", () => {
  assert.equal(valueText(null), "");
  assert.equal(valueText("12.50"), "12.5");
  assert.equal(displayValue("count", null), "Not entered");
  assert.equal(displayValue("count", 0), "0");
  assert.equal(displayValue("dollars", "1500.5"), "$1,500.50");
});

test("10. version in effect: the newest that started on or before the period start", () => {
  const m = metric("M", {}, [ver({ id: "v1" }), ver({ id: "v2", version: 2, effective_on: "2027-01-01" })]);
  assert.equal(versionInEffect(m, "2026-01-01")?.id, "v1");
  assert.equal(versionInEffect(m, "2027-01-01")?.id, "v2");
});

test("1, decision 1. the five entry metrics, by organization kind and period kind", () => {
  const all = [
    metric("Participants who live in West Jordan"),
    metric("Participants from other communities"),
    metric("CASWJ funding request", { area: "finance" }, [ver({ unit: "dollars", period_type: "fiscal_year" })]),
    metric("Website site visits", { reported_by: "caswj", frequency: "monthly" }),
    metric("Website unique visitors", { reported_by: "caswj", frequency: "monthly" }),
    metric("Total participants", { entry: "calculated" }, [ver({ calculated: true, formula: "Sum." })]),
    metric("Volunteer hours", { entry: "import", frequency: "monthly" }),
  ];
  assert.equal(ENTRY_METRICS.length, 5);
  const names = (org: "ao" | "society", p: PeriodLite) => metricsFor(all, { kind: org }, p).map((x) => x.metric.name);
  assert.deepEqual(names("ao", year), ["Participants who live in West Jordan", "Participants from other communities"]);
  assert.deepEqual(names("ao", fy), ["CASWJ funding request"]);
  assert.deepEqual(names("society", year), ["Website site visits", "Website unique visitors"]);
  assert.deepEqual(names("society", fy), []);
  const retired = all.map((m) => (m.name.startsWith("Participants who") ? { ...m, retired_at: "2026-11-05" } : m));
  assert.deepEqual(metricsFor(retired, { kind: "ao" }, year).map((x) => x.metric.name), ["Participants from other communities"]);
});

test("Task 2.5, 6b. a typed metric added later appears after the first ones; Open or not-typed ones do not", () => {
  const all = [
    metric("Website unique visitors, yearly", { reported_by: "caswj" }),
    metric("Website site visits", { reported_by: "caswj", frequency: "monthly" }),
    metric("A sample new count", { reported_by: "caswj" }),
    metric("Sample open count", { reported_by: "caswj", status: "open" }),
    metric("Website site visits, yearly", { reported_by: "caswj", entry: "calculated" }, [ver({ calculated: true, formula: "Sum." })]),
  ];
  assert.deepEqual(metricsFor(all, { kind: "society" }, year).map((x) => x.metric.name), [
    "Website site visits",
    "A sample new count",
    "Website unique visitors, yearly",
  ]);
});

test("refusals map to plain words; every message code exists", () => {
  assert.equal(saveProblem('report_locked'), "report_locked");
  assert.equal(saveProblem("new row violates row-level security"), "not_allowed");
  assert.equal(saveProblem(undefined), "failed");
  for (const k of Object.values(SAVE_PROBLEMS)) assert.match(k, /^Not saved\./);
  for (const k of ["report-submitted", "report-already-submitted", "report-reopened", "report-reason-required", "report-not-submitted"]) {
    assert.ok(MESSAGES[k], k);
  }
});

test("decision 7. drafts are kept under one prefix so sign-out can clear them", () => {
  assert.ok(draftKey("o", "p").startsWith(DRAFT_PREFIX));
  assert.equal(utahDay("2026-11-07T05:30:00Z"), "2026-11-06");
});
