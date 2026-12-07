// Task 5.1 acceptance tests: board meetings and agendas (docs/tasks/task-5-1-criteria.md, criterion 31). Sample values only.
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

const POS = {
  chair: "00000000-0000-4000-8500-000000000001",
  secretary: "00000000-0000-4000-8500-000000000003",
  treasurer: "00000000-0000-4000-8500-000000000004",
  social: "00000000-0000-4000-8500-000000000006",
  president: "00000000-0000-4000-8500-000000000011",
  vp: "00000000-0000-4000-8500-000000000012",
  member: "00000000-0000-4000-8500-000000000013",
};

const one = async (p) => (await p).rows[0];
const runAsWho = (who, sql, params = []) => runAs(db, who, sql, params);
const today = async (sys) => (await one(sys("select app.today()::text d"))).d;
// Gives `who` a position. Starts 2026-01-01 at CASWJ unless told otherwise.
const seat = (sys, who, pos, { org = ORG.CASWJ, starts = "2026-01-01", ends = null } = {}) =>
  sys(`insert into person_positions (person_id, organization_id, position_id, starts_on, ends_on) values ($1, $2, $3, $4::date, $5::date)`,
    [PERSON[who], org, POS[pos], starts, ends]);
// A standard board: President (board), Secretary (staff), Board Member (wjsLeader). The seed already makes
// Sample Admin the CASWJ Treasurer, also a board seat.
const standardBoard = async (sys) => {
  await seat(sys, "board", "president");
  await seat(sys, "staff", "secretary");
  await seat(sys, "wjsLeader", "member");
};

const addMeeting = (q, title = "Sample board meeting", date = "2026-11-20", start = "19:00") =>
  one(q("select public.save_board_meeting(null, null, $1, $2, $3, 'Sample room', null) id", [title, date, start])).then((r) => r.id);
const addItem = (q, m, title, type = "report", minutes = 10, extra = [null, null, null, null, null]) =>
  one(q("select public.save_agenda_item($1, null, null, $2, $3, null, null, $4, null, $5, $6, $7, $8, $9) id",
    [m, title, type, minutes, ...extra])).then((r) => r.id);
const meetingVersion = async (sys, m) => (await one(sys("select row_version v from board_meetings where id = $1", [m]))).v;
const votes = (map) => JSON.stringify(Object.fromEntries(Object.entries(map).map(([who, v]) => [PERSON[who], v])));
const recordVote = (q, m, version, on, mover, seconder, map, result, motion = "Approve the minutes as written") =>
  q("select public.record_minutes_vote($1, $2, $3, $4, $5, $6, $7::jsonb, $8) id",
    [m, version, on, motion, PERSON[mover], PERSON[seconder], votes(map), result]);

test("1, 2. President, Vice President, and Board Member added; board seats marked; onboarding unchanged", async () => {
  const r = await db.query("select name, board_seat, sees_onboarding from positions order by name");
  const seats = r.rows.filter((p) => p.board_seat).map((p) => p.name).sort();
  assert.deepEqual(seats, ["Board Member", "President", "Secretary", "Treasurer", "Vice President"]);
  const onboarding = r.rows.filter((p) => p.sees_onboarding).map((p) => p.name).sort();
  assert.deepEqual(onboarding, ["Chair", "Vice Chair"]);
});

test("22. officers at CASWJ manage: President, Vice President, Secretary, Treasurer, and administrators", async () => {
  await as(db, "admin", async (q, sys) => {
    await seat(sys, "board", "president");
    await seat(sys, "wjsLeader", "vp");
    await seat(sys, "staff", "secretary");
    await seat(sys, "wjsContributor", "treasurer");
    for (const who of ["admin", "board", "wjsLeader", "staff", "wjsContributor"]) {
      const m = (await runAsWho(who, "select public.save_board_meeting(null, null, 'Officer meeting', '2026-11-20', null, null, null) id")).rows[0].id;
      assert.ok(m, `${who} adds a meeting`);
    }
    assert.equal((await one(sys("select count(*)::int n from permissions where key = 'meetings.manage'"))).n, 0, "no meetings.manage key");
  });
});

