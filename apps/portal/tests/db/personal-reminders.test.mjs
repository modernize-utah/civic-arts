// Email reminders Part 2, personal reminders (docs/tasks/task-email-reminders-criteria.md, criteria 26 to 45,
// approved 2026-11-16). Sample values only. Dates are fixed by replacing app.today() inside each rolled-back transaction.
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

const setToday = (sys, d) =>
  sys(`create or replace function app.today() returns date language sql stable set search_path = '' as $$ select date '${d}' $$`);

const DEC = (org = ORG.WJS) => JSON.stringify({ org, year: 2026, month: 12 });

// Reminder emails On and a run key. Returns the key.
async function switchOn(sys, { on = true, personal = true } = {}) {
  const v = (await sys("select row_version from reminder_settings")).rows[0].row_version;
  await runAs(db, "admin", "select public.save_reminder_settings($1, $2)", [JSON.stringify({ emails_on: on, personal_on: personal }), v]);
  return (await runAs(db, "admin", "select public.new_reminder_run_key() k")).rows[0].k;
}

const add = (who, kind, ref, start, freq = "once", note = null) =>
  runAs(db, who, "select public.add_personal_reminder($1, $2::jsonb, $3::date, $4, $5) id", [kind, ref, start, freq, note]).then((r) => r.rows[0].id);
const claim = async (key) => (await runAs(db, "anon", "select public.reminder_run_claim($1) j", [key])).rows.map((r) => r.j);
const personal = (lines) => lines.filter((l) => l.reminder_type === "personal");
const addAction = async (sys, owner = "wjsLeader") => {
  const m = (await sys(`insert into board_meetings (title, meeting_on, created_by, updated_by) values ('Sample meeting', '2026-11-20', $1, $1) returning id`, [PERSON.admin])).rows[0].id;
  return (await sys(`insert into board_action_items (meeting_id, title, owner_id, due_on, created_by, updated_by)
                      values ($1, 'Sample task', $2, '2027-01-20', $3, $3) returning id`, [m, PERSON[owner], PERSON.admin])).rows[0].id;
};

const mine = async (who) => (await runAs(db, who, "select * from public.my_personal_reminders()")).rows;

test("27, 32. the picker lists only open items the person can see; a hidden item is refused", async () => {
  await as(db, "wjsLeader", async (q, sys) => {
    await setToday(sys, "2027-01-06");
    const items = (await q("select * from public.my_reminder_items()")).rows;
    const checkins = items.filter((i) => i.kind === "checkin");
    assert.ok(checkins.some((i) => i.ao === "WJS" && i.title === "Monthly check-in for December 2026"), "own AO check-in listed");
    assert.ok(!checkins.some((i) => i.ao === "WJYT"), "another AO's check-in not listed");
    await refused(add("wjsLeader", "checkin", DEC(ORG.WJYT), "2027-01-10"), /not_visible/, "another AO");
    await refused(add("wjsLeader", "action", JSON.stringify({ id: "00000000-0000-4000-8000-0000000000ff" }), "2027-01-10"), /not_visible/, "unknown action item");
    await refused(add("wjsLeader", "nonsense", "{}", "2027-01-10"), /bad_value/, "unknown kind");
    // A submitted check-in is no longer open.
    await sys(`insert into monthly_checkins (organization_id, year, month, locked, submitted_by, submitted_at, created_by)
               values ($1, 2026, 12, true, $2, now(), $2)`, [ORG.WJS, PERSON.wjsLeader]);
    const after = (await q("select * from public.my_reminder_items()")).rows;
    assert.ok(!after.some((i) => i.kind === "checkin" && i.title === "Monthly check-in for December 2026"), "submitted not listed");
  });
});

test("27. own board action items are listed; someone else's are not", async () => {
  await as(db, "wjsLeader", async (q, sys) => {
    await setToday(sys, "2027-01-06");
    const a = await addAction(sys);
    const items = (await q("select * from public.my_reminder_items()")).rows.filter((i) => i.kind === "action");
    assert.equal(items.length, 1);
    assert.equal(items[0].ao, "CASWJ");
    assert.equal(items[0].path, "/meetings#my-actions");
    await refused(add("wjsContributor", "action", JSON.stringify({ id: a }), "2027-01-10"), /not_visible/, "not the owner");
    const id = await add("wjsLeader", "action", JSON.stringify({ id: a }), "2027-01-10");
    assert.ok(id);
  });
});

