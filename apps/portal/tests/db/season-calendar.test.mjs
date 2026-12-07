// Step 14 acceptance tests: the season calendar (docs/tasks/task-14-calendar-criteria.md, approved 2026-11-17).
// Sample values only.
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

const add = (q, org, name, start, end = null, status = "tentative", partner = null, venue = null) =>
  q("select public.add_season_event($1, $2, $3, $4, null, $5, $6, null, null, null, $7) id",
    [org, partner, name, venue, start, end, status]).then((r) => r.rows[0].id);
const row = async (sys, id) => (await sys("select * from season_events where id = $1", [id])).rows[0];
const update = (q, id, expected, org, name, start, end = null) =>
  q("select public.update_season_event($1, $2, $3, null, $4, null, null, $5, $6, null, null, null) r",
    [id, expected, org, name, start, end]).then((r) => r.rows[0].r);

test("B.7 week numbers: Sunday to Saturday, week 1 contains January 1 (2027 sheet dates)", async () => {
  const wk = async (d) => (await db.query("select app.portal_week($1::date) w", [d])).rows[0].w;
  assert.equal(await wk("2027-01-01"), 1); // Friday
  assert.equal(await wk("2027-01-02"), 1); // Saturday
  assert.equal(await wk("2027-01-03"), 2); // Sunday
  assert.equal(await wk("2027-01-15"), 3); // sheet says 2
  assert.equal(await wk("2027-11-14"), 47); // Sunday; sheet says 45
  assert.equal(await wk("2027-12-19"), 52); // Sunday; sheet says 50
  assert.equal(await wk("2027-05-22"), 21);
  assert.equal(await wk("2026-01-01"), 1); // Thursday
  assert.equal(await wk("2026-12-31"), 53);
});

test("A.1 who sees the calendar: administrators, staff, AO leaders; not contributors, board, or ended members", async () => {
  await as(db, "admin", async (q, sys) => {
    await add(q, ORG.WJS, "Sample Concert", "2027-02-27", null, "confirmed");
    const see = async (who) => (await runAs(db, who, "select count(*)::int n from season_events")).rows[0].n;
    assert.equal(await see("admin"), 1);
    assert.equal(await see("staff"), 1);
    assert.equal(await see("wjsLeader"), 1);
    assert.equal(await see("wjytLeader"), 1, "AO leaders see every AO's events (combined view)");
    assert.equal(await see("wjsContributor"), 0);
    assert.equal(await see("board"), 0);
    assert.equal(await see("former"), 0, "an ended membership loses access");
    assert.equal((await runAs(db, "wjsContributor", "select app.can_see_calendar() v")).rows[0].v, false);
    assert.equal((await runAs(db, "staff", "select app.can_see_calendar() v")).rows[0].v, true);
  });
});

test("B.6 an AO leader proposes Tentative events for their own AO only and cannot confirm", async () => {
  await as(db, "wjsLeader", async (q, sys) => {
    const id = await add(q, ORG.WJS, "Sample Pops", "2027-06-05", null, "confirmed");
    assert.equal((await row(sys, id)).status, "tentative", "always Tentative from an AO leader");
    await refused(add(q, ORG.WJYT, "Other AO", "2027-06-05"), /42501|not_allowed/, "another AO");
    await refused(add(q, ORG.CASWJ, "CASWJ event", "2027-06-05"), /42501|not_allowed/, "CASWJ");
    await refused(q("select public.set_season_event_status($1, 'confirmed', 1)", [id]), /42501|not_allowed/, "confirm");
    await refused(q("select public.set_season_event_status($1, 'cancelled', 1)", [id]), /42501|not_allowed/, "cancel");
    await refused(q("select public.remove_season_event($1, 'wrong', 1)", [id]), /42501|not_allowed/, "remove");
    await refused(q("insert into season_events (organization_id, name, start_date, end_date, created_by, updated_by) values ($1, 'x', '2027-01-01', '2027-01-01', $2, $2)", [ORG.WJS, PERSON.wjsLeader]), /42501|permission denied/, "no direct writes");
    // Cannot move their event into another AO.
    await refused(update(q, id, 1, ORG.WJYT, "Sample Pops", "2027-06-05"), /42501|not_allowed/, "move to other AO");
  });
});