test("24, 26. readers: board seats at CASWJ only; others, ended positions, and signed-out visitors see nothing", async () => {
  await as(db, "admin", async (q, sys) => {
    const m = await addMeeting(q);
    await addItem(q, m, "Sample item");
    const t = await today(sys);
    await seat(sys, "wjsLeader", "member"); // Board Member: reads, does not manage
    await seat(sys, "wjytLeader", "chair", { org: ORG.WJYT }); // AO Chair: no seat
    await seat(sys, "wjsContributor", "social"); // CASWJ position without a seat
    await seat(sys, "staff", "member", { starts: "2026-01-01", ends: null });
    await sys("update person_positions set ends_on = $1::date - 1 where person_id = $2", [t, PERSON.staff]); // ended yesterday
    const reads = async (who) => (await runAsWho(who,
      "select (select count(*) from board_meetings)::int a, (select count(*) from board_agenda_items)::int b, (select count(*) from board_meeting_history)::int c")).rows[0];
    assert.deepEqual(await reads("wjsLeader"), { a: 1, b: 0, c: 0 }, "Board Member reads the meeting; the draft agenda and change history stay hidden");
    for (const who of ["wjytLeader", "wjsContributor", "staff", "board", "former"]) {
      assert.deepEqual(await reads(who), { a: 0, b: 0, c: 0 }, `${who} sees nothing`);
    }
    await refused(runAsWho("anon", "select count(*) from board_meetings"), /42501|permission denied/, "signed out");
    for (const who of ["wjsLeader", "wjytLeader", "board"]) {
      await refused(runAsWho(who, "select public.save_board_meeting(null, null, 'X', '2026-11-20', null, null, null)"), /42501|not_allowed/, `${who} cannot add`);
      await refused(runAsWho(who, "select public.save_agenda_item($1, null, null, 'X', 'report', null, null, null, null)", [m]), /42501|not_allowed/, `${who} cannot add items`);
      await refused(runAsWho(who, "update board_meetings set title = 'X' where id = $1", [m]), /42501|permission denied/, `${who} no direct update`);
      await refused(runAsWho(who, "delete from board_meetings where id = $1", [m]), /42501|permission denied/, `${who} no delete`);
    }
    await refused(q("delete from board_agenda_items"), /42501|permission denied/, "never deleted, even by administrators");
  });
});

test("26. a seat holder whose access is revoked loses read access on the next request", async () => {
  await as(db, "admin", async (q, sys) => {
    await addMeeting(q);
    await seat(sys, "board", "member");
    assert.equal((await runAsWho("board", "select count(*)::int n from board_meetings")).rows[0].n, 1);
    await sys("update memberships set suspended_at = now() where person_id = $1", [PERSON.board]);
    assert.equal((await runAsWho("board", "select count(*)::int n from board_meetings")).rows[0].n, 0);
  });
});

test("Review fixes (20261115000003): suspended owner, draft presenter names, removed items, cancelled reopen", async () => {
  await as(db, "admin", async (q, sys) => {
    await seat(sys, "staff", "member");
    const m = await addMeeting(q);
    // Presenter on a draft agenda: hidden from a Board Member until approval; managers see it.
    await q("select public.save_agenda_item($1, null, null, 'Sample report', 'report', $2, null, 10, null)", [m, PERSON.wjytLeader]);
    const names = async (who) => (await runAsWho(who, "select display_name from public.meeting_names($1) order by 1", [m])).rows.map((r) => r.display_name);
    assert.ok(!(await names("staff")).includes("Sample WJYT Leader"), "draft presenter hidden");
    assert.ok((await names("admin")).includes("Sample WJYT Leader"), "managers see it");
    // A removed item cannot carry an action.
    const gone = await addItem(q, m, "Removed item");
    await q("select public.remove_agenda_item($1, 1)", [gone]);
    await refused(q("select public.save_action_item($1, null, null, 'X', null, 'Sample Guest', '2026-12-01', $2)", [m, gone]), /item_not_found/, "removed item");
    // A suspended owner cannot mark their item.
    const mine = (await one(q("select public.save_action_item($1, null, null, 'Sample task', $2, null, '2026-12-01', null) id", [m, PERSON.wjsLeader]))).id;
    await sys("update memberships set suspended_at = now() where person_id = $1", [PERSON.wjsLeader]);
    await refused(runAsWho("wjsLeader", "select public.set_action_done($1, 1, true)", [mine]), /not_allowed/, "suspended owner");
    assert.equal((await runAsWho("wjsLeader", "select count(*)::int n from public.my_board_actions()")).rows[0].n, 0, "suspended owner lists nothing");
    // Approve, cancel, then reopening is refused.
    await q("select public.approve_agenda($1, $2, $3)", [m, await meetingVersion(sys, m), await today(sys)]);
    assert.ok((await names("staff")).includes("Sample WJYT Leader"), "presenter shown once approved");
    await q("select public.set_board_meeting_cancelled($1, $2, true, 'Weather')", [m, await meetingVersion(sys, m)]);
    await refused(q("select public.reopen_agenda($1, $2, 'Fix')", [m, await meetingVersion(sys, m)]), /meeting_cancelled/, "cancelled");
  });
});