test("28, 29. dates, frequency, the 200-character note and the cap of 20 active reminders", async () => {
  await as(db, "wjsLeader", async (q, sys) => {
    await setToday(sys, "2027-01-06");
    await refused(add("wjsLeader", "checkin", DEC(), "2027-01-05"), /bad_value/, "a past date");
    await refused(add("wjsLeader", "checkin", DEC(), "2027-01-10", "hourly"), /bad_value/, "unknown frequency");
    await refused(add("wjsLeader", "checkin", DEC(), "2027-01-10", "once", "x".repeat(201)), /note_too_long/, "201 characters");
    await add("wjsLeader", "checkin", DEC(), "2027-01-10", "once", "x".repeat(200));
    for (let i = 1; i < 20; i++) await add("wjsLeader", "checkin", DEC(), "2027-01-10", "daily");
    await refused(add("wjsLeader", "checkin", DEC(), "2027-01-10"), /too_many/, "the 21st");
    // Removing one makes room again.
    const one = (await mine("wjsLeader"))[0];
    await q("select public.remove_personal_reminder($1, $2)", [one.id, one.row_version]);
    await add("wjsLeader", "checkin", DEC(), "2027-01-10");
  });
});

test("28, 30, 32. only the owner reads, changes or removes; administrators and signed-out callers are refused", async () => {
  await as(db, "wjsLeader", async (q, sys) => {
    await setToday(sys, "2027-01-06");
    const id = await add("wjsLeader", "checkin", DEC(), "2027-01-10", "weekly", "Bring the sample numbers");
    assert.equal((await mine("wjsLeader")).length, 1);
    for (const who of ["admin", "wjsContributor", "staff", "board"]) {
      assert.equal((await runAs(db, who, "select count(*)::int n from personal_reminders")).rows[0].n, 0, `${who} reads table`);
      assert.equal((await mine(who)).length, 0, `${who} reads list`);
      await refused(runAs(db, who, "select public.change_personal_reminder($1, 1, '2027-01-11', 'once', null)", [id]), /not_found/, `${who} change`);
      await refused(runAs(db, who, "select public.remove_personal_reminder($1, 1)", [id]), /not_found/, `${who} remove`);
      await refused(runAs(db, who, "update personal_reminders set note = 'x'"), /42501|permission denied/, `${who} direct update`);
    }
    await refused(runAs(db, "anon", "select count(*) from personal_reminders"), /42501|permission denied/, "signed out");
    await refused(runAs(db, "anon", "select public.add_personal_reminder('checkin', $1::jsonb, '2027-01-10', 'once', null)", [DEC()]), /42501|permission denied|not_allowed/, "signed out add");
    // The owner changes it; a stale page is a conflict.
    const r = (await mine("wjsLeader"))[0];
    await q("select public.change_personal_reminder($1, $2, '2027-01-12', 'daily', 'New note')", [id, r.row_version]);
    await refused(q("select public.change_personal_reminder($1, $2, '2027-01-12', 'daily', 'Again')", [id, r.row_version]), /conflict/, "stale");
    const after = (await mine("wjsLeader"))[0];
    assert.equal(after.frequency, "daily");
    assert.equal(after.note, "New note");
    await q("select public.remove_personal_reminder($1, $2)", [id, after.row_version]);
    assert.equal((await mine("wjsLeader")).length, 0, "removed reminders are not listed");
  });
});

