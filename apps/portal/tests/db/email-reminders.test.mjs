// Email reminders Part 1 acceptance tests (docs/tasks/task-email-reminders-criteria.md, approved 2026-11-15).
// Sample values only. Dates are fixed by replacing app.today() inside each rolled-back transaction.
import { test, before } from "node:test";
import assert from "node:assert/strict";
import { createDb, as, runAs, ORG, PERSON } from "./harness.mjs";

let db;
before(async () => {
  db = await createDb();
});

const ROLE = {
  admin: "00000000-0000-4000-8100-000000000001",
  leader: "00000000-0000-4000-8100-000000000003",
  contributor: "00000000-0000-4000-8100-000000000004",
};
const CHAIR = "00000000-0000-4000-8500-000000000001";
const NOT_ADMIN = ["staff", "wjsLeader", "wjsContributor", "board"];

async function refused(promise, pattern, label) {
  await assert.rejects(promise, (err) => {
    assert.match(`${err.code} ${err.message}`, pattern, `${label}: got ${err.code} ${err.message}`);
    return true;
  }, label);
}

const setToday = (sys, d) =>
  sys(`create or replace function app.today() returns date language sql stable set search_path = '' as $$ select date '${d}' $$`);

// Switch emails on, tick AO leader and Contributor for check-ins, and make a run key. Returns the key.
async function setUp(q, sys, { on = true } = {}) {
  const v = (await sys("select row_version from reminder_settings")).rows[0].row_version;
  await q("select public.save_reminder_settings($1, $2)", [JSON.stringify({ emails_on: on }), v]);
  await q("select public.set_reminder_tick('checkin', $1, null, true)", [ROLE.leader]);
  await q("select public.set_reminder_tick('checkin', $1, null, true)", [ROLE.contributor]);
  return (await q("select public.new_reminder_run_key() k")).rows[0].k;
}

const claim = async (key) => (await runAs(db, "anon", "select public.reminder_run_claim($1) j", [key])).rows.map((r) => r.j);
const names = (lines) => lines.map((l) => l.name).sort();

test("1, 5. only administrators read and change settings and ticks; others are refused even directly", async () => {
  await as(db, "admin", async (q) => {
    await setUp(q, async (s, p) => db.query(s, p));
    for (const who of NOT_ADMIN) {
      assert.equal((await runAs(db, who, "select count(*)::int n from reminder_settings")).rows[0].n, 0, `${who} settings`);
      assert.equal((await runAs(db, who, "select count(*)::int n from reminder_ticks")).rows[0].n, 0, `${who} ticks`);
      await refused(runAs(db, who, "select public.save_reminder_settings('{}', 1)"), /42501|not_allowed/, `${who} save`);
      await refused(runAs(db, who, "select public.set_reminder_tick('checkin', $1, null, true)", [ROLE.leader]), /42501|not_allowed/, `${who} tick`);
      await refused(runAs(db, who, "select public.new_reminder_run_key()"), /42501|not_allowed/, `${who} key`);
      await refused(runAs(db, who, "select public.admin_reminder('checkin', $1, null, false)", [JSON.stringify({ org: ORG.WJS, year: 2026, month: 12 })]), /42501|not_allowed/, `${who} send`);
      await refused(runAs(db, who, "update reminder_settings set emails_on = true"), /42501|permission denied/, `${who} direct update`);
      await refused(runAs(db, who, "insert into reminder_log (person_id, email, reminder_type, item_key, step) values ($1, 'x@example.com', 'checkin', 'x', 'admin')", [PERSON[who]]), /42501|permission denied/, `${who} direct log`);
    }
    await refused(runAs(db, "anon", "select count(*) from reminder_log"), /42501|permission denied/, "signed out reads log");
    await refused(q("delete from reminder_log"), /42501|permission denied/, "admin direct delete");
  });
});