test("10, 23. only the President, or an administrator for the President, approves the agenda", async () => {
  await as(db, "admin", async (q, sys) => {
    await seat(sys, "board", "president");
    await seat(sys, "wjsLeader", "vp");
    const t = await today(sys);
    const m = await addMeeting(q, "Sample", t);
    await addItem(q, m, "Report");
    await refused(runAsWho("wjsLeader", "select public.approve_agenda($1, $2, app.today())", [m, await meetingVersion(sys, m)]), /not_allowed/, "Vice President cannot approve");
    await runAsWho("board", "select public.approve_agenda($1, $2, app.today())", [m, await meetingVersion(sys, m)]);
    const row = await one(sys("select agenda_approved_by, agenda_approved_for_president f from board_meetings where id = $1", [m]));
    assert.deepEqual(row, { agenda_approved_by: PERSON.board, f: false });
    // The Vice President reopens (a manager may), the administrator approves for the President.
    await runAsWho("wjsLeader", "select public.reopen_agenda($1, $2, 'Add an item')", [m, await meetingVersion(sys, m)]);
    await q("select public.approve_agenda($1, $2, app.today())", [m, await meetingVersion(sys, m)]);
    const again = await one(sys("select agenda_approved_by, agenda_approved_for_president f from board_meetings where id = $1", [m]));
    assert.deepEqual(again, { agenda_approved_by: PERSON.admin, f: true });
    const log = (await q("select action, details->>'for_president' fp from board_meeting_history where meeting_id = $1 and action like 'agenda_%' order by changed_at", [m])).rows;
    assert.deepEqual(log, [{ action: "agenda_approved", fp: "false" }, { action: "agenda_reopened", fp: null }, { action: "agenda_approved", fp: "true" }]);
  });
});

test("10. agenda approval date: today or earlier, and no later than the meeting date; locks the agenda", async () => {
  await as(db, "admin", async (q, sys) => {
    const m = await addMeeting(q, "Sample", "2026-11-01");
    await refused(q("select public.approve_agenda($1, $2, app.today())", [m, await meetingVersion(sys, m)]), /agenda_empty/, "empty agenda");
    const item = await addItem(q, m, "Report");
    await refused(q("select public.add_meeting_document($1, null, 'Doc', 'http://example.com/a')", [m]), /url_invalid/, "https only");
    const doc = (await one(q("select public.add_meeting_document($1, $2, 'Sample budget', 'https://example.com/budget') id", [m, item]))).id;
    await refused(q("select public.approve_agenda($1, $2, '2026-11-02')", [m, await meetingVersion(sys, m)]), /agenda_date_invalid/, "after the meeting");
    await refused(q("select public.approve_agenda($1, $2, app.today() + 1)", [m, await meetingVersion(sys, m)]), /agenda_date_invalid/, "future");
    await refused(q("select public.approve_agenda($1, 0, '2026-10-30')", [m]), /conflict/, "stale");
    await q("select public.approve_agenda($1, $2, '2026-10-30')", [m, await meetingVersion(sys, m)]);
    await refused(addItem(q, m, "Late item"), /agenda_locked/, "locked items");
    await refused(q("select public.remove_meeting_document($1)", [doc]), /agenda_locked/, "locked documents");
    await refused(q("select public.save_board_meeting($1, $2, 'Sample', '2026-11-02', null, null, null)", [m, await meetingVersion(sys, m)]), /agenda_locked/, "date fixed");
    await refused(q("select public.reopen_agenda($1, $2, '  ')", [m, await meetingVersion(sys, m)]), /reason_required/, "reason");
    await q("select public.reopen_agenda($1, $2, 'Item added at the President''s request')", [m, await meetingVersion(sys, m)]);
    await addItem(q, m, "Late item");
    await seat(sys, "board", "member");
    const hist = (await runAsWho("board", "select action, note from board_meeting_history where meeting_id = $1 and action like 'agenda_%' order by changed_at", [m])).rows;
    assert.deepEqual(hist.map((h) => h.action), ["agenda_approved", "agenda_reopened"], "19. a seat holder reads the approval history");
    assert.equal(hist[1].note, "Item added at the President's request");
  });
});

