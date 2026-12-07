// Task 2.5 acceptance tests: goals, totals from events, and the "How the number gets in" setting.
// Numbers match docs/tasks/task-2-5-criteria.md. All values are made-up samples.
import { test, before } from "node:test";
import assert from "node:assert/strict";
import { createDb, as, runAs, ORG } from "./harness.mjs";

let db;
before(async () => {
  db = await createDb();
});

async function refused(promise, pattern, label) {
  await assert.rejects(promise, (err) => {
    assert.match(`${err.code} ${err.message}`, pattern, `${label}: got ${err.code} ${err.message}`);
    return true;
  }, label);
}

const metricId = async (sys, name) => (await sys("select id from metrics where name = $1", [name])).rows[0]?.id;

async function setup(sys) {
  const year = (await sys(`insert into reporting_periods (kind, name, starts_on, ends_on)
    values ('calendar_year', '2026', '2026-01-01', '2026-12-31') returning id`)).rows[0].id;
  const fy = (await sys(`insert into reporting_periods (kind, name, starts_on, ends_on)
    values ('fiscal_year', 'FY 2026-2027', '2026-07-01', '2027-06-30') returning id`)).rows[0].id;
  const m = {};
  for (const [k, name] of Object.entries({
    activities: "Activities",
    attendanceTotal: "Attendance, period total",
    westJordan: "Participants who live in West Jordan",
    request: "CASWJ funding request",
    visits: "Website site visits",
    yearlyUnique: "Website unique visitors, yearly",
    percentWj: "Percent of participants from West Jordan",
    contributed: "Contributed revenue",
    compliance: "Leadership compliance status",
    attendance: "Attendance per event",
    wjEvent: "West Jordan residents at the event",
    otherEvent: "Non-West Jordan residents at the event",
    sold: "Tickets sold",
    comp: "Complimentary tickets",
    volunteerHours: "Volunteer hours",
  })) m[k] = await metricId(sys, name);
  return { year, fy, m };
}

const goal = (q, org, period, metric, target, expected = 0, { atMost = false, note = null } = {}) =>
  q("select public.save_report_goal($1, $2, $3, $4, $5, $6, $7) as r", [org, period, metric, target, atMost, note, expected])
    .then((r) => r.rows[0].r);

const addItem = (q, org, kind, date, name, type) =>
  q("select public.add_program_item($1, $2, $3, $4, $5, null, null, null) as id", [org, kind, date, name, type]).then((r) => r.rows[0].id);

const count = (q, item, metric, value, { estimate = false } = {}) =>
  q("select public.save_item_value($1, $2, $3, $4, null, 0) as r", [item, metric, value, estimate]);

const totals = (q, org, from, to) =>
  q("select public.item_totals($1, $2, $3) as t", [org, from, to]).then((r) => r.rows[0].t);

// Catalog --------------------------------------------------------------------
test("16, 27. every metric says how its number gets in; new totals and yearly website figures are in the catalog", async () => {
  const typed = (await db.query("select name from metrics where entry = 'typed' order by name")).rows.map((r) => r.name);
  assert.deepEqual(typed, [
    "CASWJ funding request",
    "Participants from other communities",
    "Participants who live in West Jordan",
    "Website site visits",
    "Website unique visitors",
    "Website unique visitors, yearly",
  ]);
  const rows = (await db.query(`select m.name, m.entry, m.status, m.frequency, v.calculated, v.unit, v.period_type
    from metrics m join metric_versions v on v.metric_id = m.id and v.version = m.current_version
    where m.name like '%, period total' or m.name like 'Website%, yearly' order by m.name`)).rows;
  assert.equal(rows.length, 11);
  for (const r of rows) {
    assert.equal(r.status, "confirmed", r.name);
    assert.equal(r.frequency, "per_period", r.name);
    assert.equal(r.unit, "count", r.name);
    assert.equal(r.period_type, "calendar_year", r.name);
  }
  assert.equal(rows.find((r) => r.name === "Website unique visitors, yearly").calculated, false);
  assert.equal(rows.find((r) => r.name === "Attendance, period total").entry, "events");
  // Only per-period or monthly metrics can be typed.
  await as(db, "admin", async (q, sys) => {
    const id = await metricId(sys, "Attendance per event");
    await refused(sys("update metrics set entry = 'typed' where id = $1", [id]), /metrics_entry_frequency/, "per-event typed");
  });
});

