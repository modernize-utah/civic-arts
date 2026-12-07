// Task 2.4 acceptance tests: events, rehearsals, productions, venues, and their counts.
// Numbers match docs/tasks/task-2-4-criteria.md. All values are made-up samples.
import { test, before } from "node:test";
import assert from "node:assert/strict";
import { createDb, as, runAs, ORG, PERSON } from "./harness.mjs";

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

// A calendar year 2026, a sample venue, and the metric ids.
async function setup(sys) {
  const year = (await sys(`insert into reporting_periods (kind, name, starts_on, ends_on)
    values ('calendar_year', '2026', '2026-01-01', '2026-12-31') returning id`)).rows[0].id;
  const venue = (await sys(`insert into venues (name, city, zip, county, capacity)
    values ('Sample Hall', 'West Jordan', '84084', 'Salt Lake', 300) returning id`)).rows[0].id;
  const m = {};
  for (const [k, name] of Object.entries({
    attendance: "Attendance per event",
    westJordan: "West Jordan residents at the event",
    others: "Non-West Jordan residents at the event",
    capacity: "Venue capacity for the event",
    freeUsed: "Free or discounted tickets used",
    sold: "Tickets sold",
    comp: "Complimentary tickets",
    issued: "Tickets issued",
    checkedIn: "Tickets checked in",
    present: "Participants present at a rehearsal",
    called: "Participants called to a rehearsal",
    enrolled: "Participants enrolled for a rehearsal",
    rate: "Rehearsal participation rate",
    westJordanParticipants: "Participants who live in West Jordan",
  })) m[k] = await metricId(sys, name);
  return { year, venue, m };
}

const addItem = (q, org, kind, date, name, type, { venue = null, other = null, production = null } = {}) =>
  q("select public.add_program_item($1, $2, $3, $4, $5, $6, $7, $8) as id", [org, kind, date, name, type, venue, other, production])
    .then((r) => r.rows[0].id);

const saveCount = (q, item, metric, value, expected = 0, { estimate = false, note = null } = {}) =>
  q("select public.save_item_value($1, $2, $3, $4, $5, $6) as r", [item, metric, value, estimate, note, expected]).then((r) => r.rows[0].r);

const version = async (sys, item) => (await sys("select row_version from program_items where id = $1", [item])).rows[0].row_version;

// 13 (catalog) -----------------------------------------------------------------
test("13. catalog changes: new ticket and rehearsal metrics, versions with the reason", async () => {
  const rows = (await db.query(`select m.name, m.status, m.frequency, m.current_version, v.calculated, v.formula
    from metrics m join metric_versions v on v.metric_id = m.id and v.version = m.current_version
    where m.name in ('Tickets sold', 'Complimentary tickets', 'Tickets issued', 'Tickets checked in',
      'Participants enrolled for a rehearsal', 'Participants called to a rehearsal', 'Participants present at a rehearsal',
      'Rehearsal participation rate', 'Rehearsals held') order by m.name`)).rows;
  assert.equal(rows.length, 9);
  assert.ok(rows.every((r) => r.status === "confirmed"));
  const by = Object.fromEntries(rows.map((r) => [r.name, r]));
  for (const n of ["Tickets sold", "Complimentary tickets", "Tickets issued", "Tickets checked in", "Participants enrolled for a rehearsal"]) {
    assert.equal(by[n].current_version, 1, n);
  }
  for (const n of ["Participants called to a rehearsal", "Participants present at a rehearsal", "Rehearsal participation rate", "Rehearsals held"]) {
    assert.equal(by[n].current_version, 2, n);
  }
  assert.equal(by["Tickets issued"].calculated, true);
  assert.match(by["Rehearsal participation rate"].formula, /called/);
  const old = (await db.query(`select count(*)::int n from metrics where name = 'Participants expected at a rehearsal'`)).rows[0].n;
  assert.equal(old, 0, "renamed");
  const v2 = (await db.query(`select reason, effective_on::text d from metric_versions where version = 2`)).rows;
  assert.equal(v2.length, 4);
  assert.ok(v2.every((v) => /2026-11-06/.test(v.reason) && v.d === "2026-01-01"));
  // Version 1 stays readable.
  const v1 = (await db.query(`select definition from metric_versions v join metrics m on m.id = v.metric_id
    where m.name = 'Participants called to a rehearsal' and v.version = 1`)).rows[0].definition;
  assert.match(v1, /expected or enrolled/);
  assert.equal((await db.query("select count(*)::int n from metrics")).rows[0].n, 59); // 41 after Task 2.4, plus 7 enrollment metrics (Task 2.4b), plus 11 (Task 2.5)
});