test("19, 24. Board Members see an agenda and its documents only once approved; only approval history", async () => {
  await as(db, "admin", async (q, sys) => {
    await seat(sys, "wjsLeader", "member");
    await seat(sys, "staff", "secretary");
    const m = await addMeeting(q, "Sample", "2026-11-01");
    const item = await addItem(q, m, "Report");
    await q("select public.add_meeting_document($1, $2, 'Sample budget', 'https://example.com/budget')", [m, item]);
    const view = async (who) => (await runAsWho(who, `select (select count(*) from board_agenda_items)::int items,
      (select count(*) from board_meeting_documents)::int docs, (select array_agg(action order by changed_at) from board_meeting_history) hist`)).rows[0];
    assert.deepEqual(await view("wjsLeader"), { items: 0, docs: 0, hist: null }, "draft agenda hidden from a Board Member");
    assert.deepEqual((await view("staff")).items, 1, "the Secretary (a manager) sees the draft");
    await q("select public.approve_agenda($1, $2, '2026-10-30')", [m, await meetingVersion(sys, m)]);
    assert.deepEqual(await view("wjsLeader"), { items: 1, docs: 1, hist: ["agenda_approved"] }, "visible once approved; approval history only");
    await q("select public.reopen_agenda($1, $2, 'Add an item')", [m, await meetingVersion(sys, m)]);
    assert.deepEqual(await view("wjsLeader"), { items: 0, docs: 0, hist: ["agenda_approved", "agenda_reopened"] }, "hidden again when reopened");
  });
});

test("12. the roll call lists exactly the people holding a board seat on the vote date", async () => {
  await as(db, "admin", async (q, sys) => {
    await standardBoard(sys);
    const t = await today(sys);
    await seat(sys, "wjsContributor", "member", { ends: "2026-06-30" }); // ended before the vote date
    await seat(sys, "wjytLeader", "social"); // CASWJ position without a seat
    await seat(sys, "former", "chair", { org: ORG.WJS }); // AO Chair
    const call = (await q("select display_name from public.board_roll_call($1::date)", [t])).rows.map((r) => r.display_name);
    assert.deepEqual(call, ["Sample Admin", "Sample Board Reviewer", "Sample Staff", "Sample WJS Leader"]);
    const earlier = (await q("select display_name from public.board_roll_call('2026-03-01'::date)")).rows.map((r) => r.display_name);
    assert.deepEqual(earlier, ["Sample Admin", "Sample Board Reviewer", "Sample Staff", "Sample WJS Contributor", "Sample WJS Leader"], "seat holders on that date");
    assert.equal((await runAsWho("wjsLeader", "select count(*)::int n from public.board_roll_call($1::date)", [t])).rows[0].n, 0, "managers only");
  });
});

