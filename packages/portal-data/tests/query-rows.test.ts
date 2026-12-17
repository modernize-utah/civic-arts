// Tests for the in-memory filtering, ordering and paging in src/query-rows.ts.
import assert from "node:assert/strict";
import { describe, test } from "node:test";
import { UnsupportedQueryError, finishRows, matchesFilters, orderRows, parseOrFilter, sameValue } from "../src/query-rows";

const rows = [
  { id: 1, name: "Ballet West", kind: "ao", active: true, starts: "2026-03-01", ends: null },
  { id: 2, name: "ballet east", kind: "ao", active: false, starts: "2026-01-15T00:00:00Z", ends: "2026-06-01" },
  { id: 3, name: "Society", kind: "society", active: true, starts: "2025-12-31", ends: null },
  { id: 10, name: "Opera", kind: "ao", active: true, starts: null, ends: null },
];
const ids = (list: { id: number }[]) => list.map((row) => row.id);

test("sameValue compares nulls, booleans, dates and text the way Postgres filters do", () => {
  assert.equal(sameValue(null, undefined), true);
  assert.equal(sameValue(null, 0), false);
  assert.equal(sameValue(true, "true"), true);
  assert.equal(sameValue(false, ""), true);
  assert.equal(sameValue("2026-01-15", "2026-01-15T00:00:00Z"), true);
  assert.equal(sameValue(new Date("2026-01-15T00:00:00Z"), "2026-01-15"), true);
  assert.equal(sameValue(7, "7"), true);
  assert.equal(sameValue("a", "A"), false);
});

describe("matchesFilters", () => {
  const where = (...filters: Parameters<typeof matchesFilters>[1]) => ids(rows.filter((row) => matchesFilters(row, filters)));

  test("eq, neq, in and is", () => {
    assert.deepEqual(where({ field: "kind", op: "eq", value: "ao" }), [1, 2, 10]);
    assert.deepEqual(where({ field: "kind", op: "neq", value: "ao" }), [3]);
    assert.deepEqual(where({ field: "id", op: "in", value: ["1", 3] }), [1, 3]);
    assert.deepEqual(where({ field: "ends", op: "is", value: null }), [1, 3, 10]);
  });

  test("ranges compare dates as dates", () => {
    assert.deepEqual(where({ field: "starts", op: "gte", value: "2026-01-15" }), [1, 2]);
    assert.deepEqual(where({ field: "starts", op: "lt", value: "2026-01-01" }), [3, 10]);
  });

  test("contains ignores case and SQL wildcards", () => {
    assert.deepEqual(where({ field: "name", op: "contains", value: "%BALLET%" }), [1, 2]);
  });

  test("every filter must match, and or() needs any one of its conditions", () => {
    assert.deepEqual(where({ field: "kind", op: "eq", value: "ao" }, { field: "active", op: "eq", value: true }), [1, 10]);
    assert.deepEqual(where(parseOrFilter("kind.eq.society,ends.is.null")), [1, 3, 10]);
  });
});

test("orderRows sorts naturally, puts nulls last, and leaves the input alone", () => {
  assert.deepEqual(ids(orderRows(rows, [{ field: "id", direction: "desc" }])), [10, 3, 2, 1]);
  assert.deepEqual(ids(orderRows(rows, [{ field: "name", direction: "asc" }])), [2, 1, 10, 3]);
  assert.deepEqual(ids(orderRows(rows, [{ field: "ends", direction: "asc" }, { field: "id", direction: "asc" }])), [2, 1, 3, 10]);
  assert.deepEqual(ids(rows), [1, 2, 3, 10]);
});

test("finishRows filters, orders, pages, and returns one row or null when asked", () => {
  const request = { filters: [{ field: "kind", op: "eq" as const, value: "ao" }], ordering: [{ field: "id", direction: "asc" as const }], one: false };
  assert.deepEqual(ids(finishRows(rows, { ...request, skip: 1, take: 1 }).data as typeof rows), [2]);
  assert.equal((finishRows(rows, { ...request, one: true }).data as { id: number }).id, 1);
  assert.equal(finishRows([], { ...request, one: true }).data, null);
});

test("parseOrFilter refuses what it cannot express, so a filter never widens silently", () => {
  for (const bad of ["", "kind.like.ao", "kind", "1kind.eq.ao", "kind.eq.ao,name.ilike.x"]) {
    assert.throws(() => parseOrFilter(bad), UnsupportedQueryError, bad);
  }
  assert.deepEqual(parseOrFilter("ends.is.null"), { field: "", op: "or", value: [{ field: "ends", op: "is", value: null }] });
});