// 14: who --------------------------------------------------------------------------
test("14. who may add items and counts: each role in the table, allowed and refused", async () => {
  for (const [who, org, ok] of [
    ["admin", ORG.WJS, true],
    ["wjsLeader", ORG.WJS, true],
    ["wjsContributor", ORG.WJS, true],
    ["staff", ORG.WJS, true],
    ["staff", ORG.WJYT, true],
    ["wjytLeader", ORG.WJYT, true],
    ["wjsLeader", ORG.WJYT, false],
    ["wjsContributor", ORG.WJYT, false],
    ["wjytLeader", ORG.WJS, false],
    ["board", ORG.WJS, false],
    ["former", ORG.WJS, false],
  ]) {
    await as(db, who, async (q, sys) => {
      const s = await setup(sys);
      if (ok) {
        const id = await addItem(q, org, "event", "2026-03-14", "Sample concert", "performance", { venue: s.venue });
        const r = await saveCount(q, id, s.m.attendance, 120);
        assert.equal(r.row_version, 1, `${who} in ${org}`);
        await addItem(q, org, "rehearsal", "2026-03-10", "Sample rehearsal", "full_group");
        const p = await q("select public.add_production($1, 'Sample production') id", [org]);
        assert.ok(p.rows[0].id);
        assert.equal((await q("select * from program_items where organization_id = $1", [org])).rows.length, 2);
      } else {
        await refused(addItem(q, org, "event", "2026-03-14", "Sample concert", "performance"), /42501|not_allowed/, `${who} add in ${org}`);
        await refused(q("select public.add_production($1, 'Sample production')", [org]), /42501|not_allowed/, `${who} production`);
        const id = await runAs(db, "admin", "select public.add_program_item($1, 'event', '2026-03-14', 'Sample concert', 'performance', null, null, null) id", [org]).then((r) => r.rows[0].id);
        await refused(saveCount(q, id, s.m.attendance, 5), /42501|not_allowed/, `${who} count in ${org}`);
        await refused(q("select public.update_program_item($1, 1, '2026-03-15', 'X', 'performance', null, null, null, null, null)", [id]), /42501|not_allowed/, `${who} change`);
        await refused(q("select public.remove_program_item($1, 'x', 1)", [id]), /42501|not_allowed/, `${who} remove`);
        assert.equal((await q("select * from program_items where id = $1", [id])).rows.length, 0, `${who} cannot see`);
      }
    });
  }
});

test("14. nobody sees another organization's items or counts; board and signed-out see nothing", async () => {
  await as(db, "admin", async (q, sys) => {
    const s = await setup(sys);
    const a = await addItem(q, ORG.WJS, "event", "2026-04-01", "Sample WJS event", "performance");
    const b = await addItem(q, ORG.WJYT, "event", "2026-04-01", "Sample WJYT event", "performance");
    await saveCount(q, a, s.m.attendance, 50);
    await saveCount(q, b, s.m.attendance, 60);
    await q("select public.add_production($1, 'Sample show')", [ORG.WJYT]);
    const seen = async (who, table) =>
      (await runAs(db, who, `select organization_id from ${table} order by organization_id`)).rows.map((r) => r.organization_id);
    for (const t of ["program_items", "item_values", "item_value_history", "program_item_history"]) {
      assert.deepEqual(await seen("wjsLeader", t), [ORG.WJS], `wjsLeader ${t}`);
      assert.deepEqual(await seen("wjytLeader", t), [ORG.WJYT], `wjytLeader ${t}`);
      assert.equal((await seen("staff", t)).length, 2, `staff ${t}`);
      assert.deepEqual(await seen("board", t), [], `board ${t}`);
      assert.deepEqual(await seen("former", t), [], `former ${t}`);
    }
    assert.deepEqual(await seen("wjsContributor", "productions"), []);
    assert.deepEqual(await seen("wjytLeader", "productions"), [ORG.WJYT]);
    await refused(runAs(db, "anon", "select * from program_items"), /42501|permission denied/, "signed out");
    await refused(runAs(db, "anon", "select * from venues"), /42501|permission denied/, "signed out venues");
  });
});