test("11 to 14. minutes vote: checks the roll call; Failed keeps a draft; Passed approves and locks; reopen keeps the approved version", async () => {
  await as(db, "admin", async (q, sys) => {
    await standardBoard(sys);
    const t = await today(sys);
    const m = await addMeeting(q, "Sample", "2026-11-01");
    assert.equal((await one(q("select public.save_minutes($1, 0, 'Draft one') v", [m]))).v, 1);
    await refused(q("select public.save_minutes($1, 0, 'Stale')", [m]), /conflict/, "stale minutes");
    await q("select public.save_minutes($1, 1, 'Draft two')", [m]);
    assert.equal((await runAsWho("wjsLeader", "select count(*)::int n from board_minutes_versions")).rows[0].n, 0, "8. drafts hidden from readers");

    const all3 = { admin: "yes", board: "yes", staff: "yes", wjsLeader: "absent" };
    await refused(recordVote(q, m, 2, "2026-10-31", "board", "staff", all3, "passed"), /vote_date_invalid/, "before the meeting");
    await refused(recordVote(q, m, 2, t, "board", "staff", { admin: "yes", board: "yes", staff: "yes" }, "passed"), /roll_call_mismatch/, "missing member");
    await refused(recordVote(q, m, 2, t, "board", "staff", { ...all3, wjytLeader: "yes" }, "passed"), /roll_call_mismatch/, "extra person");
    await refused(recordVote(q, m, 2, t, "board", "staff", { ...all3, board: "maybe" }, "passed"), /votes_invalid/, "vote value");
    await refused(recordVote(q, m, 2, t, "wjytLeader", "staff", all3, "passed"), /mover_invalid/, "mover holds no seat");
    await refused(recordVote(q, m, 2, t, "board", "board", all3, "passed"), /mover_invalid/, "mover and seconder are different people");
    await refused(recordVote(q, m, 2, t, "board", "staff", all3, "carried"), /result_required/, "result");
    await refused(recordVote(q, m, 2, t, "board", "staff", all3, "passed", "  "), /motion_required/, "motion");
    await refused(recordVote(q, m, 1, t, "board", "staff", all3, "passed"), /conflict/, "only the latest version");
    await refused(runAsWho("wjsLeader", "select public.record_minutes_vote($1, 2, app.today(), 'X', $2, $3, $4::jsonb, 'passed')",
      [m, PERSON.board, PERSON.staff, votes(all3)]), /not_allowed/, "readers cannot record a vote");

    // Failed: kept in history; the minutes stay a draft.
    await recordVote(q, m, 2, t, "board", "staff", { admin: "absent", board: "no", staff: "yes", wjsLeader: "no" }, "failed");
    assert.equal((await one(q("select minutes_approved a from board_meetings where id = $1", [m]))).a, false);
    assert.equal((await runAsWho("wjsLeader", "select count(*)::int n from board_minutes_versions")).rows[0].n, 0, "still a draft");
    assert.equal((await runAsWho("wjsLeader", "select count(*)::int n from board_minutes_votes where result = 'failed'")).rows[0].n, 1, "readers see recorded votes");
    await q("select public.save_minutes($1, 2, 'Draft three')", [m]);

    // Passed: approves and locks version 3.
    await recordVote(q, m, 3, t, "staff", "wjsLeader", { admin: "yes", board: "yes", staff: "yes", wjsLeader: "abstain" }, "passed");
    await refused(q("select public.save_minutes($1, 3, 'Change')", [m]), /minutes_locked/, "locked");
    await refused(recordVote(q, m, 3, t, "board", "staff", all3, "passed"), /minutes_locked/, "one passed vote");
    const seen = (await runAsWho("wjsLeader", "select version, body, approved_on::text = $1 today from board_minutes_versions", [t])).rows;
    assert.deepEqual(seen, [{ version: 3, body: "Draft three", today: true }], "14. readers see the approved version");
    const tally = (await runAsWho("wjsLeader", `select vm.vote, count(*)::int n from board_minutes_vote_members vm
      join board_minutes_votes v on v.id = vm.vote_id where v.result = 'passed' group by vm.vote order by vm.vote`)).rows;
    assert.deepEqual(tally, [{ vote: "abstain", n: 1 }, { vote: "yes", n: 3 }]);
    const hist = (await q("select details from board_meeting_history where meeting_id = $1 and action = 'vote_recorded' order by changed_at", [m])).rows;
    assert.deepEqual(hist.map((h) => [h.details.result, h.details.counts]), [
      ["failed", { yes: 1, no: 2, abstain: 0, absent: 1 }],
      ["passed", { yes: 3, no: 0, abstain: 1, absent: 0 }],
    ]);

    // Reopen: the approved version and its vote stay readable; the next save is a new draft.
    await q("select public.reopen_minutes($1, 3, 'Correct a name')", [m]);
    await refused(recordVote(q, m, 3, t, "board", "staff", all3, "passed"), /minutes_unchanged/, "no second approval without a new version");
    await q("select public.save_minutes($1, 3, 'Draft four')", [m]);
    const after = (await runAsWho("wjsLeader", "select version from board_minutes_versions")).rows.map((r) => r.version);
    assert.deepEqual(after, [3], "the approved version stays readable; the new draft does not show");
    const versions = (await q("select version, saved_by from board_minutes_versions where meeting_id = $1 order by version", [m])).rows;
    assert.deepEqual(versions.map((r) => r.version), [1, 2, 3, 4]);
    assert.ok(versions.every((r) => r.saved_by === PERSON.admin), "18. attributed");
    const saved = (await q("select details from board_meeting_history where action = 'minutes_saved'")).rows;
    assert.ok(saved.every((h) => !("body" in h.details)), "no minutes text in history");
  });
});

