// Task 2.4c acceptance tests: venue setups (docs/tasks/task-2-4c-criteria.md, approved 2026-11-11). Sample values only.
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

// A 2026 calendar year, a venue with two setups, a second venue with one, and the capacity metric.
async function setup(sys) {
  await sys(`insert into reporting_periods (kind, name, starts_on, ends_on)
    values ('calendar_year', '2026', '2026-01-01', '2026-12-31')`);
  const venue = (await sys(`insert into venues (name, capacity) values ('Sample Hall', 300) returning id`)).rows[0].id;
  const other = (await sys(`insert into venues (name, capacity) values ('Sample Pavilion', 80) returning id`)).rows[0].id;
  const add = async (v, name, capacity, usual = false) =>
    (await sys(`insert into venue_setups (venue_id, name, capacity, is_usual) values ($1, $2, $3, $4) returning id`, [v, name, capacity, usual])).rows[0].id;
  const rows = await add(venue, "Concert rows", 220, true);
  const tables = await add(venue, "Banquet tables", 140);
  const lawn = await add(other, "Lawn", 60);
  const capacity = (await sys("select id from metrics where name = 'Venue capacity for the event'")).rows[0].id;
  return { venue, other, rows, tables, lawn, capacity };
}

const addItem = (q, kind, date, name, type, venue, setupId = null) =>
  q("select public.add_program_item($1, $2, $3, $4, $5, $6, null, null, $7) as id", [ORG.WJS, kind, date, name, type, venue, setupId])
    .then((r) => r.rows[0].id);

const update = (q, id, expected, venue, setupId) =>
  q("select public.update_program_item($1, $2, '2026-06-05', 'Sample', 'performance', $3, null, null, null, null, $4) r", [id, expected, venue, setupId]);

const capOf = async (q, id, metric) =>
  (await q("select value::int v, row_version from item_values where item_id = $1 and metric_id = $2", [id, metric])).rows[0];
const version = async (sys, id) => (await sys("select row_version from program_items where id = $1", [id])).rows[0].row_version;

test("1, 2. an administrator adds, edits, and retires a setup; names are unique within a venue only", async () => {
  await as(db, "admin", async (q, sys) => {
    const s = await setup(sys);
    const id = (await q("insert into venue_setups (venue_id, name, capacity, notes, created_by) values ($1, 'Thrust stage', 180, 'Stage extension removes row A', $2) returning id", [s.venue, PERSON.admin])).rows[0].id;
    await q("update venue_setups set capacity = 175 where id = $1", [id]);
    await refused(q("insert into venue_setups (venue_id, name, capacity, created_by) values ($1, ' concert ROWS ', 10, $2)", [s.venue, PERSON.admin]), /23505|duplicate/, "same name, same venue");
    await q("insert into venue_setups (venue_id, name, capacity, created_by) values ($1, 'Concert rows', 50, $2)", [s.other, PERSON.admin]);
    await refused(q("insert into venue_setups (venue_id, name, capacity, created_by) values ($1, 'Negative', -1, $2)", [s.venue, PERSON.admin]), /23514|check/, "negative capacity");
    await refused(q("insert into venue_setups (venue_id, name, capacity, created_by) values ($1, '', 10, $2)", [s.venue, PERSON.admin]), /23514|check/, "empty name");
    await refused(q("insert into venue_setups (venue_id, name, capacity, notes, created_by) values ($1, 'Long', 10, $2, $3)", [s.venue, "x".repeat(501), PERSON.admin]), /23514|check/, "notes over 500");
    await q("update venue_setups set retired_at = now() where id = $1", [id]);
    await refused(q("delete from venue_setups where id = $1", [id]), /42501|permission denied/, "never deleted");
    assert.equal((await q("select count(*)::int n from venue_setups where id = $1", [id])).rows[0].n, 1);
  });
});

test("3. one usual setup per venue; a retired setup is not the usual one", async () => {
  await as(db, "admin", async (q, sys) => {
    const s = await setup(sys);
    await refused(q("update venue_setups set is_usual = true where id = $1", [s.tables]), /23505|duplicate/, "second usual");
    await refused(q("update venue_setups set retired_at = now() where id = $1", [s.rows]), /23514|check/, "retire the usual one without clearing it");
    await q("update venue_setups set is_usual = false where id = $1", [s.rows]);
    await q("update venue_setups set is_usual = true where id = $1", [s.tables]);
  });
});

test("8. only administrators change setups; everyone signed in reads them", async () => {
  await as(db, "wjsLeader", async (q, sys) => {
    const s = await setup(sys);
    for (const who of ["wjsLeader", "wjsContributor", "staff", "board"]) {
      await refused(runAs(db, who, "insert into venue_setups (venue_id, name, capacity, created_by) values ($1, 'Nope', 1, $2)", [s.venue, PERSON[who]]), /42501|row-level security|permission denied/, `${who} insert`);
      const r = await runAs(db, who, "update venue_setups set capacity = 1 where id = $1 returning id", [s.rows]);
      assert.equal(r.rows.length, 0, `${who} update`);
      assert.equal((await runAs(db, who, "select count(*)::int n from venue_setups")).rows[0].n, 3, `${who} reads`);
    }
  });
});