test("35, 39, 33. once, daily and weekly on the right Utah days; one email per item per day with both notes; no note in the log", async () => {
  await as(db, "admin", async (q, sys) => {
    await setToday(sys, "2026-12-28"); // a Monday
    const key = await switchOn(sys);
    const action = await addAction(sys);
    await add("wjsLeader", "action", JSON.stringify({ id: action }), "2026-12-28", "weekly");
    let lines = personal(await claim(key));
    assert.equal(lines.length, 1, "weekly starts on its date");
    assert.deepEqual(lines[0].notes, []);
    assert.equal(lines[0].details.ao, "CASWJ");
    assert.deepEqual(personal(await claim(key)), [], "a second run the same day adds nothing");
    await setToday(sys, "2026-12-30");
    assert.deepEqual(personal(await claim(key)), [], "not on other weekdays");

    await setToday(sys, "2027-01-04"); // the next Monday, across the new year
    lines = personal(await claim(key));
    assert.equal(lines.length, 1, "weekly across the new year");
    await add("wjsLeader", "checkin", DEC(), "2027-01-06", "once", "First note");
    await add("wjsLeader", "checkin", DEC(), "2027-01-06", "daily", "Second note");

    await setToday(sys, "2027-01-06");
    lines = personal(await claim(key));
    assert.equal(lines.length, 1, "two reminders on one item make one email");
    assert.equal(lines[0].name, "Sample WJS Leader");
    assert.equal(lines[0].details.title, "Monthly check-in for December 2026");
    assert.deepEqual([...lines[0].notes].sort(), ["First note", "Second note"]);
    const stored = (await q("select note, details from reminder_log where id = $1", [lines[0].log_id])).rows[0];
    assert.equal(stored.note, null, "the note is not stored in the log");
    assert.ok(!JSON.stringify(stored.details).includes("note"), "nor in its details");

    await setToday(sys, "2027-01-07");
    lines = personal(await claim(key));
    assert.equal(lines.length, 1, "daily continues");
    assert.deepEqual(lines[0].notes, ["Second note"], "the once reminder is finished");

    await setToday(sys, "2027-01-11");
    lines = personal(await claim(key));
    assert.equal(lines.length, 2, "weekly action item and daily check-in");
    const statuses = (await mine("wjsLeader")).map((r) => `${r.kind}:${r.frequency}:${r.status}`).sort();
    assert.deepEqual(statuses, ["action:weekly:active", "checkin:daily:active", "checkin:once:sent"]);
  });
});

test("36. a missed run: a once reminder goes up to 7 days late then shows Missed; daily and weekly send no backlog", async () => {
  await as(db, "admin", async (q, sys) => {
    await setToday(sys, "2027-01-04");
    const key = await switchOn(sys);
    await add("wjsLeader", "checkin", DEC(), "2027-01-04", "once", "Late one");
    await add("wjytLeader", "checkin", DEC(ORG.WJYT), "2027-01-04", "weekly");
    await add("wjsContributor", "checkin", DEC(), "2027-01-04", "daily");
    await setToday(sys, "2027-01-11"); // 7 days late: the once reminder is still sent
    assert.deepEqual(personal(await claim(key)).map((l) => l.name).sort(), ["Sample WJS Contributor", "Sample WJS Leader", "Sample WJYT Leader"]);
    await setToday(sys, "2027-01-13"); // runs missed on the 12th: daily sends once, weekly waits for the 18th
    assert.deepEqual(personal(await claim(key)).map((l) => l.name), ["Sample WJS Contributor"]);
  });
  await as(db, "admin", async (q, sys) => {
    await setToday(sys, "2027-01-04");
    const key = await switchOn(sys);
    await add("wjytLeader", "checkin", DEC(ORG.WJYT), "2027-01-04", "weekly");
    await setToday(sys, "2027-01-13"); // the 4th and 11th were missed: one email, not two
    assert.equal(personal(await claim(key)).length, 1);
    await setToday(sys, "2027-01-14");
    assert.deepEqual(personal(await claim(key)), []);
    await setToday(sys, "2027-01-18");
    assert.equal(personal(await claim(key)).length, 1, "then on schedule");
  });
  await as(db, "admin", async (q, sys) => {
    await setToday(sys, "2027-01-04");
    const key = await switchOn(sys);
    await add("wjsLeader", "checkin", DEC(), "2027-01-04", "once");
    await setToday(sys, "2027-01-12"); // 8 days late
    assert.deepEqual(personal(await claim(key)), []);
    assert.equal((await mine("wjsLeader"))[0].status, "missed");
  });
});

test("37, 20. lost access pauses the reminder and it restarts when access returns; the run restores the caller", async () => {
  await as(db, "admin", async (q, sys) => {
    await setToday(sys, "2027-01-06");
    const key = await switchOn(sys);
    await add("wjsContributor", "checkin", DEC(), "2027-01-06", "daily", "Private");
    await sys("update memberships set suspended_at = now(), suspension_reason = 'test' where person_id = $1", [PERSON.wjsContributor]);
    assert.deepEqual(personal(await claim(key)), [], "no access, no email");
    assert.equal((await sys("select status from personal_reminders where person_id = $1", [PERSON.wjsContributor])).rows[0].status, "paused");
    assert.equal((await runAs(db, "anon", "select auth.uid() u")).rows[0].u, null, "the caller is restored");
    await sys("update memberships set suspended_at = null, suspension_reason = null where person_id = $1", [PERSON.wjsContributor]);
    await setToday(sys, "2027-01-07");
    const lines = personal(await claim(key));
    assert.equal(lines.length, 1, "restarts by itself");
    assert.equal((await sys("select status from personal_reminders where person_id = $1", [PERSON.wjsContributor])).rows[0].status, "active");
    // A revoked sign-in email also pauses it.
    await sys("update allowed_emails set revoked_at = now() where person_id = $1", [PERSON.wjsContributor]);
    await setToday(sys, "2027-01-08");
    assert.deepEqual(personal(await claim(key)), []);
  });
});