test("1, 2. settings start Paused with no ticks; a change records who, keeps history, and refuses a stale page", async () => {
  await as(db, "admin", async (q, sys) => {
    const s = (await q("select * from reminder_settings")).rows[0];
    assert.equal(s.emails_on, false);
    assert.equal(s.checkin_days_before, 7);
    assert.equal(s.checkin_days_after, 3);
    assert.equal(s.weekly_day, 1);
    assert.equal((await q("select count(*)::int n from reminder_ticks")).rows[0].n, 0);
    const v2 = (await q("select public.save_reminder_settings($1, $2) v", [JSON.stringify({ checkin_days_before: 5, dev_test_list: [" Tester@Example.com "] }), s.row_version])).rows[0].v;
    const after = (await q("select * from reminder_settings")).rows[0];
    assert.equal(after.checkin_days_before, 5);
    assert.deepEqual(after.dev_test_list, ["tester@example.com"]);
    assert.equal(after.updated_by, PERSON.admin);
    await refused(q("select public.save_reminder_settings($1, $2)", [JSON.stringify({ weekly_day: 2 }), s.row_version]), /conflict/, "stale page");
    await refused(q("select public.save_reminder_settings($1, $2)", [JSON.stringify({ checkin_days_after: 99 }), v2]), /bad_value/, "out of range");
    await refused(q("select public.save_reminder_settings($1, $2)", [JSON.stringify({ dev_test_list: ["not an email"] }), v2]), /bad_email/, "bad email");
    const audits = (await sys("select count(*)::int n from audit_events where table_name = 'reminder_settings' and actor_person_id = $1", [PERSON.admin])).rows[0].n;
    assert.ok(audits >= 1);
  });
});

test("5. a tick is kept in history; onboarding ticks go on positions, other types on roles", async () => {
  await as(db, "admin", async (q, sys) => {
    await q("select public.set_reminder_tick('onboarding', null, $1, true)", [CHAIR]);
    await refused(q("select public.set_reminder_tick('onboarding', $1, null, true)", [ROLE.leader]), /bad_value/, "onboarding on a role");
    await refused(q("select public.set_reminder_tick('checkin', null, $1, true)", [CHAIR]), /bad_value/, "check-in on a position");
    await q("select public.set_reminder_tick('annual', $1, null, true)", [ROLE.leader]);
    await q("select public.set_reminder_tick('annual', $1, null, true)", [ROLE.leader]); // twice is fine
    await q("select public.set_reminder_tick('annual', $1, null, false)", [ROLE.leader]);
    assert.equal((await q("select count(*)::int n from reminder_ticks where reminder_type = 'annual'")).rows[0].n, 0);
    const ops = (await sys("select action from audit_events where table_name = 'reminder_ticks' order by occurred_at, action")).rows.map((r) => r.action);
    assert.ok(ops.includes("insert") && ops.includes("delete"), ops.join(","));
  });
});

test("8, 9, 3. the daily run sends each step once, to ticked roles only, and nothing while paused", async () => {
  await as(db, "admin", async (q, sys) => {
    await setToday(sys, "2027-01-06"); // December 2026 check-in is due Wednesday 2027-01-13
    const key = await setUp(q, sys, { on: false });
    assert.deepEqual(await claim(key), [], "paused sends nothing");
    const v = (await sys("select row_version from reminder_settings")).rows[0].row_version;
    await q("select public.save_reminder_settings($1, $2)", [JSON.stringify({ emails_on: true }), v]);

    const first = await claim(key);
    assert.deepEqual(names(first), ["Sample WJS Contributor", "Sample WJS Leader", "Sample WJYT Leader"]);
    assert.ok(first.every((l) => l.step === "due_soon"));
    const wjs = first.find((l) => l.name === "Sample WJS Leader");
    assert.equal(wjs.details.due_on, "2027-01-13", "December into January");
    assert.equal(wjs.details.ao, "WJS");
    assert.equal(wjs.details.title, "Monthly check-in for December 2026");
    assert.match(wjs.details.path, /^\/checkins\?org=.+&month=2026-12$/);
    assert.deepEqual(await claim(key), [], "a second run the same day adds nothing");
    await setToday(sys, "2027-01-08");
    assert.deepEqual(await claim(key), [], "due soon is not sent again on a later day");
    // A timing change does not resend a step already sent (criterion 3).
    const v2 = (await sys("select row_version from reminder_settings")).rows[0].row_version;
    await q("select public.save_reminder_settings($1, $2)", [JSON.stringify({ checkin_days_before: 6 }), v2]);
    assert.deepEqual(await claim(key), []);

    await setToday(sys, "2027-01-13");
    const today = await claim(key);
    assert.equal(today.length, 3);
    assert.ok(today.every((l) => l.step === "due_today"));

    // WJS submits; WJYT does not.
    await sys(`insert into monthly_checkins (organization_id, year, month, locked, submitted_by, submitted_at, created_by)
               values ($1, 2026, 12, true, $2, now(), $2)`, [ORG.WJS, PERSON.wjsLeader]);
    await setToday(sys, "2027-01-16");
    const late = await claim(key);
    assert.deepEqual(names(late), ["Sample WJYT Leader"], "a submitted check-in gets no more emails");
    assert.equal(late[0].step, "overdue");
    const lines = (await sys("select count(*)::int n from reminder_log where person_id = $1", [PERSON.former])).rows[0].n;
    assert.equal(lines, 0, "ended membership gets nothing");
  });
});