test("4, 5. a new event's capacity fills from the chosen setup, else from the venue's usual capacity", async () => {
  await as(db, "wjsLeader", async (q, sys) => {
    const s = await setup(sys);
    const withSetup = await addItem(q, "event", "2026-06-05", "Gala", "performance", s.venue, s.tables);
    assert.deepEqual(await capOf(q, withSetup, s.capacity), { v: 140, row_version: 1 });
    assert.equal((await q("select setup_id from program_items where id = $1", [withSetup])).rows[0].setup_id, s.tables);
    const without = await addItem(q, "event", "2026-06-06", "Concert", "performance", s.venue);
    assert.deepEqual(await capOf(q, without, s.capacity), { v: 300, row_version: 1 });
    // The capacity can still be changed on the event.
    await q("select public.save_item_value($1, $2, 150, false, null, 1)", [withSetup, s.capacity]);
    assert.equal((await capOf(q, withSetup, s.capacity)).v, 150);
  });
});

test("4, 5. a setup must belong to the event's venue, be active, and only go on events", async () => {
  await as(db, "wjsLeader", async (q, sys) => {
    const s = await setup(sys);
    await refused(addItem(q, "event", "2026-06-07", "Wrong venue", "performance", s.venue, s.lawn), /setup_invalid/, "setup from another venue");
    await refused(addItem(q, "event", "2026-06-08", "No venue", "performance", null, s.rows), /setup_invalid/, "setup with no venue");
    await refused(addItem(q, "rehearsal", "2026-06-09", "Rehearsal", "full_group", s.venue, s.rows), /setup_invalid/, "rehearsal");
    await runAs(db, "admin", "update venue_setups set retired_at = now() where id = $1", [s.tables]);
    await refused(addItem(q, "event", "2026-06-10", "Retired setup", "performance", s.venue, s.tables), /setup_invalid/, "retired setup");
  });
});

test("2, 6. changing or retiring a setup leaves existing events as they are", async () => {
  await as(db, "wjsLeader", async (q, sys) => {
    const s = await setup(sys);
    const id = await addItem(q, "event", "2026-06-05", "Sample", "performance", s.venue, s.tables);
    await runAs(db, "admin", "update venue_setups set capacity = 999 where id = $1", [s.tables]);
    assert.equal((await capOf(q, id, s.capacity)).v, 140, "capacity unchanged");
    await runAs(db, "admin", "update venue_setups set retired_at = now() where id = $1", [s.tables]);
    // The retired setup stays on the event, and the event can still be saved with it.
    const r = await update(q, id, await version(sys, id), s.venue, s.tables);
    assert.ok(r.rows[0].r.row_version > 1);
    assert.equal((await q("select setup_id from program_items where id = $1", [id])).rows[0].setup_id, s.tables);
    assert.equal((await capOf(q, id, s.capacity)).v, 140, "keeping the same setup does not refill");
  });
});

test("7. choosing a different setup refills the capacity, with history; changing only the venue does not", async () => {
  await as(db, "wjsLeader", async (q, sys) => {
    const s = await setup(sys);
    const id = await addItem(q, "event", "2026-06-05", "Sample", "performance", s.venue, s.rows);
    await q("select public.save_item_value($1, $2, 210, false, null, 1)", [id, s.capacity]);
    await update(q, id, await version(sys, id), s.venue, s.tables);
    assert.deepEqual(await capOf(q, id, s.capacity), { v: 140, row_version: 3 });
    const hist = (await q("select h.value::int v from item_value_history h join item_values r on r.id = h.value_id where r.item_id = $1 and r.metric_id = $2 order by h.row_version", [id, s.capacity])).rows.map((x) => x.v);
    assert.deepEqual(hist, [220, 210, 140]);
    const details = (await q("select details ->> 'setup_id' s from program_item_history where item_id = $1 order by row_version", [id])).rows.map((x) => x.s);
    assert.deepEqual(details, [s.rows, s.tables]);
    // Clearing the setup keeps the capacity.
    await update(q, id, await version(sys, id), s.venue, null);
    assert.equal((await capOf(q, id, s.capacity)).v, 140);
    // A different venue alone does not refill; a setup from the old venue is refused for the new one.
    await update(q, id, await version(sys, id), s.other, null);
    assert.equal((await capOf(q, id, s.capacity)).v, 140);
    await refused(update(q, id, await version(sys, id), s.other, s.tables), /setup_invalid/, "old venue's setup");
    await update(q, id, await version(sys, id), s.other, s.lawn);
    assert.equal((await capOf(q, id, s.capacity)).v, 60);
  });
});

test("7. setup changes are kept in the change history with who made them", async () => {
  await as(db, "admin", async (q, sys) => {
    const s = await setup(sys);
    await q("update venue_setups set capacity = 225 where id = $1", [s.rows]);
    const rows = (await sys("select actor_person_id, before ->> 'capacity' b, after ->> 'capacity' a from audit_events where table_name = 'venue_setups' and record_id = $1::text and action = 'update'", [s.rows])).rows;
    assert.deepEqual(rows, [{ actor_person_id: PERSON.admin, b: "220", a: "225" }]);
  });
});