test("14. suspended or ended access stops on the next request", async () => {
  await as(db, "wjsContributor", async (q, sys) => {
    const s = await setup(sys);
    const id = await addItem(q, ORG.WJS, "event", "2026-05-01", "Sample", "workshop");
    await sys("update memberships set suspended_at = now() where person_id = $1", [PERSON.wjsContributor]);
    await refused(saveCount(q, id, s.m.attendance, 6), /42501|not_allowed/, "suspended");
    assert.equal((await q("select * from program_items")).rows.length, 0);
    await sys("update memberships set suspended_at = null, ends_on = app.today() - 1 where person_id = $1", [PERSON.wjsContributor]);
    await refused(saveCount(q, id, s.m.attendance, 6), /42501|not_allowed/, "ended");
  });
});

test("14. tables cannot be written directly, only through the functions", async () => {
  await as(db, "admin", async (q, sys) => {
    const s = await setup(sys);
    const id = await addItem(q, ORG.WJS, "event", "2026-05-02", "Sample", "performance");
    const r = await saveCount(q, id, s.m.attendance, 10);
    await refused(q("update program_items set name = 'x' where id = $1", [id]), /42501|permission denied/, "update item");
    await refused(q("delete from program_items where id = $1", [id]), /42501|permission denied/, "delete item");
    await refused(q("update item_values set value = 1 where id = $1", [r.id]), /42501|permission denied/, "update value");
    await refused(q("delete from item_value_history"), /42501|permission denied/, "delete history");
    await refused(q("insert into productions (organization_id, name, created_by) values ($1, 'x', $2)", [ORG.WJS, PERSON.admin]),
      /42501|permission denied/, "production insert");
    await refused(q("delete from venues where id = $1", [s.venue]), /42501|permission denied/, "venue delete");
  });
});

// 2, 9: adding and duplicates ---------------------------------------------------------
test("2, 9. adding needs date, name, and type; duplicates are refused and found", async () => {
  await as(db, "wjsLeader", async (q, sys) => {
    const s = await setup(sys);
    await refused(addItem(q, ORG.WJS, "event", "2026-06-01", "  ", "performance"), /name_required/, "no name");
    await refused(addItem(q, ORG.WJS, "event", "2026-06-01", "Sample", null), /item_kind/, "no type");
    await refused(addItem(q, ORG.WJS, "event", "2026-06-01", "Sample", "full_group"), /item_kind/, "rehearsal kind on an event");
    await refused(addItem(q, ORG.WJS, "rehearsal", "2026-06-01", "Sample", "performance"), /item_kind/, "event type on a rehearsal");
    await refused(addItem(q, ORG.WJS, "event", "2027-06-01", "Sample", "performance"), /no_calendar_year/, "no 2027 period");
    await refused(runAs(db, "admin", "select public.add_program_item($1, 'event', '2026-06-01', 'Sample', 'performance', null, null, null)", [ORG.CASWJ]),
      /items_ao_only/, "CASWJ itself");
    const id = await addItem(q, ORG.WJS, "event", "2026-06-01", "Spring  Concert", "performance");
    await refused(addItem(q, ORG.WJS, "rehearsal", "2026-06-01", "spring concert ", "full_group"), /item_duplicate/, "same day and name");
    const found = await q("select public.find_program_item($1, '2026-06-01', 'SPRING CONCERT') id", [ORG.WJS]);
    assert.equal(found.rows[0].id, id);
    await addItem(q, ORG.WJS, "event", "2026-06-01", "Second sample", "workshop");
    await addItem(q, ORG.WJS, "event", "2026-06-02", "Spring Concert", "performance");
    // Another AO may use the same name and date.
    await runAs(db, "admin", "select public.add_program_item($1, 'event', '2026-06-01', 'Spring Concert', 'performance', null, null, null)", [ORG.WJYT]);
    // Archived years take no new items.
    await sys("update reporting_periods set archived_at = now() where id = $1", [s.year]);
    await refused(addItem(q, ORG.WJS, "event", "2026-07-01", "Later", "performance"), /no_calendar_year/, "archived year");
  });
});

