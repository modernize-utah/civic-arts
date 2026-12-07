// Task 2.8, criterion 9: adding organizations together. Every number is a made-up sample.
import { test } from "node:test";
import assert from "node:assert/strict";
import { combineFinance, combineParticipants, combinePrograms, combineVolunteers, type OrgFigures } from "../../lib/summary/combine.ts";

const sum = (value: number | null, entered: number, missing: number) => ({ value, entered, missing, estimates: 0 });
const cats = (v: Partial<Record<"earned" | "public" | "private" | "expense" | "inkind", number | null>>) => ({
  earned: null, public: null, private: null, expense: null, inkind: null, ...v,
});
const org = (short: string, extra: Partial<OrgFigures>): OrgFigures => ({
  id: short, name: short, short_name: short, kind: "ao",
  items: { activities: 0, free_activities: 0, free_unknown: 0, rehearsals: 0, cancelled_events: 0, cancelled_rehearsals: 0, sums: {} },
  participants: { west_jordan: null, other: null },
  enrolled: null,
  volunteers: { imported: false, hours: null, entries: 0, unique_volunteers: 0 },
  finance: { imported: false },
  next_proposed: null,
  ...extra,
});

const WJS = org("WJS", {
  items: { activities: 4, free_activities: 1, free_unknown: 0, rehearsals: 10, cancelled_events: 1, cancelled_rehearsals: 0, sums: { attendance: sum(400, 4, 0) } },
  participants: { west_jordan: 30, other: 20 },
  volunteers: { imported: true, hours: 12.5, entries: 5, unique_volunteers: 3 },
  finance: { imported: true, budget_kind: "approved", actual: cats({ earned: 1000, public: 2500, expense: 3000 }), budget: cats({ earned: 1200, public: 2500 }), proposed: cats({ earned: 1200, public: 2500 }), projected: cats({ earned: 1100, public: 2500 }), actual_missing: cats({ earned: 0, public: 0, private: 0, expense: 0, inkind: 0 }) as never, caswj_funding: { budget: 2000, actual: 2000 } },
});
const WJYT = org("WJYT", {
  items: { activities: 2, free_activities: 0, free_unknown: 1, rehearsals: 6, cancelled_events: 0, cancelled_rehearsals: 1, sums: { attendance: sum(150, 1, 1) } },
  participants: { west_jordan: 10, other: 30 },
});

test("counts are added; a gap anywhere makes the total Incomplete and names the organization", () => {
  const rows = combinePrograms([WJS, WJYT]);
  const acts = rows.find((r) => r.label === "Activities")!;
  assert.equal(acts.value, 6);
  assert.deepEqual(acts.incomplete, []);
  const free = rows.find((r) => r.label === "Fully free activities")!;
  assert.deepEqual(free.incomplete, ["WJYT"]);
  const att = rows.find((r) => r.label === "Total attendance")!;
  assert.equal(att.value, 550);
  assert.deepEqual(att.incomplete, ["WJYT"]);
});

test("participants are never added across organizations; each keeps its own percent", () => {
  const rows = combineParticipants([WJS, WJYT]);
  assert.ok(rows.every((r) => r.value === null && r.notAdded));
  const pct = rows.find((r) => r.label.startsWith("Percent"))!;
  assert.deepEqual(pct.perOrg.map((p) => p.value), [60, 25]);
});

test("volunteer hours are added; different volunteers are not; not imported is a gap, not zero", () => {
  const [hours, , unique] = combineVolunteers([WJS, WJYT]);
  assert.equal(hours.value, 12.5);
  assert.deepEqual(hours.incomplete, ["WJYT"]);
  assert.equal(unique.value, null);
  assert.ok(unique.notAdded);
});

test("CASWJ allocations are shown once and kept out of combined revenue", () => {
  const rows = combineFinance([WJS, WJYT], "actual");
  const pub = rows.find((r) => r.label.startsWith("Total public support"))!;
  assert.equal(pub.value, 500, "2,500 public support less the 2,000 allocation");
  const rev = rows.find((r) => r.label.startsWith("Total operating revenue"))!;
  assert.equal(rev.value, 1500);
  const alloc = rows.find((r) => r.label.startsWith("CASWJ allocations"))!;
  assert.equal(alloc.value, 2000);
  assert.deepEqual(alloc.incomplete, ["WJYT"], "WJYT has no budget imported");
});