test("10. a missed run catches up with only the current step, and never a backlog", async () => {
  await as(db, "admin", async (q, sys) => {
    const key = await setUp(q, sys);
    await setToday(sys, "2027-01-17"); // due + 4: only "overdue" applies
    const lines = await claim(key);
    assert.equal(lines.length, 3);
    assert.ok(lines.every((l) => l.step === "overdue"));
    await setToday(sys, "2027-03-01"); // long past: December's overdue window is closed; January's applies
    const march = await claim(key);
    assert.ok(march.every((l) => !l.details.title.includes("December")), "no December backlog");
  });
});

test("6, 15. revoked email, suspended membership, type off: nothing is sent", async () => {
  await as(db, "admin", async (q, sys) => {
    const key = await setUp(q, sys);
    await setToday(sys, "2027-01-06");
    await sys("update allowed_emails set revoked_at = now() where person_id = $1", [PERSON.wjsContributor]);
    await sys("update memberships set suspended_at = now(), suspension_reason = 'test' where person_id = $1", [PERSON.wjytLeader]);
    assert.deepEqual(names(await claim(key)), ["Sample WJS Leader"]);
  });
  await as(db, "admin", async (q, sys) => {
    const key = await setUp(q, sys);
    await setToday(sys, "2027-01-06");
    const v = (await sys("select row_version from reminder_settings")).rows[0].row_version;
    await q("select public.save_reminder_settings($1, $2)", [JSON.stringify({ checkin_on: false }), v]);
    assert.deepEqual(await claim(key), [], "type off");
  });
});

test("20. the run key is required, and the run cannot be used to read anything else", async () => {
  await as(db, "admin", async (q, sys) => {
    const key = await setUp(q, sys);
    await setToday(sys, "2027-01-06");
    await refused(runAs(db, "anon", "select public.reminder_run_claim($1)", ["x".repeat(64)]), /42501|not_allowed/, "wrong key");
    await refused(runAs(db, "anon", "select public.reminder_run_claim(null)"), /42501|not_allowed/, "no key");
    await refused(runAs(db, "anon", "select public.reminder_run_finish($1, gen_random_uuid(), true, null)", ["y".repeat(64)]), /42501|not_allowed/, "finish wrong key");
    await refused(runAs(db, "anon", "select app.reminder_recipients('checkin', $1)", [ORG.WJS]), /42501|permission denied/, "helper");
    await refused(runAs(db, "anon", "select app.reminder_weekly_summary()"), /42501|permission denied/, "summary");
    await refused(runAs(db, "anon", "select * from app.settings"), /42501|permission denied/, "key hash");
    await refused(runAs(db, "anon", "select * from checkin_answers"), /42501|permission denied/, "answers");
    // A new key replaces the old one.
    const key2 = (await q("select public.new_reminder_run_key() k")).rows[0].k;
    await refused(runAs(db, "anon", "select public.reminder_run_claim($1)", [key]), /not_allowed/, "old key");
    const lines = await claim(key2);
    await runAs(db, "anon", "select public.reminder_run_finish($1, $2, true, null)", [key2, lines[0].log_id]);
    await runAs(db, "anon", "select public.reminder_run_finish($1, $2, false, 'Mailbox full')", [key2, lines[1].log_id]);
    const st = (await sys("select status, reason from reminder_log where id = any($1) order by status", [[lines[0].log_id, lines[1].log_id]])).rows;
    assert.deepEqual(st, [{ status: "failed", reason: "Mailbox full" }, { status: "sent", reason: null }]);
  });
});

test("17. on dev, only the test list is emailed; everyone else is logged as skipped", async () => {
  await as(db, "admin", async (q, sys) => {
    await sys("insert into app.settings (key, value) values ('environment', 'development') on conflict (key) do update set value = 'development'");
    const key = await setUp(q, sys);
    const v = (await sys("select row_version from reminder_settings")).rows[0].row_version;
    await q("select public.save_reminder_settings($1, $2)", [JSON.stringify({ dev_test_list: ["sample.wjs.leader@example.com"] }), v]);
    await setToday(sys, "2027-01-06");
    assert.deepEqual(names(await claim(key)), ["Sample WJS Leader"]);
    const skipped = (await sys("select count(*)::int n from reminder_log where status = 'skipped' and reason = 'dev'")).rows[0].n;
    assert.equal(skipped, 2);
  });
});