test("12. venues: the event's capacity starts from the venue; retired venues stay but cannot be newly chosen", async () => {
  await as(db, "wjsLeader", async (q, sys) => {
    const s = await setup(sys);
    const id = await addItem(q, ORG.WJS, "event", "2026-06-05", "Sample", "performance", { venue: s.venue });
    const cap = (await q("select value::int v, row_version from item_values where item_id = $1 and metric_id = $2", [id, s.m.capacity])).rows[0];
    assert.deepEqual(cap, { v: 300, row_version: 1 });
    await saveCount(q, id, s.m.capacity, 250, 1);
    const other = await addItem(q, ORG.WJS, "event", "2026-06-06", "Elsewhere", "performance", { other: "Sample Park Pavilion" });
    assert.equal((await q("select venue_other from program_items where id = $1", [other])).rows[0].venue_other, "Sample Park Pavilion");
    await runAs(db, "admin", "update venues set retired_at = now() where id = $1", [s.venue]);
    await refused(addItem(q, ORG.WJS, "event", "2026-06-07", "New", "performance", { venue: s.venue }), /venue_retired/, "retired venue");
    // The existing event keeps it and can still be changed.
    const v = await version(sys, id);
    await q("select public.update_program_item($1, $2, '2026-06-05', 'Sample renamed', 'performance', $3, null, null, true, 'ticketing')", [id, v, s.venue]);
    // An administrator matches "Not listed" to a list venue.
    const v2 = await version(sys, other);
    const venue2 = (await runAs(db, "admin", "insert into venues (name, created_by) values ('Sample Pavilion', $1) returning id", [PERSON.admin])).rows[0].id;
    await runAs(db, "admin", "select public.update_program_item($1, $2, '2026-06-06', 'Elsewhere', 'performance', $3, null, null, null, null)", [other, v2, venue2]);
    assert.deepEqual((await q("select venue_id, venue_other from program_items where id = $1", [other])).rows[0], { venue_id: venue2, venue_other: null });
  });
});

test("12. only administrators change the venue list", async () => {
  await as(db, "wjsLeader", async (q, sys) => {
    const s = await setup(sys);
    for (const who of ["wjsLeader", "wjsContributor", "staff", "board"]) {
      await refused(runAs(db, who, "insert into venues (name, created_by) values ('Nope', $1)", [PERSON[who]]), /42501|row-level security|permission denied/, `${who} insert`);
      const r = await runAs(db, who, "update venues set capacity = 1 where id = $1 returning id", [s.venue]);
      assert.equal(r.rows.length, 0, `${who} update`);
    }
    assert.equal((await q("select count(*)::int n from venues")).rows[0].n, 1, "leaders read the list");
    await runAs(db, "admin", "update venues set capacity = 320 where id = $1", [s.venue]);
    await refused(runAs(db, "admin", "insert into venues (name, zip, created_by) values ('Bad zip', '8408', $1)", [PERSON.admin]), /23514|check/, "zip");
    await refused(runAs(db, "admin", "insert into venues (name, state, created_by) values ('Elsewhere', 'NV', $1)", [PERSON.admin]), /23514|check/, "Utah only");
    await refused(runAs(db, "admin", "insert into venues (name, created_by) values ('sample hall', $1)", [PERSON.admin]), /23505|duplicate/, "duplicate name");
  });
});

// 3: conflicts ------------------------------------------------------------------------
test("3. a count or detail save that names an old version is refused", async () => {
  await as(db, "wjsLeader", async (q, sys) => {
    const s = await setup(sys);
    const id = await addItem(q, ORG.WJS, "event", "2026-07-04", "Sample", "performance");
    const a = await saveCount(q, id, s.m.attendance, 100);
    await saveCount(q, id, s.m.attendance, 110, a.row_version);
    await refused(saveCount(q, id, s.m.attendance, 999, 1), /report_conflict/, "stale count");
    await refused(saveCount(q, id, s.m.attendance, 999, 0), /report_conflict/, "first-save race");
    await q("select public.update_program_item($1, 1, '2026-07-04', 'Renamed', 'performance', null, null, null, null, null)", [id]);
    await refused(q("select public.update_program_item($1, 1, '2026-07-04', 'Other', 'performance', null, null, null, null, null)", [id]),
      /item_conflict/, "stale details");
    await refused(q("select public.set_program_item_cancelled($1, true, 1)", [id]), /item_conflict/, "stale cancel");
    assert.equal((await q("select name from program_items where id = $1", [id])).rows[0].name, "Renamed");
  });
});

