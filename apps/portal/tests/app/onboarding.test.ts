// Task 5b: plain-language history, status labels, and column order for the onboarding list.
import { test } from "node:test";
import assert from "node:assert/strict";
import { describe, type HistoryRow } from "@mc/portal-core/admin/history";
import { columnOrder, positionStatus, statusLabel, utahToday, type Checklist } from "@mc/portal-core/admin/onboarding-format";

const names = {
  roles: {},
  orgs: { o1: "WJS", o2: "CASWJ" },
  positions: { p1: "Treasurer" },
  groups: { g1: "Volunteer" },
  items: { i1: "Time Track access" },
};
const row = (p: Partial<HistoryRow>): HistoryRow => ({
  id: 1,
  occurred_at: "2026-11-05T20:00:00Z",
  action: "insert",
  table_name: "person_positions",
  before: null,
  after: null,
  actor_name: "Sample Admin",
  ...p,
});

test("positions and onboarding changes read as sentences", () => {
  assert.deepEqual(describe(row({ after: { position_id: "p1", organization_id: "o2", starts_on: "2026-01-01" } }), names), [
    "Position added: Treasurer, CASWJ, starting Jan 1, 2026",
  ]);
  assert.deepEqual(
    describe(
      row({
        action: "update",
        before: { position_id: "p1", organization_id: "o2", ends_on: null },
        after: { position_id: "p1", organization_id: "o2", ends_on: "2026-12-31" },
      }),
      names,
    ),
    ["Position Treasurer, CASWJ ends Dec 31, 2026"],
  );
  assert.deepEqual(describe(row({ table_name: "person_onboarding_groups", after: { group_id: "g1", organization_id: "o1" } }), names), [
    "Onboarding group added: Volunteer, WJS",
  ]);
  assert.deepEqual(describe(row({ table_name: "person_onboarding_items", action: "delete", before: { item_id: "i1" } }), names), [
    "Taken off onboarding checklist: Time Track access",
  ]);
  assert.deepEqual(describe(row({ table_name: "onboarding_completions", after: { item_id: "i1", done_on: "2026-11-01" } }), names), [
    "Onboarding: Time Track access done on Nov 1, 2026",
  ]);
  assert.deepEqual(
    describe(
      row({
        table_name: "onboarding_completions",
        action: "update",
        before: { item_id: "i1", done_on: "2026-11-01", undone_at: null },
        after: { item_id: "i1", done_on: "2026-11-01", undone_at: "2026-11-05T20:00:00Z" },
      }),
      names,
    ),
    ["Onboarding check undone: Time Track access (was Nov 1, 2026)"],
  );
});

test("status labels", () => {
  assert.equal(statusLabel({ status: "due" }, "2027-01-03"), "Due for 2027, January to February");
  assert.equal(statusLabel({ status: "late" }, "2027-03-01"), "Late");
  assert.equal(statusLabel({ status: "not_done" }, "2027-03-01"), "Not done");
});

test("today follows Utah time, not UTC", () => {
  // 1 AM UTC on Nov 6 is still Nov 5 in Utah.
  assert.equal(utahToday(new Date("2026-11-06T01:00:00Z")), "2026-11-05");
});

test("position status by date", () => {
  const p = { id: "x", organization_id: "o", position_id: "p", starts_on: "2026-01-01", ends_on: "2026-06-30", updated_at: "" };
  assert.equal(positionStatus(p, "2026-06-30"), "current");
  assert.equal(positionStatus(p, "2026-07-01"), "ended");
  assert.equal(positionStatus({ ...p, starts_on: "2027-01-01", ends_on: null }, "2026-11-05"), "upcoming");
});

test("columns follow the chosen group's order, then the rest", () => {
  const item = (item_id: string, name: string, sort_position: number | null) => ({
    item_id,
    name,
    every_year: false,
    automatic: null,
    sort_position,
    status: "not_done" as const,
    done_on: null,
    completion_id: null,
    recorded_by: null,
  });
  const lists: Checklist[] = [
    { person_id: "a", display_name: "A", is_sample: true, groups: [], items: [item("x", "X", 1), item("y", "Y", 2)] },
    { person_id: "b", display_name: "B", is_sample: true, groups: [], items: [item("z", "Z", null), item("y", "Y", 1)] },
  ];
  assert.deepEqual(columnOrder(lists).map((c) => c.item_id), ["x", "y", "z"]);
  const group = { id: "g", name: "G", chair_visible: true, active: true, updated_at: "", items: ["z", "x"] };
  assert.deepEqual(columnOrder(lists, group).map((c) => c.item_id), ["z", "x", "y"]);
});

test("items added in one save show as one history line", async () => {
  const { historyEntries } = await import("@mc/portal-core/admin/history");
  const at = "2026-11-05T19:00:00Z";
  const rows = [1, 2, 3].map((id) => row({ id, table_name: "person_onboarding_items", occurred_at: at, after: { item_id: "i1" } }));
  rows.push(row({ id: 4, table_name: "person_onboarding_items", occurred_at: "2026-11-05T18:00:00Z", after: { item_id: "i1" } }));
  assert.deepEqual(
    historyEntries(rows, names).map((x) => x.text),
    ["Added to onboarding checklist: 3 items", "Added to onboarding checklist: Time Track access"],
  );
});