test("6b. a metric an administrator adds as typed can be saved for a past period; others cannot", async () => {
  await as(db, "admin", async (q, sys) => {
    const past = (await sys(`insert into reporting_periods (kind, name, starts_on, ends_on)
      values ('calendar_year', '2024', '2024-01-01', '2024-12-31') returning id`)).rows[0].id;
    const id = (await q(`select public.add_metric('Sample newsletter subscribers', 'website', 'caswj', 'Mailchimp', 'per_period',
      'confirmed', 'Subscribers at year end.', 'count', false, null, 'calendar_year', 'typed') as id`)).rows[0].id;
    const r = (await q("select public.save_report_value($1, $2, $3, null, 120, false, null, 0) as r", [ORG.CASWJ, past, id])).rows[0].r;
    assert.equal(Number(r.value), 120);
    const imp = (await q(`select public.add_metric('Sample imported figure', 'finance', 'each_ao', 'Sheet', 'per_period',
      'confirmed', 'From an import.', 'dollars', false, null, 'fiscal_year', 'import') as id`)).rows[0].id;
    const fy = (await sys(`insert into reporting_periods (kind, name, starts_on, ends_on)
      values ('fiscal_year', 'FY 2024-2025', '2024-07-01', '2025-06-30') returning id`)).rows[0].id;
    await refused(q("select public.save_report_value($1, $2, $3, null, 5, false, null, 0)", [ORG.WJS, fy, imp]),
      /metric_not_entered/, "import metric typed");
  });
  // Volunteer hours (from an import) can no longer be typed.
  await as(db, "admin", async (q, sys) => {
    const s = await setup(sys);
    await refused(q("select public.save_report_value($1, $2, $3, 1::smallint, 5, false, null, 0)", [ORG.WJS, s.year, s.m.volunteerHours]),
      /metric_not_entered/, "volunteer hours");
    const r = (await q("select public.save_report_value($1, $2, $3, null, 900, false, null, 0) as r", [ORG.CASWJ, s.year, s.m.yearlyUnique])).rows[0].r;
    assert.equal(Number(r.value), 900);
  });
});

// Goals: who --------------------------------------------------------------------
test("Who: AO leaders (own AO) and administrators set goals; contributors, staff, board, and former cannot", async () => {
  for (const [who, org, ok] of [
    ["admin", ORG.WJS, true],
    ["admin", ORG.CASWJ, true],
    ["wjsLeader", ORG.WJS, true],
    ["wjytLeader", ORG.WJYT, true],
    ["wjsLeader", ORG.WJYT, false],
    ["wjsContributor", ORG.WJS, false],
    ["staff", ORG.WJS, false],
    ["board", ORG.WJS, false],
    ["former", ORG.WJS, false],
  ]) {
    await as(db, who, async (q, sys) => {
      const s = await setup(sys);
      const metric = org === ORG.CASWJ ? s.m.yearlyUnique : s.m.activities;
      if (ok) assert.equal((await goal(q, org, s.year, metric, 40)).row_version, 1, `${who} ${org}`);
      else await refused(goal(q, org, s.year, metric, 40), /42501|not_allowed/, `${who} ${org}`);
    });
  }
});

test("26. goals are seen only where numbers are seen; tables cannot be written directly", async () => {
  await as(db, "admin", async (q, sys) => {
    const s = await setup(sys);
    await goal(q, ORG.WJS, s.year, s.m.activities, 40);
    await goal(q, ORG.WJYT, s.year, s.m.activities, 30);
    const seen = async (who) => (await runAs(db, who, "select organization_id from report_goals order by organization_id")).rows.map((r) => r.organization_id);
    assert.deepEqual(await seen("wjsContributor"), [ORG.WJS]);
    assert.deepEqual(await seen("wjytLeader"), [ORG.WJYT]);
    assert.equal((await seen("staff")).length, 2);
    assert.deepEqual(await seen("board"), []);
    assert.deepEqual(await seen("former"), []);
    await refused(runAs(db, "anon", "select * from report_goals"), /42501|permission denied/, "signed out");
    await refused(runAs(db, "wjsLeader", "update report_goals set target = 1"), /42501|permission denied/, "direct update");
    await refused(runAs(db, "wjsLeader", "insert into report_goal_history (goal_id, organization_id, row_version, metric_version_id, at_most, changed_by) select id, organization_id, 9, metric_version_id, false, created_by from report_goals limit 1"),
      /42501|permission denied/, "direct history insert");
  });
});