// 4, 5, 6: values ----------------------------------------------------------------------
test("4, 5. missing is not zero; count rules", async () => {
  await as(db, "wjsContributor", async (q, sys) => {
    const s = await setup(sys);
    const id = await addItem(q, ORG.WJS, "event", "2026-08-01", "Sample", "performance");
    await saveCount(q, id, s.m.freeUsed, 0);
    const n = await saveCount(q, id, s.m.sold, 5);
    await saveCount(q, id, s.m.sold, null, n.row_version);
    const vals = (await q("select metric_id, value from item_values where item_id = $1", [id])).rows;
    assert.equal(Number(vals.find((v) => v.metric_id === s.m.freeUsed).value), 0);
    assert.equal(vals.find((v) => v.metric_id === s.m.sold).value, null);

    await refused(saveCount(q, id, s.m.attendance, 2.5), /value_whole_number/, "decimals");
    await refused(saveCount(q, id, s.m.attendance, -1), /value_negative/, "negative");
    await saveCount(q, id, s.m.attendance, 100);
    await saveCount(q, id, s.m.westJordan, 60);
    await refused(saveCount(q, id, s.m.others, 41), /residency_over_attendance/, "residency over attendance");
    await saveCount(q, id, s.m.others, 40);
    await refused(saveCount(q, id, s.m.freeUsed, 101, 1), /free_over_attendance/, "free over attendance");
    // Lowering attendance below the residency counts is refused too.
    await refused(saveCount(q, id, s.m.attendance, 90, 1), /residency_over_attendance/, "attendance lowered");
    // Checked in may not exceed issued once sold and complimentary are both entered.
    await saveCount(q, id, s.m.checkedIn, 500);
    await saveCount(q, id, s.m.sold, 80, 2);
    await refused(saveCount(q, id, s.m.comp, 10), /checked_in_over_issued/, "checked in over issued");
    await saveCount(q, id, s.m.checkedIn, 85, 1);
    await saveCount(q, id, s.m.comp, 10);
    // Allowed: attendance above capacity; checked in above attendance.
    await saveCount(q, id, s.m.capacity, 50);
    await saveCount(q, id, s.m.checkedIn, 90, 2);
    // Calculated metrics and the wrong frequency cannot be typed.
    await refused(saveCount(q, id, s.m.issued, 90), /metric_not_entered/, "calculated");
    await refused(saveCount(q, id, s.m.present, 9), /metric_not_entered/, "rehearsal metric on an event");
    await refused(saveCount(q, id, s.m.westJordanParticipants, 9), /metric_not_entered/, "per-period metric on an event");
  });
});

test("2. rehearsal counts: present above called is allowed; event fields are refused", async () => {
  await as(db, "wjytLeader", async (q, sys) => {
    const s = await setup(sys);
    const id = await addItem(q, ORG.WJYT, "rehearsal", "2026-02-10", "Sample tech rehearsal", "tech_dress");
    await saveCount(q, id, s.m.called, 20);
    await saveCount(q, id, s.m.present, 22);
    await saveCount(q, id, s.m.enrolled, 25);
    await refused(saveCount(q, id, s.m.attendance, 22), /metric_not_entered/, "event metric on a rehearsal");
    await refused(saveCount(q, id, s.m.rate, 50), /metric_not_entered/, "rate is calculated");
    await refused(q("select public.update_program_item($1, 1, '2026-02-10', 'X', 'tech_dress', null, null, null, true, null)", [id]),
      /event_only/, "free on a rehearsal");
  });
});

test("6. estimate mark and note up to 500 characters", async () => {
  await as(db, "staff", async (q, sys) => {
    const s = await setup(sys);
    const id = await addItem(q, ORG.WJYT, "event", "2026-09-01", "Sample", "class");
    const r = await saveCount(q, id, s.m.attendance, 30, 0, { estimate: true, note: "  Head count at the door.  " });
    assert.equal(r.is_estimate, true);
    assert.equal(r.note, "Head count at the door.");
    await refused(saveCount(q, id, s.m.attendance, 30, 1, { note: "x".repeat(501) }), /note_too_long/, "long note");
  });
});

