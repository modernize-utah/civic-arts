// Launch checklist (docs/tasks/task-launch-checklist-criteria.md): the automatic checks and the counts.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { HAND_KEYS, SECTIONS, summarize, stepState, openTicks, type LaunchFacts, type Tick } from "../../lib/launch.ts";

const ao = (name: string, over: Partial<LaunchFacts["aos"][number]> = {}) => ({
  id: name, name, members: 2, budget: true, budget_problem: null, volunteer_hours: true, enrollment: true, ...over,
});

function facts(over: Partial<LaunchFacts> = {}): LaunchFacts {
  return {
    today: "2026-11-12",
    organizations: { society: 1, ao: 9 },
    roles: ["AO leader", "Board reviewer", "CASWJ staff", "Contributor", "System administrator"],
    calendar_year: { id: "c", name: "2026" },
    fiscal_year: { id: "f", name: "FY 2026-2027" },
    report_year: { year: 2026, opens_at: "2026-11-16T07:00:00Z", deadline_at: "2027-02-01T06:59:00Z" },
    aos: Array.from({ length: 9 }, (_, i) => ao(`AO ${i + 1}`)),
    volunteer_import: { rows_problem: 0, file: "hours.csv" },
    venues: 6,
    onboarding_items: 12,
    onboarding_groups: 6,
    viewed_roles: ["AO leader", "Contributor", "CASWJ staff", "Board reviewer"],
    signin: { emails: 40, invited: 0, members_without_email: 0, emails_without_membership: 0 },
    ...over,
  };
}

const step = (key: string) => SECTIONS.flatMap((s) => s.steps).find((s) => s.key === key)!;
const state = (key: string, f: LaunchFacts, ticks: Tick[] = []) => stepState(step(key), f, openTicks(ticks));

test("13. hand steps match the database's list of step keys", () => {
  const sql = readFileSync(new URL("../../sql/migrations/20261112000007_launch_checklist.sql", import.meta.url), "utf8");
  const list = sql.match(/step_key in \(([\s\S]*?)\)\)/)![1];
  const keys = [...list.matchAll(/'([a-z_]+)'/g)].map((m) => m[1]);
  assert.deepEqual([...keys].sort(), [...HAND_KEYS].sort());
});

test("step keys are unique and every step links to a portal page", () => {
  const all = SECTIONS.flatMap((s) => s.steps);
  assert.equal(new Set(all.map((s) => s.key)).size, all.length);
  for (const s of all) assert.match(s.href, /^\//, s.key);
});

test("4. setup steps tick themselves from the records", () => {
  assert.equal(state("organizations", facts()).status, "auto_done");
  assert.equal(state("organizations", facts({ organizations: { society: 1, ao: 3 } })).status, "not_done");
  assert.equal(state("roles", facts()).status, "auto_done");
  const r = state("roles", facts({ roles: ["System administrator"] }));
  assert.equal(r.status, "not_done");
  assert.match(r.detail!, /CASWJ staff/);
  assert.equal(state("periods", facts({ fiscal_year: null })).status, "not_done");
  assert.equal(state("report_dates", facts({ report_year: { year: 2026, opens_at: null, deadline_at: "x" } })).status, "not_done");
  assert.equal(state("report_dates", facts({ report_year: null })).status, "not_done");
});

test("5. per-organization imports name the organizations still to do", () => {
  const f = facts({ aos: [ao("Symphony"), ao("Youth Theatre", { members: 0, budget: false, enrollment: false })] });
  const leaders = state("leaders", f);
  assert.equal(leaders.status, "not_done");
  assert.match(leaders.detail!, /1 of 2 organizations have members\. Still to do: Youth Theatre\./);
  assert.equal(state("budgets", f).status, "not_done");
  assert.equal(state("enrollment", f).status, "not_done");
  assert.equal(state("budgets", facts()).status, "auto_done");
  assert.equal(state("budgets", facts({ fiscal_year: null })).status, "not_done");
});

test("5. an import with problem rows shows Needs attention with its error", () => {
  const f = facts({ aos: [ao("Symphony", { budget_problem: { rows: 3, file: "wjs.csv" } })] });
  const b = state("budgets", f);
  assert.equal(b.status, "attention");
  assert.match(b.detail!, /Symphony: 3 rows with problems in wjs\.csv/);
  const v = state("volunteers", facts({ volunteer_import: { rows_problem: 1, file: "clockify.csv" } }));
  assert.equal(v.status, "attention");
  assert.match(v.detail!, /1 row with problems/);
  assert.equal(state("volunteers", facts({ volunteer_import: null })).status, "not_done");
  assert.equal(state("venues", facts({ venues: 0 })).status, "not_done");
  assert.equal(state("onboarding", facts({ onboarding_groups: 0 })).status, "not_done");
});

test("6. each role viewed at least once with View as", () => {
  const f = facts({ viewed_roles: ["Contributor"] });
  assert.equal(state("view_as_contributor", f).status, "auto_done");
  assert.equal(state("view_as_ao_leader", f).status, "not_done");
  assert.equal(state("view_as_caswj_staff", f).status, "not_done");
  assert.equal(state("view_as_board_reviewer", f).status, "not_done");
});

test("7. the sign-in list step shows the counts", () => {
  const s = state("signin_list", facts({ signin: { emails: 12, invited: 0, members_without_email: 1, emails_without_membership: 0 } }));
  assert.equal(s.status, "not_done");
  assert.match(s.detail!, /12 people on the sign-in list\. 1 member without a sign-in email; 0 sign-in emails without a current membership\./);
});

test("2, 8. hand ticks count as done; an unticked step is not done; counts and what is left", () => {
  const ticks: Tick[] = [
    { step_key: "help_checked", ticked_by: "a", ticked_at: "2026-11-12T18:00:00Z", unticked_by: null, unticked_at: null, untick_reason: null },
    { step_key: "budgets_checked", ticked_by: "a", ticked_at: "2026-11-12T18:00:00Z", unticked_by: "a", unticked_at: "2026-11-12T19:00:00Z", untick_reason: "Wrong year" },
  ];
  assert.equal(state("help_checked", facts(), ticks).status, "ticked");
  assert.equal(state("budgets_checked", facts(), ticks).status, "not_done");
  const sum = summarize(facts(), ticks);
  const handTotal = HAND_KEYS.length;
  assert.equal(sum.total, SECTIONS.reduce((n, s) => n + s.steps.length, 0));
  // Every automatic step is done with these facts; one hand step is ticked.
  assert.equal(sum.done, sum.total - handTotal + 1);
  assert.equal(sum.left.length, handTotal - 1);
  assert.ok(sum.left.includes("Budgets"));
  const features = sum.sections.find((s) => s.section.id === "features")!;
  assert.equal(features.done, 1);
  assert.equal(features.total, 7);
});