test("38. a done item stops the reminder", async () => {
  await as(db, "admin", async (q, sys) => {
    await setToday(sys, "2027-01-06");
    const key = await switchOn(sys);
    await add("wjsLeader", "checkin", DEC(), "2027-01-06", "daily");
    await sys(`insert into monthly_checkins (organization_id, year, month, locked, submitted_by, submitted_at, created_by)
               values ($1, 2026, 12, true, $2, now(), $2)`, [ORG.WJS, PERSON.wjsLeader]);
    assert.deepEqual(personal(await claim(key)), []);
    assert.equal((await mine("wjsLeader"))[0].status, "done");
  });
});

test("37, 41. the personal switch and Paused log skipped lines and do not use up a once reminder", async () => {
  await as(db, "admin", async (q, sys) => {
    await setToday(sys, "2027-01-06");
    const key = await switchOn(sys, { personal: false });
    await add("wjsLeader", "checkin", DEC(), "2027-01-06", "once");
    assert.deepEqual(personal(await claim(key)), []);
    const skip = (await sys("select status, reason from reminder_log where reminder_type = 'personal'")).rows;
    assert.deepEqual(skip, [{ status: "skipped", reason: "type_off" }]);
    // Switched on the next day: the once reminder still goes (within 7 days), without a second skipped line.
    const v = (await sys("select row_version from reminder_settings")).rows[0].row_version;
    await q("select public.save_reminder_settings($1, $2)", [JSON.stringify({ personal_on: true }), v]);
    await setToday(sys, "2027-01-07");
    assert.equal(personal(await claim(key)).length, 1);
  });
  await as(db, "admin", async (q, sys) => {
    await setToday(sys, "2027-01-06");
    const key = await switchOn(sys, { on: false });
    await add("wjsLeader", "checkin", DEC(), "2027-01-06", "daily");
    assert.deepEqual(personal(await claim(key)), []);
    assert.deepEqual((await sys("select reason from reminder_log where reminder_type = 'personal'")).rows, [{ reason: "paused" }]);
  });
});

test("17. on dev, only the test list is emailed", async () => {
  await as(db, "admin", async (q, sys) => {
    await sys("insert into app.settings (key, value) values ('environment', 'development') on conflict (key) do update set value = 'development'");
    await setToday(sys, "2027-01-06");
    const key = await switchOn(sys);
    const v = (await sys("select row_version from reminder_settings")).rows[0].row_version;
    await q("select public.save_reminder_settings($1, $2)", [JSON.stringify({ dev_test_list: ["sample.wjs.leader@example.com"] }), v]);
    await add("wjsLeader", "checkin", DEC(), "2027-01-06", "once");
    await add("wjsContributor", "checkin", DEC(), "2027-01-06", "once");
    assert.deepEqual(personal(await claim(key)).map((l) => l.name), ["Sample WJS Leader"]);
    assert.equal((await sys("select count(*)::int n from reminder_log where reminder_type = 'personal' and reason = 'dev'")).rows[0].n, 1);
  });
});