test("11, 12. an administrator previews, sends once per person per day, and a second send says who sent it", async () => {
  await as(db, "admin", async (q, sys) => {
    await setUp(q, sys);
    await setToday(sys, "2027-01-10");
    const ref = JSON.stringify({ org: ORG.WJS, year: 2026, month: 12 });
    const preview = (await q("select public.admin_reminder('checkin', $1, 'Please finish', false) j", [ref])).rows[0].j;
    assert.deepEqual(preview.recipients.map((r) => r.name), ["Sample WJS Contributor", "Sample WJS Leader"]);
    assert.ok(preview.recipients.every((r) => r.status === "pending" && r.log_id === null));
    assert.equal((await sys("select count(*)::int n from reminder_log")).rows[0].n, 0, "preview writes nothing");
    await refused(q("select public.admin_reminder('checkin', $1, $2, true)", [ref, "x".repeat(501)]), /note_too_long/, "long note");
    await refused(q("select public.admin_reminder('checkin', $1, null, true)", [JSON.stringify({ org: ORG.CASWJ, year: 2026, month: 12 })]), /not_found/, "not an AO");

    const sent = (await q("select public.admin_reminder('checkin', $1, 'Please finish', true) j", [ref])).rows[0].j;
    assert.ok(sent.recipients.every((r) => r.status === "pending" && r.log_id));
    assert.equal(sent.sender, "Sample Admin");
    for (const r of sent.recipients) await q("select public.finish_reminder($1, true, null)", [r.log_id]);
    const again = (await q("select public.admin_reminder('checkin', $1, null, true) j", [ref])).rows[0].j;
    assert.ok(again.recipients.every((r) => r.status === "already" && r.already_by === "Sample Admin" && r.already_at));
    assert.equal((await sys("select count(*)::int n from reminder_log where step = 'admin'")).rows[0].n, 2);
    // The next Utah day is allowed again.
    await setToday(sys, "2027-01-11");
    const next = (await q("select public.admin_reminder('checkin', $1, null, true) j", [ref])).rows[0].j;
    assert.ok(next.recipients.every((r) => r.status === "pending"));
  });
});

test("12. two administrators at the same moment: the unique rule lets only one line through", async () => {
  await as(db, "admin", async (q, sys) => {
    await setUp(q, sys);
    await sys(`insert into reminder_log (person_id, email, organization_id, reminder_type, item_key, step, sent_by)
               values ($1, 'a@example.com', $2, 'checkin', 'checkin:x', 'admin', $3)`, [PERSON.wjsLeader, ORG.WJS, PERSON.admin]);
    await assert.rejects(sys(`insert into reminder_log (person_id, email, organization_id, reminder_type, item_key, step, sent_by)
               values ($1, 'a@example.com', $2, 'checkin', 'checkin:x', 'admin', $3)`, [PERSON.wjsLeader, ORG.WJS, PERSON.staff]), /duplicate key|unique/);
  });
});

test("16. paused sends are logged as skipped and do not block a later send; a failure is retried once", async () => {
  await as(db, "admin", async (q, sys) => {
    await setUp(q, sys, { on: false });
    const ref = JSON.stringify({ org: ORG.WJYT, year: 2026, month: 12 });
    const paused = (await q("select public.admin_reminder('checkin', $1, null, true) j", [ref])).rows[0].j;
    assert.deepEqual(paused.recipients.map((r) => [r.status, r.reason]), [["skipped", "paused"]]);
    const v = (await sys("select row_version from reminder_settings")).rows[0].row_version;
    await q("select public.save_reminder_settings($1, $2)", [JSON.stringify({ emails_on: true }), v]);
    const sent = (await q("select public.admin_reminder('checkin', $1, null, true) j", [ref])).rows[0].j;
    const id = sent.recipients[0].log_id;
    await refused(q("select public.retry_reminder($1)", [id]), /not_failed/, "retry a pending line too soon");
    await q("select public.finish_reminder($1, false, 'Connection refused')", [id]);
    await refused(q("select public.finish_reminder($1, true, null)", [id]), /not_found/, "finish twice");
    const retry = (await q("select public.retry_reminder($1) j", [id])).rows[0].j;
    assert.equal(retry.status, "pending");
    await refused(q("select public.retry_reminder($1)", [id]), /already_retried/, "second retry");
    await q("select public.finish_reminder($1, false, 'Still refused')", [retry.log_id]);
    await refused(q("select public.retry_reminder($1)", [retry.log_id]), /already_retried/, "retry of a retry");
  });
});