test("5 to 7, 18. items are ordered, moved, changed with row versions, removed not deleted, and logged", async () => {
  await as(db, "admin", async (q) => {
    const m = await addMeeting(q);
    const a = await addItem(q, m, "Call to order", "discussion", 5);
    const b = await addItem(q, m, "Budget", "decision", 20);
    const c = await addItem(q, m, "Consent items", "consent", null);
    await q("select public.move_agenda_item($1, 1, true)", [c]);
    await refused(q("select public.move_agenda_item($1, 1, true)", [c]), /conflict/, "stale move");
    const order = (await q("select title from board_agenda_items where meeting_id = $1 and removed_at is null order by position", [m])).rows.map((r) => r.title);
    assert.deepEqual(order, ["Call to order", "Consent items", "Budget"]);
    await q("select public.move_agenda_item($1, 1, true)", [a]); // already first: no change
    const v = (await one(q("select row_version v from board_agenda_items where id = $1", [b]))).v;
    await q("select public.save_agenda_item($1, $2, $3, 'Budget 2027', 'decision', $4, null, 25, 'Sample details')", [m, b, v, PERSON.staff]);
    await refused(q("select public.save_agenda_item($1, $2, $3, 'Stale', 'decision', null, null, 25, null)", [m, b, v]), /conflict/, "stale save");
    await refused(q("select public.save_agenda_item($1, null, null, 'X', 'vote', null, null, null, null)", [m]), /item_type_invalid/, "type");
    await refused(q("select public.save_agenda_item($1, null, null, 'X', 'report', null, null, 0, null)", [m]), /item_minutes_invalid/, "minutes");
    await refused(q("select public.save_agenda_item($1, null, null, 'X', 'report', $2, null, null, null)", [m, PERSON.former]), /person_invalid/, "presenter without access");
    const cv = (await one(q("select row_version v from board_agenda_items where id = $1", [c]))).v;
    await q("select public.remove_agenda_item($1, $2)", [c, cv]);
    assert.equal((await one(q("select removed_at is not null removed from board_agenda_items where id = $1", [c]))).removed, true);
    const changed = await one(q("select updated_by, created_by from board_agenda_items where id = $1", [b]));
    assert.deepEqual(changed, { updated_by: PERSON.admin, created_by: PERSON.admin });
    const log = (await q("select action from board_meeting_history where meeting_id = $1 order by changed_at", [m])).rows.map((r) => r.action);
    assert.deepEqual(log, ["created", "item_added", "item_added", "item_added", "item_moved", "item_changed", "item_removed"]);
    const audit = await one(q("select count(*)::int n from audit_events where table_name = 'board_agenda_items'"));
    assert.ok(audit.n >= 5, "audit trigger records item rows");
  });
});