// 7, 10: history, cancel, remove --------------------------------------------------------
test("7, 10. history keeps who and when; cancel and restore; remove needs a reason and keeps history", async () => {
  await as(db, "wjsLeader", async (q, sys) => {
    const s = await setup(sys);
    const id = await addItem(q, ORG.WJS, "event", "2026-10-01", "Sample", "performance");
    await saveCount(q, id, s.m.attendance, 10);
    await q("select public.set_program_item_cancelled($1, true, 1)", [id]);
    await refused(saveCount(q, id, s.m.attendance, 11, 1), /item_cancelled/, "count on a cancelled item");
    await q("select public.set_program_item_cancelled($1, false, 2)", [id]);
    await saveCount(q, id, s.m.attendance, 11, 1);
    await refused(q("select public.remove_program_item($1, '  ', 3)", [id]), /reason_required/, "no reason");
    await q("select public.remove_program_item($1, 'Sample: entered twice', 3)", [id]);
    await refused(saveCount(q, id, s.m.attendance, 12, 2), /item_removed/, "count on a removed item");
    const h = (await q("select row_version, action, reason, changed_by from program_item_history where item_id = $1 order by row_version", [id])).rows;
    assert.deepEqual(h.map((x) => x.action), ["added", "cancelled", "restored", "removed"]);
    assert.equal(h[3].reason, "Sample: entered twice");
    assert.ok(h.every((x) => x.changed_by === PERSON.wjsLeader));
    const vh = (await q("select value::int v from item_value_history order by row_version")).rows.map((r) => r.v);
    assert.deepEqual(vh, [10, 11]);
    // Removed items are still in the table (never deleted) and a new one may reuse the name.
    assert.equal((await sys("select count(*)::int n from program_items where id = $1 and removed_at is not null", [id])).rows[0].n, 1);
    await addItem(q, ORG.WJS, "event", "2026-10-01", "Sample", "performance");
    // "Changed by" names include people who changed items, for those who may see them.
    const names = (await q("select id from public.report_people($1)", [ORG.WJS])).rows;
    assert.deepEqual(names, [{ id: PERSON.wjsLeader }]);
    assert.deepEqual((await runAs(db, "wjytLeader", "select id from public.report_people($1)", [ORG.WJS])).rows, []);
  });
});

// 11: lock ---------------------------------------------------------------------------
test("11. the calendar-year report locks its items; administrators reopen", async () => {
  await as(db, "wjsLeader", async (q, sys) => {
    const s = await setup(sys);
    const fy = (await sys(`insert into reporting_periods (kind, name, starts_on, ends_on)
      values ('fiscal_year', 'FY 2026-2027', '2026-07-01', '2027-06-30') returning id`)).rows[0].id;
    const id = await addItem(q, ORG.WJS, "event", "2026-08-15", "Sample", "performance");
    await saveCount(q, id, s.m.attendance, 10);
    // Submitting the fiscal year does not lock items (decision 4).
    await q("select public.submit_report($1, $2)", [ORG.WJS, fy]);
    await saveCount(q, id, s.m.attendance, 11, 1);
    await q("select public.submit_report($1, $2)", [ORG.WJS, s.year]);
    assert.equal((await q("select public.program_item_locked($1) l", [id])).rows[0].l, true);
    for (const who of ["wjsLeader", "wjsContributor", "staff", "admin"]) {
      await refused(runAs(db, who, "select public.save_item_value($1, $2, 12, false, null, 2)", [id, s.m.attendance]), /report_locked/, `${who} count`);
    }
    await refused(addItem(q, ORG.WJS, "event", "2026-09-01", "New", "performance"), /report_locked/, "add in a locked year");
    await refused(q("select public.update_program_item($1, 1, '2026-08-16', 'X', 'performance', null, null, null, null, null)", [id]), /report_locked/, "change");
    await refused(q("select public.remove_program_item($1, 'x', 1)", [id]), /report_locked/, "remove");
    await refused(q("select public.set_program_item_cancelled($1, true, 1)", [id]), /report_locked/, "cancel");
    // Moving an item from an open year into a locked one is refused too.
    await sys(`insert into reporting_periods (kind, name, starts_on, ends_on) values ('calendar_year', '2027', '2027-01-01', '2027-12-31')`);
    const later = await addItem(q, ORG.WJS, "event", "2027-02-01", "Next year", "performance");
    await refused(q("select public.update_program_item($1, 1, '2026-12-01', 'Next year', 'performance', null, null, null, null, null)", [later]),
      /report_locked/, "move into a locked year");
    await runAs(db, "admin", "select public.reopen_report($1, $2, 'Sample: fix a count')", [ORG.WJS, s.year]);
    await saveCount(q, id, s.m.attendance, 12, 2);
  });
});