test("40. retry re-reads the note from the reminder and is refused once the reminder is removed", async () => {
  await as(db, "admin", async (q, sys) => {
    await setToday(sys, "2027-01-06");
    const key = await switchOn(sys);
    await add("wjsLeader", "checkin", DEC(), "2027-01-06", "daily", "Old note");
    const [line] = personal(await claim(key));
    await runAs(db, "anon", "select public.reminder_run_finish($1, $2, false, 'Mailbox full')", [key, line.log_id]);
    const r = (await mine("wjsLeader"))[0];
    await runAs(db, "wjsLeader", "select public.change_personal_reminder($1, $2, '2027-01-06', 'daily', 'Fresh note')", [r.id, r.row_version]);
    const retry = (await q("select public.retry_reminder($1) j", [line.log_id])).rows[0].j;
    assert.deepEqual(retry.notes, ["Fresh note"]);
    assert.equal(retry.reminder_type, "personal");
    // A second failure, then the person removes it: the retry is refused.
    await q("select public.finish_reminder($1, false, 'Again')", [retry.log_id]);
    const r2 = (await mine("wjsLeader"))[0];
    await runAs(db, "wjsLeader", "select public.remove_personal_reminder($1, $2)", [r2.id, r2.row_version]);
    await setToday(sys, "2027-01-07");
    const [line2] = personal(await claim(key));
    assert.equal(line2, undefined, "removed reminders send nothing");
  });
  await as(db, "admin", async (q, sys) => {
    await setToday(sys, "2027-01-06");
    const key = await switchOn(sys);
    await add("wjsLeader", "checkin", DEC(), "2027-01-06", "daily");
    const [line] = personal(await claim(key));
    await runAs(db, "anon", "select public.reminder_run_finish($1, $2, false, 'Mailbox full')", [key, line.log_id]);
    const r = (await mine("wjsLeader"))[0];
    await runAs(db, "wjsLeader", "select public.remove_personal_reminder($1, $2)", [r.id, r.row_version]);
    await refused(q("select public.retry_reminder($1)", [line.log_id]), /reminder_gone/, "removed since");
  });
});

test("42. personal emails count in the weekly summary's sent and failed", async () => {
  await as(db, "admin", async (q, sys) => {
    await setToday(sys, "2027-01-06");
    const key = await switchOn(sys);
    await add("wjsLeader", "checkin", DEC(), "2027-01-06", "once");
    const [line] = personal(await claim(key));
    await runAs(db, "anon", "select public.reminder_run_finish($1, $2, true, null)", [key, line.log_id]);
    const s = (await sys("select app.reminder_weekly_summary() s")).rows[0].s;
    assert.ok(s.sent >= 1);
    assert.ok(!JSON.stringify(s).includes("note"));
  });
});

test("33. the change history administrators read never holds the note", async () => {
  await as(db, "admin", async (q, sys) => {
    await setToday(sys, "2027-01-06");
    await add("wjsLeader", "checkin", DEC(), "2027-01-06", "daily", "Secret sample note");
    const rows = (await q("select before, after, organization_id from audit_events where table_name = 'personal_reminders'")).rows;
    assert.ok(rows.length >= 1, "history kept");
    assert.ok(rows.every((r) => !JSON.stringify(r).includes("Secret sample note")), "no note in history");
    assert.ok(rows.every((r) => r.organization_id === null), "administrators only");
    const leader = (await runAs(db, "wjsLeader", "select count(*)::int n from audit_events where table_name = 'personal_reminders'")).rows[0].n;
    assert.equal(leader, 0, "AO leaders do not read it");
  });
});

test("37. a person with no linked sign-in account is treated as no access, not an error", async () => {
  await as(db, "admin", async (q, sys) => {
    await setToday(sys, "2027-01-06");
    const key = await switchOn(sys);
    await add("wjsLeader", "checkin", DEC(), "2027-01-06", "daily");
    await sys("update people set auth_user_id = null where id = $1", [PERSON.wjsLeader]);
    assert.deepEqual(personal(await claim(key)), []);
    assert.equal((await sys("select status from personal_reminders")).rows[0].status, "paused");
  });
});

test("27. onboarding items: a Chair sees their AO's checklist items; a Contributor sees none", async () => {
  await as(db, "wjsLeader", async (q, sys) => {
    await setToday(sys, "2027-03-05");
    const chair = (await q("select * from public.my_reminder_items() where kind = 'onboarding'")).rows;
    const visible = (await sys("select count(*)::int n from person_onboarding_items pi join person_onboarding_groups g on g.person_id = pi.person_id join onboarding_groups og on og.id = g.group_id and og.chair_visible where g.organization_id = $1", [ORG.WJS])).rows[0].n;
    assert.ok(visible > 0 && chair.length > 0, "Chair sees open onboarding items");
    assert.ok(chair.some((i) => i.title.endsWith("for Sample WJS Contributor")), "including other people on the checklist");
    assert.ok(chair.every((i) => i.ao === "WJS" && i.path.startsWith("/onboarding?org=")));
    const contributor = (await runAs(db, "wjsContributor", "select * from public.my_reminder_items() where kind = 'onboarding'")).rows;
    assert.equal(contributor.length, 0);
  });
});