test("B.6 changing a Confirmed event sets it back to Tentative and flags it; another AO's event is refused", async () => {
  await as(db, "admin", async (q, sys) => {
    const wjs = await add(q, ORG.WJS, "Sample Masterworks", "2027-05-29", null, "confirmed");
    const wjyt = await add(q, ORG.WJYT, "Sample Spring Show", "2027-04-08", "2027-05-01", "confirmed");
    const r = (await runAs(db, "wjsLeader", "select public.update_season_event($1, 1, $2, null, 'Sample Masterworks', null, null, '2027-05-30', null, null, null, null) r", [wjs, ORG.WJS])).rows[0].r;
    assert.equal(r.status, "tentative");
    const after = await row(sys, wjs);
    assert.equal(after.changed_after_confirm, true);
    const h = (await sys("select action, reason from season_event_history where event_id = $1 order by row_version", [wjs])).rows;
    assert.deepEqual(h.map((x) => x.action), ["added", "changed"]);
    assert.equal(h[1].reason, "Changed after confirming");
    await refused(runAs(db, "wjsLeader", "select public.update_season_event($1, 1, $2, null, 'X', null, null, '2027-04-08', null, null, null, null)", [wjyt, ORG.WJYT]), /42501|not_allowed/, "another AO's event");
    // Administrator confirms again: flag cleared.
    await q("select public.set_season_event_status($1, 'confirmed', 2)", [wjs]);
    assert.equal((await row(sys, wjs)).changed_after_confirm, false);
    assert.equal((await row(sys, wjs)).status, "confirmed");
    // Stale version refused.
    await refused(q("select public.set_season_event_status($1, 'cancelled', 1)", [wjs]), /event_conflict/, "stale version");
  });
});

test("B.6 a revoked AO leader loses propose access", async () => {
  await as(db, "admin", async (q, sys) => {
    await sys("update memberships set ends_on = '2026-01-02' where person_id = $1", [PERSON.wjsLeader]);
    await refused(runAs(db, "wjsLeader", "select public.add_season_event($1, null, 'X', null, null, '2027-01-01', null, null, null, null, 'tentative')", [ORG.WJS]), /42501|not_allowed/, "ended membership");
  });
});

test("B.1, B.2 fields, duplicates, cancel, remove with reason, never deleted", async () => {
  await as(db, "admin", async (q, sys) => {
    const id = await add(q, ORG.WJS, "Sample  Concert", "2027-02-27");
    assert.equal((await row(sys, id)).name, "Sample Concert");
    assert.equal((await row(sys, id)).start_week, 9);
    await refused(add(q, ORG.WJS, " sample concert ", "2027-02-27"), /event_duplicate/, "duplicate");
    await add(q, ORG.WJS, "Sample Concert", "2027-03-06");
    await refused(add(q, ORG.WJS, "Backwards", "2027-03-06", "2027-03-01"), /end_before_start/, "end before start");
    await refused(add(q, ORG.WJS, "", "2027-03-06"), /name_required/, "name");
    await refused(add(q, ORG.WJS, "x".repeat(121), "2027-03-06"), /name_too_long/, "long name");
    await refused(add(q, null, "No owner", "2027-03-06"), /owner_required/, "owner");
    await refused(q("select public.add_season_event($1, null, 'Long notes', null, null, '2027-03-06', null, null, null, $2, 'tentative')", [ORG.WJS, "x".repeat(1001)]), /notes_too_long/, "notes");
    await refused(q("select public.add_season_event($1, null, 'Times', null, null, '2027-03-06', null, null, '19:00', null, 'tentative')", [ORG.WJS]), /times_invalid/, "end time without start");
    await refused(q("select public.add_season_event($1, null, 'Times', null, null, '2027-03-06', null, '19:00', '18:00', null, 'tentative')", [ORG.WJS]), /times_invalid/, "end before start time");
    await q("select public.set_season_event_status($1, 'cancelled', 1)", [id]);
    await refused(q("select public.remove_season_event($1, '  ', 2)", [id]), /reason_required/, "reason");
    await q("select public.remove_season_event($1, 'Entered twice', 2)", [id]);
    await refused(q("delete from season_events where id = $1", [id]), /42501|permission denied/, "never deleted");
    const h = (await sys("select action, reason from season_event_history where event_id = $1 order by row_version", [id])).rows;
    assert.deepEqual(h.map((x) => x.action), ["added", "cancelled", "removed"]);
    assert.equal(h[2].reason, "Entered twice");
    // A removed row frees its key: the same event can be added again.
    await add(q, ORG.WJS, "Sample Concert", "2027-02-27");
  });
});