test("8. sources: report sections for managers; feedback for administrators only; only a reference kept", async () => {
  await as(db, "admin", async (q, sys) => {
    await sys("insert into report_years (year) values (2026) on conflict do nothing");
    const fb = (await one(sys("insert into feedback (submitted_by, directed_to, body) values ($1, 'board', 'Sample private text') returning id", [PERSON.wjsLeader]))).id;
    const m = await addMeeting(q);
    const s = await addItem(q, m, "WJS 2026 reflection", "report", 10, ["report_section", ORG.WJS, 2026, "reflection", null]);
    const row = await one(q("select source_kind, source_org_id, source_section from board_agenda_items where id = $1", [s]));
    assert.deepEqual(row, { source_kind: "report_section", source_org_id: ORG.WJS, source_section: "reflection" });
    await refused(addItem(q, m, "X", "report", 10, ["report_section", ORG.WJS, 2026, "nonsense", null]), /source_invalid/, "unknown section");
    await refused(addItem(q, m, "X", "report", 10, ["report_section", ORG.CASWJ, 2026, "reflection", null]), /source_invalid/, "not an AO");
    assert.ok(await addItem(q, m, "Board feedback", "discussion", 10, ["feedback", null, null, null, fb]));
    const cols = (await sys("select column_name from information_schema.columns where table_name = 'board_agenda_items'")).rows.map((r) => r.column_name);
    assert.ok(!cols.includes("body"), "no feedback text column");
    // The Secretary (a manager, not an administrator) cannot use feedback.
    await seat(sys, "staff", "secretary");
    await refused(runAsWho("staff", "select public.save_agenda_item($1, null, null, 'X', 'report', null, null, null, null, 'feedback', null, null, null, $2)", [m, fb]), /not_allowed/, "feedback source for admins only");
    assert.ok((await runAsWho("staff", "select public.save_agenda_item($1, null, null, 'Y', 'report', null, null, null, null, 'report_section', $2, 2026, 'reflection', null) id", [m, ORG.WJS])).rows[0].id);
  });
});

test("15 to 17, 25. action items: account holders or typed names; owners see and complete only their own", async () => {
  await as(db, "admin", async (q) => {
    const m = await addMeeting(q);
    // wjsLeader holds no board seat: an owner without a seat.
    const mine = (await one(q("select public.save_action_item($1, null, null, 'Send the sample report', $2, null, '2026-12-01', null) id", [m, PERSON.wjsLeader]))).id;
    await q("select public.save_action_item($1, null, null, 'Someone else''s task', $2, null, '2026-12-01', null)", [m, PERSON.staff]);
    const typed = (await one(q("select public.save_action_item($1, null, null, 'Book the hall', null, 'Sample Guest', '2026-12-01', null) id", [m]))).id;
    await refused(q("select public.save_action_item($1, null, null, 'X', $2, null, '2026-12-01', null)", [m, PERSON.former]), /person_invalid/, "owner without access");
    await refused(q("select public.save_action_item($1, null, null, 'X', $2, 'Also a name', '2026-12-01', null)", [m, PERSON.staff]), /owner_required/, "not both");
    await refused(q("select public.save_action_item($1, null, null, 'X', null, '  ', '2026-12-01', null)", [m]), /owner_required/, "an owner");
    await refused(q("select public.save_action_item($1, null, null, 'X', $2, null, null, null)", [m, PERSON.staff]), /due_required/, "due date");
    const list = (await runAsWho("wjsLeader", "select title, meeting_title from public.my_board_actions()")).rows;
    assert.deepEqual(list, [{ title: "Send the sample report", meeting_title: "Sample board meeting" }]);
    const everyone = (await q("select count(*)::int n from board_action_items a where a.owner_name is not null and a.id in (select id from public.my_board_actions())")).rows[0].n;
    assert.equal(everyone, 0, "17. typed-name items are never in my_board_actions()");
    assert.equal((await runAsWho("wjsLeader", "select count(*)::int n from board_action_items")).rows[0].n, 0, "no table read");
    await runAsWho("wjsLeader", "select public.set_action_done($1, 1, true)", [mine]);
    const done = await one(q("select done_by, row_version from board_action_items where id = $1", [mine]));
    assert.deepEqual(done, { done_by: PERSON.wjsLeader, row_version: 2 });
    const other = (await one(q("select id from board_action_items where owner_id = $1", [PERSON.staff]))).id;
    await refused(runAsWho("wjsLeader", "select public.set_action_done($1, 1, true)", [other]), /not_allowed/, "not the owner");
    await refused(runAsWho("wjsLeader", "select public.set_action_done($1, 1, true)", [typed]), /not_allowed/, "typed-name items: managers only");
    await refused(runAsWho("wjsLeader", "select public.save_action_item($1, null, null, 'X', $2, null, '2026-12-01', null)", [m, PERSON.wjsLeader]), /not_allowed/, "owners do not add");
    await q("select public.set_action_done($1, 1, true)", [typed]);
    const log = (await q("select action, changed_by from board_meeting_history where action like 'action_%' order by changed_at")).rows;
    assert.deepEqual(log.map((r) => r.action), ["action_added", "action_added", "action_added", "action_done", "action_done"]);
    assert.equal(log[3].changed_by, PERSON.wjsLeader);
  });
});