// Goals: rules --------------------------------------------------------------------
test("10, 11, 12. conflict refused; blank is not zero; unit rules; history keeps every change", async () => {
  await as(db, "wjsLeader", async (q, sys) => {
    const s = await setup(sys);
    const first = await goal(q, ORG.WJS, s.year, s.m.activities, 40);
    await refused(goal(q, ORG.WJS, s.year, s.m.activities, 45, 0), /report_conflict/, "stale first save");
    const second = await goal(q, ORG.WJS, s.year, s.m.activities, null, first.row_version, { note: "Do not enter names" });
    assert.equal(second.target, null, "blank means no goal");
    const zero = await goal(q, ORG.WJS, s.year, s.m.activities, 0, second.row_version);
    assert.equal(Number(zero.target), 0, "zero is a real goal");
    await refused(goal(q, ORG.WJS, s.year, s.m.activities, 4.5, zero.row_version), /value_whole_number/, "whole count");
    await refused(goal(q, ORG.WJS, s.year, s.m.activities, -1, zero.row_version), /value_negative/, "negative");
    await refused(goal(q, ORG.WJS, s.fy, s.m.request, 10.555), /value_decimals/, "dollars decimals");
    const atMost = await goal(q, ORG.WJS, s.fy, s.m.request, 5000.5, 0, { atMost: true });
    assert.equal(atMost.at_most, true);
    await refused(goal(q, ORG.WJS, s.year, s.m.percentWj, 101), /value_percent/, "percent over 100");
    await refused(goal(q, ORG.WJS, s.year, s.m.activities, 1, zero.row_version, { note: "x".repeat(501) }), /note_too_long/, "note");
    const h = (await q("select h.row_version, h.target from report_goal_history h join report_goals g on g.id = h.goal_id where g.metric_id = $1 order by h.row_version", [s.m.activities])).rows;
    assert.deepEqual(h.map((r) => (r.target === null ? null : Number(r.target))), [40, null, 0]);
  });
});

test("4. goals only for confirmed per-period number metrics of the period's type", async () => {
  await as(db, "admin", async (q, sys) => {
    const s = await setup(sys);
    await refused(goal(q, ORG.WJS, s.fy, s.m.contributed, 10), /goal_not_allowed/, "open metric");
    await refused(goal(q, ORG.WJS, s.year, s.m.compliance, 1), /goal_not_allowed/, "status unit");
    await refused(goal(q, ORG.CASWJ, s.year, s.m.visits, 1), /goal_not_allowed/, "monthly");
    await refused(goal(q, ORG.WJS, s.year, s.m.attendance, 1), /goal_not_allowed/, "per event");
    await refused(goal(q, ORG.WJS, s.fy, s.m.activities, 1), /metric_period_type/, "fiscal year for a calendar metric");
    await refused(goal(q, ORG.WJS, s.year, s.m.yearlyUnique, 1), /metric_reported_by/, "CASWJ-only for an AO");
    assert.equal((await goal(q, ORG.WJS, s.year, s.m.attendanceTotal, 2000)).row_version, 1, "a new total can have a goal");
  });
});

test("14. lock: a submitted report's goals are read-only until an administrator reopens it", async () => {
  await as(db, "admin", async (q, sys) => {
    const s = await setup(sys);
    const g = await goal(q, ORG.WJS, s.year, s.m.activities, 40);
    await q("select public.submit_report($1, $2)", [ORG.WJS, s.year]);
    await refused(goal(q, ORG.WJS, s.year, s.m.activities, 41, g.row_version), /report_locked/, "locked");
    await q("select public.reopen_report($1, $2, 'Sample reason')", [ORG.WJS, s.year]);
    assert.equal((await goal(q, ORG.WJS, s.year, s.m.activities, 41, g.row_version)).row_version, 2);
    const people = (await q("select display_name from public.report_people($1)", [ORG.WJS])).rows;
    assert.ok(people.length >= 1, "goal setters are named");
  });
});

