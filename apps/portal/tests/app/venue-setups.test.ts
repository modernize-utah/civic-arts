// Task 2.4c checks (docs/tasks/task-2-4c-criteria.md, approved 2026-11-11).
import { test } from "node:test";
import assert from "node:assert/strict";
import { checkSetup, setupChoices, setupLabel, type VenueSetup } from "@mc/portal-core/reporting/items-format";

test("1. a setup needs a name and a whole-number capacity; notes are optional", () => {
  assert.deepEqual(checkSetup("  Concert   rows ", "220", ""), { ok: true, name: "Concert rows", capacity: 220, notes: null });
  assert.deepEqual(checkSetup("Tables", "0", " Stage extension removes row A "), { ok: true, name: "Tables", capacity: 0, notes: "Stage extension removes row A" });
  for (const [name, cap, notes] of [
    ["", "10", ""],
    ["x".repeat(81), "10", ""],
    ["Rows", "", ""],
    ["Rows", "-1", ""],
    ["Rows", "1.5", ""],
    ["Rows", "ten", ""],
    ["Rows", "10", "x".repeat(501)],
  ]) {
    assert.deepEqual(checkSetup(name, cap, notes), { ok: false, msg: "setup-invalid" }, `${name.slice(0, 5)} ${cap}`);
  }
  assert.deepEqual(checkSetup(undefined, undefined, undefined), { ok: false, msg: "setup-invalid" });
});

const s = (id: string, name: string, capacity: number, is_usual = false, retired = false): VenueSetup => ({
  id, venue_id: "v", name, capacity, notes: null, is_usual, retired_at: retired ? "2026-11-11T00:00:00Z" : null, updated_at: "",
});

test("2, 3. choices: usual first, then by name; retired left out unless already on the event", () => {
  const list = [s("a", "Thrust", 180), s("b", "Banquet tables", 140), s("c", "Concert rows", 220, true), s("d", "Old layout", 90, false, true)];
  assert.deepEqual(setupChoices(list).map((x) => x.id), ["c", "b", "a"]);
  assert.deepEqual(setupChoices(list, "d").map((x) => x.id), ["c", "b", "d", "a"]);
  assert.deepEqual(setupChoices(undefined), []);
});

test("4. the label shows the capacity and marks a retired setup", () => {
  assert.equal(setupLabel(s("a", "Concert rows", 220)), "Concert rows, capacity 220");
  assert.equal(setupLabel(s("d", "Old layout", 90, false, true)), "Old layout, capacity 90 (retired)");
});