test("Partners: administrators keep the list; partner events are administrator-only", async () => {
  await as(db, "admin", async (q, sys) => {
    const p = (await q("insert into calendar_partners (name, short_name, created_by) values ('Sample Quartet', 'SQ', $1) returning id", [PERSON.admin])).rows[0].id;
    const id = await add(q, null, "Sample Quartet concert", "2027-02-06", null, "tentative", p);
    await refused(add(q, null, "sample quartet CONCERT", "2027-02-06", null, "tentative", p), /event_duplicate/, "partner duplicate");
    await refused(add(q, ORG.WJS, "Both", "2027-02-06", null, "tentative", p), /owner_required/, "both owners");
    await refused(runAs(db, "wjsLeader", "insert into calendar_partners (name, short_name, created_by) values ('X', 'X', $1)", [PERSON.wjsLeader]), /42501|row-level security/, "leader adds partner");
    await refused(runAs(db, "wjsLeader", "select public.add_season_event(null, $1, 'X', null, null, '2027-01-01', null, null, null, null, 'tentative')", [p]), /42501|not_allowed/, "leader partner event");
    await refused(runAs(db, "wjsLeader", "select public.update_season_event($1, 1, $2, null, 'X', null, null, '2027-02-06', null, null, null, null)", [id, ORG.WJS]), /42501|not_allowed/, "leader takes a partner event");
    await q("update calendar_partners set retired_at = now() where id = $1", [p]);
    await refused(add(q, null, "After retiring", "2027-03-06", null, "tentative", p), /partner_retired/, "retired partner");
  });
});

test("C import: all or nothing, duplicates skipped (in the portal and within the file), recorded, dismissed", async () => {
  await as(db, "admin", async (q, sys) => {
    await add(q, ORG.WJS, "Sample Showcase", "2027-02-27", null, "confirmed");
    const rows = [
      { row: 2, organization_id: ORG.WJS, name: "Sample Showcase", start_date: "2027-02-27", end_date: "2027-02-27", status: "confirmed" },
      { row: 3, organization_id: ORG.WJYT, name: "Sample Spring Show", start_date: "2027-04-08", end_date: "2027-05-01", status: "confirmed", notes: "City Event 4/21/2027" },
      { row: 4, organization_id: ORG.WJYT, name: "Sample Spring Show", start_date: "2027-04-08", end_date: "2027-05-01", status: "confirmed" },
      { row: 5, organization_id: ORG.CASWJ, name: "Sample Holiday Concert", start_date: "2027-12-04", end_date: "2027-12-04", status: "tentative", notes: "12/11 is an option" },
    ];
    const failed = [{ row: 6, reason: "unknown_venue" }];
    const r = (await q("select public.import_season_events('sample.csv', $1::jsonb, $2::jsonb) r", [JSON.stringify(rows), JSON.stringify(failed)])).rows[0].r;
    assert.deepEqual({ ...r, id: undefined }, { id: undefined, added: 2, skipped: 2, failed: 1 });
    const imp = (await sys("select * from season_event_imports where id = $1", [r.id])).rows[0];
    assert.equal(imp.rows_added, 2);
    assert.equal(imp.problems.length, 3);
    const h = (await sys("select count(*)::int n from season_event_history h join season_events e on e.id = h.event_id where e.import_id = $1 and h.action = 'imported'", [r.id])).rows[0].n;
    assert.equal(h, 2);
    // Importing the same file again adds nothing.
    const again = (await q("select public.import_season_events('sample.csv', $1::jsonb, '[]'::jsonb) r", [JSON.stringify(rows)])).rows[0].r;
    assert.equal(again.added, 0);
    assert.equal(again.skipped, 4);
    // A bad row refuses the whole import.
    const before = (await sys("select count(*)::int n from season_events")).rows[0].n;
    await refused(q("select public.import_season_events('bad.csv', $1::jsonb, '[]'::jsonb)", [JSON.stringify([
      { row: 2, organization_id: ORG.WJS, name: "Good", start_date: "2027-01-01", end_date: "2027-01-01", status: "confirmed" },
      { row: 3, organization_id: ORG.WJS, name: "Bad", start_date: "2027-01-05", end_date: "2027-01-01", status: "confirmed" },
    ])]), /import_row_3_end_before_start/, "bad row");
    assert.equal((await sys("select count(*)::int n from season_events")).rows[0].n, before);
    await q("select public.dismiss_season_import($1)", [r.id]);
    assert.ok((await sys("select dismissed_at from season_event_imports where id = $1", [r.id])).rows[0].dismissed_at);
    await refused(runAs(db, "wjsLeader", "select public.import_season_events('x.csv', '[]'::jsonb, '[]'::jsonb)"), /42501|not_allowed/, "leader imports");
    assert.equal((await runAs(db, "wjsLeader", "select count(*)::int n from season_event_imports")).rows[0].n, 0, "imports are administrator-only");
  });
});