// Totals from events --------------------------------------------------------------------
test("3 to 6. totals leave out removed and cancelled items and auditions; missing is not zero; estimates counted", async () => {
  await as(db, "wjsContributor", async (q, sys) => {
    const s = await setup(sys);
    const a = await addItem(q, ORG.WJS, "event", "2026-03-14", "Sample Concert A", "performance");
    const b = await addItem(q, ORG.WJS, "event", "2026-05-02", "Sample Concert B", "performance");
    const c = await addItem(q, ORG.WJS, "event", "2026-05-20", "Sample Workshop C", "workshop");
    const aud = await addItem(q, ORG.WJS, "event", "2026-02-01", "Sample Auditions", "audition");
    const gone = await addItem(q, ORG.WJS, "event", "2026-06-01", "Sample Typo Event", "performance");
    const off = await addItem(q, ORG.WJS, "event", "2026-06-02", "Sample Rained Out", "performance");
    const r1 = await addItem(q, ORG.WJS, "rehearsal", "2026-03-10", "Sample Rehearsal 1", "full_group");
    const r2 = await addItem(q, ORG.WJS, "rehearsal", "2026-03-12", "Sample Rehearsal 2", "sectional");
    await sys(`insert into reporting_periods (kind, name, starts_on, ends_on) values ('calendar_year', '2027', '2027-01-01', '2027-12-31')`);
    await addItem(q, ORG.WJS, "rehearsal", "2027-01-05", "Sample Next Year", "full_group");
    await count(q, a, s.m.attendance, 250);
    await count(q, a, s.m.wjEvent, 150);
    await count(q, a, s.m.otherEvent, 60);
    await count(q, a, s.m.sold, 180);
    await count(q, a, s.m.comp, 20);
    await count(q, b, s.m.attendance, 100, { estimate: true });
    await count(q, b, s.m.sold, 90);
    await count(q, aud, s.m.attendance, 40);
    await count(q, gone, s.m.attendance, 999);
    await count(q, off, s.m.attendance, 500);
    await q("select public.remove_program_item($1, 'Sample: entered in error', 1)", [gone]);
    const v = (await sys("select row_version from program_items where id = $1", [off])).rows[0].row_version;
    await q("select public.set_program_item_cancelled($1, true, $2)", [off, v]);
    const rv = (await sys("select row_version from program_items where id = $1", [r2])).rows[0].row_version;
    await q("select public.set_program_item_cancelled($1, true, $2)", [r2, rv]);
    const free = (await sys("select row_version from program_items where id = $1", [c])).rows[0].row_version;
    await q("select public.update_program_item($1, $2, '2026-05-20', 'Sample Workshop C', 'workshop', null, null, null, true, null)", [c, free]);

    const t = await totals(q, ORG.WJS, "2026-01-01", "2026-12-31");
    assert.equal(t.activities, 3, "A, B, C; not the audition, removed, or cancelled");
    assert.equal(t.free_activities, 1);
    assert.equal(t.free_unknown, 2, "A and B not marked free or paid");
    assert.equal(t.rehearsals, 1, "the cancelled rehearsal and next year's are not counted");
    assert.equal(t.cancelled_events, 1);
    assert.equal(t.cancelled_rehearsals, 1);
    assert.equal(t.auditions, 1);
    assert.deepEqual(t.sums.attendance, { value: 350, entered: 2, missing: 1, estimates: 1 });
    assert.deepEqual(t.sums.unknown, { value: 40, entered: 1, missing: 2, estimates: 0 });
    assert.deepEqual(t.sums.issued, { value: 200, entered: 1, missing: 2, estimates: 0 }, "B has sold but no complimentary");
    assert.deepEqual(t.sums.checked_in, { value: null, entered: 0, missing: 3, estimates: 0 }, "none entered is not zero");
    assert.deepEqual(t.months.map((x) => [x.month, x.attendance === null ? null : Number(x.attendance)]),
      [["2026-03", 250], ["2026-05", 100]]);
    void r1;

    // "So far": only items up to a date.
    const soFar = await totals(q, ORG.WJS, "2026-01-01", "2026-03-31");
    assert.equal(soFar.activities, 1);
    assert.equal(soFar.sums.attendance.value, 250);
  });
});

test("8, 26. totals only for organizations the person may see", async () => {
  await as(db, "wjsContributor", async (q) => {
    await refused(totals(q, ORG.WJYT, "2026-01-01", "2026-12-31"), /42501|not_allowed/, "other AO");
    await refused(totals(q, ORG.WJS, "2026-12-31", "2026-01-01"), /bad_dates/, "dates backwards");
  });
  await as(db, "board", async (q) => {
    await refused(totals(q, ORG.WJS, "2026-01-01", "2026-12-31"), /42501|not_allowed/, "board");
  });
  await as(db, "staff", async (q) => {
    assert.equal((await totals(q, ORG.WJYT, "2026-01-01", "2026-12-31")).activities, 0, "staff see every organization");
  });
});