// 8: version in effect on the item's date ----------------------------------------------
test("8. each count is tied to the version in effect on the item's date", async () => {
  await as(db, "admin", async (q, sys) => {
    const s = await setup(sys);
    await sys(`insert into reporting_periods (kind, name, starts_on, ends_on) values ('calendar_year', '2025', '2025-01-01', '2025-12-31')`);
    const v = async (n) => (await sys("select id from metric_versions where metric_id = $1 and version = $2", [s.m.called, n])).rows[0].id;
    const old = await addItem(q, ORG.WJS, "rehearsal", "2025-12-01", "Sample old rehearsal", "full_group");
    const now = await addItem(q, ORG.WJS, "rehearsal", "2026-01-05", "Sample new rehearsal", "full_group");
    assert.equal((await saveCount(q, old, s.m.called, 10)).metric_version_id, await v(1));
    assert.equal((await saveCount(q, now, s.m.called, 10)).metric_version_id, await v(2));
  });
});

// 5: productions ------------------------------------------------------------------------
test("5. productions: add, rename, remove with a reason; same organization only", async () => {
  await as(db, "wjsContributor", async (q, sys) => {
    await setup(sys);
    const p = (await q("select public.add_production($1, 'Sample Spring Concert') id", [ORG.WJS])).rows[0].id;
    await refused(q("select public.add_production($1, ' sample spring concert')", [ORG.WJS]), /production_duplicate/, "duplicate");
    const id = await addItem(q, ORG.WJS, "rehearsal", "2026-03-01", "Sample sectional", "sectional", { production: p });
    await q("select public.rename_production($1, 'Sample Spring Concert 2026')", [p]);
    const other = (await runAs(db, "admin", "select public.add_production($1, 'Sample WJYT show') id", [ORG.WJYT])).rows[0].id;
    await refused(addItem(q, ORG.WJS, "event", "2026-03-02", "Mixed", "performance", { production: other }), /production_org|42501/, "other AO's production");
    await refused(q("select public.remove_production($1, '')", [p]), /reason_required/, "no reason");
    await q("select public.remove_production($1, 'Sample: merged')", [p]);
    await refused(addItem(q, ORG.WJS, "event", "2026-03-03", "New", "performance", { production: p }), /production_org/, "removed production");
    // The rehearsal keeps its link.
    assert.equal((await q("select production_id from program_items where id = $1", [id])).rows[0].production_id, p);
    await refused(runAs(db, "admin", "select public.add_production($1, 'CASWJ show')", [ORG.CASWJ]), /items_ao_only/, "CASWJ itself");
  });
});

// 15: counts only ------------------------------------------------------------------------
test("15. counts only: no column names or describes a person", async () => {
  const cols = (await db.query(`select table_name, column_name from information_schema.columns
    where table_schema = 'public' and table_name in ('program_items', 'program_item_history', 'item_values',
      'item_value_history', 'productions', 'venues') order by 1, 2`)).rows;
  for (const c of cols) {
    if (c.column_name === "name" && ["program_items", "productions", "venues"].includes(c.table_name)) continue;
    assert.ok(!/name|birth|age|grade|school|email|phone|guardian/.test(c.column_name), `${c.table_name}.${c.column_name}`);
  }
});

// 16: the per-period screen is unchanged -------------------------------------------------
test("16. save_report_value still refuses per-event and per-rehearsal metrics", async () => {
  await as(db, "admin", async (q, sys) => {
    const s = await setup(sys);
    for (const m of [s.m.attendance, s.m.sold, s.m.called]) {
      await refused(q("select public.save_report_value($1, $2, $3, null, 1, false, null, 0)", [ORG.WJS, s.year, m]), /metric_not_entered/, "per-item metric");
    }
  });
});