test("16. each person reads only their own log lines", async () => {
  await as(db, "admin", async (q, sys) => {
    const key = await setUp(q, sys);
    await setToday(sys, "2027-01-06");
    await claim(key);
    assert.equal((await q("select count(*)::int n from reminder_log")).rows[0].n, 3, "administrator reads all");
    const own = (await runAs(db, "wjsLeader", "select distinct person_id from reminder_log")).rows;
    assert.deepEqual(own.map((r) => r.person_id), [PERSON.wjsLeader]);
    assert.equal((await runAs(db, "board", "select count(*)::int n from reminder_log")).rows[0].n, 0);
  });
});

test("13. the weekly summary goes on the set day to ticked administrators only, with counts and no answers", async () => {
  await as(db, "admin", async (q, sys) => {
    const key = await setUp(q, sys);
    await q("select public.set_reminder_tick('weekly', $1, null, true)", [ROLE.admin]);
    await q("select public.set_reminder_tick('weekly', $1, null, true)", [ROLE.leader]); // not administrators: nothing
    await setToday(sys, "2027-01-19"); // a Tuesday
    assert.ok((await claim(key)).every((l) => l.reminder_type !== "weekly"), "not the set day");
    await setToday(sys, "2027-01-25"); // a Monday
    const weekly = (await claim(key)).filter((l) => l.reminder_type === "weekly");
    assert.deepEqual(names(weekly), ["Sample Admin"]);
    const d = weekly[0].details;
    assert.equal(d.path, "/reminders");
    const wjs = d.aos.find((a) => a.ao === "WJS");
    assert.equal(wjs.checkins, 1, "December overdue");
    assert.deepEqual(Object.keys(wjs).sort(), ["annual", "ao", "checkins", "onboarding"]);
    assert.equal(typeof d.sent, "number");
  });
});

test("6, 11. onboarding reminders go to the AO's current Chair when the position is ticked", async () => {
  await as(db, "admin", async (q, sys) => {
    await setUp(q, sys);
    await q("select public.set_reminder_tick('onboarding', null, $1, true)", [CHAIR]);
    await sys("insert into person_positions (person_id, organization_id, position_id, starts_on) values ($1, $2, $3, '2026-01-01')",
      [PERSON.wjsContributor, ORG.WJS, CHAIR]);
    const group = (await sys("select id from onboarding_groups where chair_visible and active limit 1")).rows[0];
    const item = (await sys("select id from onboarding_items where active limit 1")).rows[0];
    assert.ok(group && item, "sample onboarding group and item exist");
    await sys("insert into person_onboarding_groups (person_id, group_id, organization_id) values ($1, $2, $3)", [PERSON.board, group.id, ORG.WJS]);
    await sys("insert into person_onboarding_items (person_id, item_id) values ($1, $2) on conflict do nothing", [PERSON.board, item.id]);
    const j = (await q("select public.admin_reminder('onboarding', $1, null, false) j",
      [JSON.stringify({ person: PERSON.board, item: item.id, org: ORG.WJS })])).rows[0].j;
    assert.deepEqual(j.recipients.map((r) => r.name), ["Sample WJS Contributor", "Sample WJS Leader"], "the seeded WJS Chair and the new one");
    assert.match(j.details.title, /^Onboarding: .+ for Sample Board Reviewer$/);
  });
});

test("16. the log's change history is for administrators only, not AO leaders who read their AO's history", async () => {
  await as(db, "admin", async (q, sys) => {
    const key = await setUp(q, sys);
    await setToday(sys, "2027-01-06");
    await claim(key);
    assert.ok((await q("select count(*)::int n from audit_events where table_name = 'reminder_log'")).rows[0].n >= 3, "administrator reads it");
    assert.equal((await runAs(db, "wjsLeader", "select count(*)::int n from audit_events where table_name = 'reminder_log'")).rows[0].n, 0);
  });
});

