import assert from "node:assert/strict";
import { test } from "node:test";
import { findPeriodByRoute, nextPeriodSlug, periodRouteKey, slugifyPeriodName } from "../src/period-slug.ts";

test("slugifyPeriodName turns a period name into kebab-case", () => {
  assert.equal(slugifyPeriodName("FY 2026-2027"), "fy-2026-2027");
  assert.equal(slugifyPeriodName("2026"), "2026");
  assert.equal(slugifyPeriodName("  Spring Season  "), "spring-season");
  assert.equal(slugifyPeriodName("***"), "period");
});

test("nextPeriodSlug suffixes collisions and skips the reserved items slug", () => {
  assert.equal(nextPeriodSlug("fy-2026-2027", new Set()), "fy-2026-2027");
  assert.equal(nextPeriodSlug("fy-2026-2027", new Set(["fy-2026-2027"])), "fy-2026-2027-2");
  assert.equal(nextPeriodSlug("items", new Set()), "items-2");
});

test("findPeriodByRoute matches slug or id", () => {
  const periods = [{ id: "00000000-0000-4000-8000-000000000010", slug: "fy-2026-2027" }];
  assert.equal(findPeriodByRoute(periods, "fy-2026-2027")?.id, periods[0].id);
  assert.equal(findPeriodByRoute(periods, periods[0].id)?.slug, "fy-2026-2027");
  assert.equal(periodRouteKey(periods[0]), "fy-2026-2027");
});