test("3. cancel needs a reason, blocks changes, and can be restored", async () => {
  await as(db, "admin", async (q) => {
    const m = await addMeeting(q);
    await refused(q("select public.set_board_meeting_cancelled($1, 1, true, null)", [m]), /reason_required/, "reason");
    await q("select public.set_board_meeting_cancelled($1, 1, true, 'Weather')", [m]);
    await refused(addItem(q, m, "X"), /meeting_cancelled/, "cancelled");
    await q("select public.set_board_meeting_cancelled($1, 2, false, null)", [m]);
    await addItem(q, m, "X");
  });
});

test("28, 31. every board table has the View-as guard and row-level security; no clash with the old agenda builder", async () => {
  const r = await db.query(`select c.relname, c.relrowsecurity rls,
      exists (select 1 from pg_trigger t where t.tgrelid = c.oid and t.tgname = 'zz_view_as_guard') guard
    from pg_class c join pg_namespace n on n.oid = c.relnamespace
    where n.nspname = 'public' and c.relkind = 'r' and c.relname = any (array['board_meetings', 'board_agenda_items',
      'board_meeting_documents', 'board_minutes_versions', 'board_minutes_votes', 'board_minutes_vote_members',
      'board_action_items', 'board_meeting_history'])`);
  assert.equal(r.rows.length, 8);
  assert.ok(r.rows.every((x) => x.rls && x.guard));
  const old = ["agendas", "agenda_sections", "agenda_items", "templates", "template_sections", "template_items", "goals",
    "event_tasks", "events", "performances", "settings", "template_tasks"];
  const clash = await db.query("select relname from pg_class c join pg_namespace n on n.oid = c.relnamespace where n.nspname = 'public' and relname = any ($1)", [old]);
  assert.deepEqual(clash.rows, [], "no table named like the old agenda builder's");
});

test("my_meeting_access tells the menu and pages what each person may do", async () => {
  await as(db, "admin", async (q, sys) => {
    await seat(sys, "board", "president");
    await seat(sys, "staff", "secretary");
    await seat(sys, "wjsLeader", "member");
    const get = async (who) => (await runAsWho(who, "select public.my_meeting_access() a")).rows[0].a;
    const access = (reads, manages, approves, forPresident, feedback) =>
      ({ reads, manages, approves_agenda: approves, for_president: forPresident, feedback_source: feedback });
    assert.deepEqual(await get("admin"), access(true, true, true, true, true));
    assert.deepEqual(await get("board"), access(true, true, true, false, false));
    assert.deepEqual(await get("staff"), access(true, true, false, false, false));
    assert.deepEqual(await get("wjsLeader"), access(true, false, false, false, false));
    assert.deepEqual(await get("wjytLeader"), access(false, false, false, false, false));
  });
});

test("meeting_names gives readers the names on that meeting only", async () => {
  await as(db, "admin", async (q, sys) => {
    await seat(sys, "board", "member");
    const m = await addMeeting(q);
    await q("select public.save_action_item($1, null, null, 'Sample task', $2, null, '2026-12-01', null)", [m, PERSON.wjsLeader]);
    const names = (await runAsWho("board", "select display_name from public.meeting_names($1) order by 1", [m])).rows.map((r) => r.display_name);
    assert.deepEqual(names, ["Sample Admin", "Sample WJS Leader"]);
    assert.equal((await runAsWho("staff", "select count(*)::int n from public.meeting_names($1)", [m])).rows[0].n, 0);
  });
});