test("11, 14. an annual report reminder names the section as the Annual report page does", async () => {
  await as(db, "admin", async (q, sys) => {
    await setUp(q, sys);
    const year = (await sys("select max(year)::int y from report_years")).rows[0].y;
    const j = (await q("select public.admin_reminder('annual', $1, null, false) j",
      [JSON.stringify({ org: ORG.WJS, year, section: "financial_compliance" })])).rows[0].j;
    assert.equal(j.details.title, `${year} annual report: Financial compliance and stewardship section`);
    assert.equal(j.details.path, `/annual?org=${ORG.WJS}&year=${year}`);
    await refused(q("select public.admin_reminder('annual', $1, null, false)", [JSON.stringify({ org: ORG.WJS, year, section: "secret" })]), /not_found/, "unknown section");
  });
});

test("24. an administrator can send themself a test email, logged, even while Paused, at most 5 a day; dev rule applies", async () => {
  await as(db, "admin", async (q, sys) => {
    for (const who of NOT_ADMIN) await refused(runAs(db, who, "select public.reminder_test_send()"), /42501|not_allowed/, `${who} test`);
    const j = (await q("select public.reminder_test_send() j")).rows[0].j;
    assert.equal(j.status, "pending", "works while Paused");
    assert.equal(j.email, "sample.admin@example.com");
    assert.equal(j.details.title, "Test email");
    assert.ok(Array.isArray(j.details.aos));
    await q("select public.finish_reminder($1, true, null)", [j.log_id]);
    for (let i = 0; i < 4; i++) await q("select public.reminder_test_send()");
    await refused(q("select public.reminder_test_send()"), /too_many_tests/, "sixth today");
  });
  await as(db, "admin", async (q, sys) => {
    await sys("insert into app.settings (key, value) values ('environment', 'development') on conflict (key) do update set value = 'development'");
    const j = (await q("select public.reminder_test_send() j")).rows[0].j;
    assert.equal(j.status, "skipped", "not on the dev test list");
  });
});

test("review fixes: stale-page check, test-email retry while Paused, one weekly summary per week, onboarding AO", async () => {
  await as(db, "admin", async (q, sys) => {
    await refused(q("select public.save_reminder_settings($1, null)", [JSON.stringify({ weekly_day: 2 })]), /conflict/, "no version");
    const t = (await q("select public.reminder_test_send() j")).rows[0].j;
    await q("select public.finish_reminder($1, false, 'Bad password')", [t.log_id]);
    const r = (await q("select public.retry_reminder($1) j", [t.log_id])).rows[0].j;
    assert.equal(r.status, "pending", "retried while Paused");
    assert.equal(r.step, "test");
  });
  await as(db, "admin", async (q, sys) => {
    const key = await setUp(q, sys);
    await q("select public.set_reminder_tick('weekly', $1, null, true)", [ROLE.admin]);
    await setToday(sys, "2027-01-25"); // Monday
    assert.equal((await claim(key)).filter((l) => l.reminder_type === "weekly").length, 1);
    const v = (await sys("select row_version from reminder_settings")).rows[0].row_version;
    await q("select public.save_reminder_settings($1, $2)", [JSON.stringify({ weekly_day: 4 }), v]);
    await setToday(sys, "2027-01-28"); // Thursday, same week
    assert.equal((await claim(key)).filter((l) => l.reminder_type === "weekly").length, 0, "not twice in one week");
    await setToday(sys, "2027-02-04"); // next Thursday
    assert.equal((await claim(key)).filter((l) => l.reminder_type === "weekly").length, 1);
  });
  await as(db, "admin", async (q, sys) => {
    await setUp(q, sys);
    await q("select public.set_reminder_tick('onboarding', null, $1, true)", [CHAIR]);
    const group = (await sys("select id from onboarding_groups where chair_visible and active limit 1")).rows[0];
    const item = (await sys("select id from onboarding_items where active limit 1")).rows[0];
    await sys("insert into person_onboarding_groups (person_id, group_id, organization_id) values ($1, $2, $3)", [PERSON.board, group.id, ORG.WJYT]);
    await sys("insert into person_onboarding_items (person_id, item_id) values ($1, $2) on conflict do nothing", [PERSON.board, item.id]);
    for (const org of [undefined, ORG.CASWJ]) {
      const j = (await q("select public.admin_reminder('onboarding', $1, null, false) j",
        [JSON.stringify({ person: PERSON.board, item: item.id, ...(org ? { org } : {}) })])).rows[0].j;
      assert.equal(j.details.ao, "WJYT", `org ${org}`);
      assert.deepEqual(j.recipients.map((x) => x.name), ["Sample WJYT Leader"]);
    }
  });
});