test("D sync records: administrator-only, one row per target, a problem keeps the Google ID, retry updates", async () => {
  await as(db, "admin", async (q, sys) => {
    const id = await add(q, ORG.WJS, "Sample Concert", "2027-02-27", null, "confirmed");
    const rec = (target, gid, ver, problem = null, cancelled = false) =>
      q("select public.record_season_sync($1, $2, 'test@group.calendar.google.com', $3, $4, $5, $6)", [id, target, gid, ver, cancelled, problem]);
    await rec("caswj", "g1", 1);
    await rec("caswj", null, null, "Google said: forbidden");
    let s = (await sys("select * from season_event_sync where event_id = $1 and target = 'caswj'", [id])).rows[0];
    assert.equal(s.google_event_id, "g1");
    assert.equal(s.sent_version, 1);
    assert.equal(s.last_problem, "Google said: forbidden");
    await rec("caswj", "g1", 2);
    s = (await sys("select * from season_event_sync where event_id = $1", [id])).rows;
    assert.equal(s.length, 1, "retry updates the same record");
    assert.equal(s[0].last_problem, null);
    await refused(rec("other", "g", 1), /target_invalid/, "target");
    await refused(runAs(db, "wjsLeader", "select public.record_season_sync($1, 'caswj', 'x', 'g', 1, false, null)", [id]), /42501|not_allowed/, "leader writes sync");
    assert.equal((await runAs(db, "wjsLeader", "select count(*)::int n from season_event_sync")).rows[0].n, 0, "sync records are administrator-only");
    assert.equal((await runAs(db, "staff", "select count(*)::int n from season_event_sync")).rows[0].n, 0);
  });
});

test("B.5 settings: one row, Paused, https only; administrators change them; calendar viewers read them", async () => {
  await as(db, "admin", async (q, sys) => {
    const s = (await sys("select * from calendar_settings")).rows;
    assert.equal(s.length, 1);
    assert.equal(s[0].google_sync_on, false, "starts Paused");
    await refused(q("update calendar_settings set marketing_planner_url = 'http://example.com', updated_by = $1", [PERSON.admin]), /23514|check/, "http refused");
    await q("update calendar_settings set marketing_planner_url = 'https://example.com/plan', updated_by = $1", [PERSON.admin]);
    assert.equal((await runAs(db, "wjsLeader", "select marketing_planner_url u from calendar_settings")).rows[0].u, "https://example.com/plan");
    const n = (await runAs(db, "wjsLeader", "update calendar_settings set google_sync_on = true, updated_by = $1 returning id", [PERSON.wjsLeader])).rows.length;
    assert.equal(n, 0, "leader cannot change settings");
    assert.equal((await runAs(db, "wjsContributor", "select count(*)::int n from calendar_settings")).rows[0].n, 0);
    await sys("insert into venues (name) values ('Sample Hall')");
    await refused(q("update venues set google_calendar_id = 'has space' where name = 'Sample Hall'"), /23514|check/, "venue calendar id");
  });
});

test("History names: only for people who see the calendar", async () => {
  await as(db, "admin", async (q) => {
    const id = await add(q, ORG.WJS, "Sample Concert", "2027-02-27");
    assert.equal((await runAs(db, "wjytLeader", "select count(*)::int n from public.season_event_people($1)", [id])).rows[0].n, 1);
    assert.equal((await runAs(db, "wjsContributor", "select count(*)::int n from public.season_event_people($1)", [id])).rows[0].n, 0);
  });
});