test("26, 41. anyone signed in can see whether personal reminder emails are going out, nothing more", async () => {
  await as(db, "admin", async (q, sys) => {
    assert.equal((await runAs(db, "wjsContributor", "select public.personal_reminders_on() x")).rows[0].x, false, "Paused at start");
    await switchOn(sys);
    assert.equal((await runAs(db, "wjsContributor", "select public.personal_reminders_on() x")).rows[0].x, true);
    await switchOn(sys, { personal: false });
    assert.equal((await runAs(db, "wjsContributor", "select public.personal_reminders_on() x")).rows[0].x, false);
    await refused(runAs(db, "anon", "select public.personal_reminders_on()"), /42501|permission denied/, "signed out");
  });
});

// Code review fixes, migration 20261116000006 (Dillon 2026-11-16).
test("40. review fix: a failed one-time reminder can be retried, with its note", async () => {
  await as(db, "admin", async (q, sys) => {
    await setToday(sys, "2027-01-06");
    const key = await switchOn(sys);
    await add("wjsLeader", "checkin", DEC(), "2027-01-06", "once", "Once note");
    const [line] = personal(await claim(key));
    assert.equal((await mine("wjsLeader"))[0].status, "sent");
    await runAs(db, "anon", "select public.reminder_run_finish($1, $2, false, 'Mailbox full')", [key, line.log_id]);
    await setToday(sys, "2027-01-07");
    const retry = (await q("select public.retry_reminder($1) j", [line.log_id])).rows[0].j;
    assert.deepEqual(retry.notes, ["Once note"]);
    // A once reminder sent on another day does not count for this line.
    const r = (await mine("wjsLeader"))[0];
    await runAs(db, "wjsLeader", "select public.remove_personal_reminder($1, $2)", [r.id, r.row_version]);
    await q("select public.finish_reminder($1, false, 'Again')", [retry.log_id]);
    await refused(q("select public.retry_reminder($1)", [retry.log_id]), /already_retried|reminder_gone/, "removed since");
  });
});

test("27. review fix: an onboarding item is listed once when the person is on two Chair-visible checklists", async () => {
  await as(db, "admin", async (q, sys) => {
    await setToday(sys, "2027-03-05");
    const groups = (await sys("select id from onboarding_groups where chair_visible and active order by id limit 1")).rows;
    const item = (await sys("select gi.item_id from onboarding_group_items gi where gi.group_id = $1 limit 1", [groups[0].id])).rows[0].item_id;
    for (const org of [ORG.WJS, ORG.WJYT]) {
      await sys("insert into person_onboarding_groups (person_id, group_id, organization_id) values ($1, $2, $3) on conflict do nothing", [PERSON.board, groups[0].id, org]);
    }
    await sys("insert into person_onboarding_items (person_id, item_id) values ($1, $2) on conflict do nothing", [PERSON.board, item]);
    const items = (await q("select * from public.my_reminder_items() where kind = 'onboarding'")).rows;
    const keys = items.map((i) => i.item_key);
    assert.equal(new Set(keys).size, keys.length, "no item listed twice");
    assert.ok(keys.includes(`onboarding:${PERSON.board}:${item}`), "the item is listed");
  });
});

test("38. review fix: a reminder on last year's annual report section ends as Done when a new report year starts", async () => {
  await as(db, "admin", async (q, sys) => {
    await setToday(sys, "2027-01-06");
    const key = await switchOn(sys);
    await sys("delete from report_years where year > 2026");
    await sys(`insert into report_years (year, opens_at, deadline_at) values (2026, now(), now() + interval '30 days')
               on conflict (year) do update set opens_at = excluded.opens_at, deadline_at = excluded.deadline_at`);
    const ref = JSON.stringify({ org: ORG.WJS, year: 2026, section: "reflection" });
    await add("wjsLeader", "annual", ref, "2027-01-06", "daily");
    assert.equal(personal(await claim(key)).length, 1, "sends while 2026 is current");
    await sys("insert into report_years (year, opens_at, deadline_at) values (2027, now(), now() + interval '30 days')");
    await setToday(sys, "2027-01-07");
    assert.equal(personal(await claim(key)).length, 0, "nothing sent once 2027 starts");
    assert.equal((await mine("wjsLeader"))[0].status, "done");
    assert.equal((await sys("select count(*)::int n from personal_reminders where status in ('active','paused')")).rows[0].n, 0, "frees its place");
    await refused(add("wjsLeader", "annual", ref, "2027-01-07"), /not_visible/, "old year cannot be added");
  });
});
