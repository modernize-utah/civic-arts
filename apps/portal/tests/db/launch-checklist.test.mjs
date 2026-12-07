// Launch checklist acceptance tests (docs/tasks/task-launch-checklist-criteria.md, approved 2026-11-12). Sample values only.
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

const NOT_ADMIN = ["staff", "wjsLeader", "wjsContributor", "board"];

test("1, 11. only system administrators read, tick, untick, or read the facts; others are refused even directly", async () => {
  await as(db, "admin", async (q, sys) => {
    await q("select public.tick_launch_step('help_checked')");
    for (const who of NOT_ADMIN) {
      assert.equal((await runAs(db, who, "select count(*)::int n from launch_ticks")).rows[0].n, 0, `${who} reads nothing`);
      await refused(runAs(db, who, "select public.tick_launch_step('budgets_checked')"), /42501|not_allowed/, `${who} tick`);
      await refused(runAs(db, who, "select public.untick_launch_step('help_checked', 'x')"), /42501|not_allowed/, `${who} untick`);
      await refused(runAs(db, who, "select public.launch_facts()"), /42501|not_allowed/, `${who} facts`);
      await refused(runAs(db, who, "insert into launch_ticks (step_key, ticked_by) values ('budgets_checked', $1)", [PERSON[who]]), /42501|permission denied/, `${who} direct insert`);
    }
    await refused(runAs(db, "anon", "select public.launch_facts()"), /42501|permission denied|not_allowed/, "signed out");
    // Administrators change ticks only through the functions too.
    await refused(q("update launch_ticks set ticked_at = now()"), /42501|permission denied/, "direct update");
    await refused(q("delete from launch_ticks"), /42501|permission denied/, "direct delete");
    assert.equal((await sys("select count(*)::int n from launch_ticks")).rows[0].n, 1);
  });
});

test("8. a tick keeps who and when; unticking needs a reason; ticking again adds a row, so history is kept", async () => {
  await as(db, "admin", async (q, sys) => {
    await q("select public.tick_launch_step('checkin_checked')");
    await refused(q("select public.tick_launch_step('checkin_checked')"), /already_ticked/, "ticked twice");
    await refused(q("select public.untick_launch_step('checkin_checked', '  ')"), /reason_required/, "blank reason");
    await refused(q("select public.untick_launch_step('checkin_checked', $1)", ["x".repeat(501)]), /reason_required/, "reason too long");
    await q("select public.untick_launch_step('checkin_checked', 'Photos did not load on a phone')");
    await refused(q("select public.untick_launch_step('checkin_checked', 'again')"), /not_ticked/, "untick when not ticked");
    await q("select public.tick_launch_step('checkin_checked')");
    const rows = (await q("select ticked_by, unticked_by, untick_reason from launch_ticks where step_key = 'checkin_checked' order by ticked_at, unticked_at nulls last")).rows;
    assert.equal(rows.length, 2);
    assert.equal(rows[0].ticked_by, PERSON.admin);
    assert.equal(rows[0].unticked_by, PERSON.admin);
    assert.equal(rows[0].untick_reason, "Photos did not load on a phone");
    assert.equal(rows[1].unticked_by, null);
    // The change history records each tick and untick.
    const audits = (await sys("select count(*)::int n from audit_events where table_name = 'launch_ticks'")).rows[0].n;
    assert.ok(audits >= 3, `audit rows: ${audits}`);
  });
});

test("13. only the listed hand steps can be ticked", async () => {
  await as(db, "admin", async (q) => {
    await refused(q("select public.tick_launch_step('made_up_step')"), /23514|check/, "unknown step");
    await refused(q("select public.tick_launch_step(null)"), /23502|23514|null|check/, "no step");
  });
});

test("9. ticking Announcement sent records the invited date on every current sign-in entry, and only those", async () => {
  await as(db, "admin", async (q, sys) => {
    await sys("update allowed_emails set revoked_at = now() where person_id = $1", [PERSON.former]);
    const before = (await sys("select count(*)::int n from allowed_emails where revoked_at is null and invited_at is null")).rows[0].n;
    assert.ok(before > 0);
    await q("select public.tick_launch_step('announcement_sent')");
    assert.equal((await sys("select count(*)::int n from allowed_emails where revoked_at is null and invited_at is null")).rows[0].n, 0);
    assert.equal((await sys("select invited_at from allowed_emails where person_id = $1", [PERSON.former])).rows[0]?.invited_at ?? null, null, "revoked entry untouched");
    // Someone added afterwards is not marked invited.
    const p = (await sys("insert into people (display_name, email, is_sample) values ('Sample Later', 'sample.later@example.com', true) returning id")).rows[0].id;
    await sys("insert into allowed_emails (email, person_id) values ('sample.later@example.com', $1)", [p]);
    assert.equal((await sys("select invited_at from allowed_emails where person_id = $1", [p])).rows[0].invited_at, null);
    // Unticking keeps the dates already recorded.
    await q("select public.untick_launch_step('announcement_sent', 'Sent to the wrong list')");
    assert.equal((await sys("select count(*)::int n from allowed_emails where revoked_at is null and invited_at is not null")).rows[0].n, before);
  });
});

test("4 to 7. the facts come from existing records", async () => {
  await as(db, "admin", async (q, sys) => {
    let f = (await q("select public.launch_facts() f")).rows[0].f;
    assert.equal(f.organizations.society, 1);
    assert.equal(f.organizations.ao, 2);
    assert.deepEqual(f.roles, ["AO leader", "Board reviewer", "CASWJ staff", "Contributor", "System administrator"]);
    assert.equal(f.calendar_year, null, "no periods in the seed");
    assert.equal(f.fiscal_year, null);
    assert.equal(f.aos.length, 2);
    const wjs = f.aos.find((a) => a.id === ORG.WJS);
    assert.ok(wjs.members >= 1, "WJS has members");
    assert.equal(wjs.budget, false);
    assert.deepEqual(f.viewed_roles, []);

    // Periods for today, a budget sheet link, venues, enrollment, and a role view change the facts.
    const today = (await sys("select app.today() d")).rows[0].d;
    const y = new Date(today).getUTCFullYear();
    const m = new Date(today).getUTCMonth();
    const fyStart = m >= 6 ? y : y - 1;
    const cal = (await sys(`insert into reporting_periods (kind, name, starts_on, ends_on) values ('calendar_year', '${y}', '${y}-01-01', '${y}-12-31') returning id`)).rows[0].id;
    const fy = (await sys(`insert into reporting_periods (kind, name, starts_on, ends_on) values ('fiscal_year', 'FY', '${fyStart}-07-01', '${fyStart + 1}-06-30') returning id`)).rows[0].id;
    await sys("insert into budget_sheet_links (organization_id, period_id, url, updated_by) values ($1, $2, 'https://example.com/sheet', $3)", [ORG.WJS, fy, PERSON.admin]);
    await sys("insert into venues (name) values ('Sample Hall')");
    await sys(`delete from report_years where year > ${y}`);
    await sys(`insert into report_years (year, opens_at, deadline_at) values (${y}, now(), now() + interval '30 days')
      on conflict (year) do update set opens_at = excluded.opens_at, deadline_at = excluded.deadline_at`);
    const role = (await sys("select id from roles where name = 'Contributor'")).rows[0].id;
    await sys(`insert into view_as_sessions (admin_id, mode, person_id, role_id, organization_id, label, writable, environment, expires_at)
      values ($1, 'role', $1, $2, $3, 'Contributor in WJS', false, 'test', now() + interval '1 hour')`, [PERSON.admin, role, ORG.WJS]);

    f = (await q("select public.launch_facts() f")).rows[0].f;
    assert.equal(f.calendar_year.id, cal);
    assert.equal(f.fiscal_year.id, fy);
    assert.equal(f.report_year.year, y);
    assert.ok(f.report_year.opens_at && f.report_year.deadline_at);
    assert.equal(f.aos.find((a) => a.id === ORG.WJS).budget, true);
    assert.equal(f.aos.find((a) => a.id === ORG.WJYT).budget, false);
    assert.ok(f.venues >= 1);
    assert.deepEqual(f.viewed_roles, ["Contributor"]);
    assert.ok(f.onboarding_items >= 0 && f.onboarding_groups >= 0);
  });
});

test("7. sign-in list facts: members without an email and emails without a membership", async () => {
  await as(db, "admin", async (q, sys) => {
    const base = (await q("select public.launch_facts() f")).rows[0].f.signin;
    // A member with no sign-in email.
    const p = (await sys("insert into people (display_name, email, is_sample) values ('Sample No Email', 'sample.noemail@example.com', true) returning id")).rows[0].id;
    const role = (await sys("select id from roles where name = 'Contributor'")).rows[0].id;
    await sys("insert into memberships (person_id, organization_id, role_id, starts_on) values ($1, $2, $3, '2020-01-01')", [p, ORG.WJS, role]);
    // A sign-in email for someone with no membership.
    const r = (await sys("insert into people (display_name, email, is_sample) values ('Sample No Membership', 'sample.nomember@example.com', true) returning id")).rows[0].id;
    await sys("insert into allowed_emails (email, person_id) values ('sample.nomember@example.com', $1)", [r]);
    const after = (await q("select public.launch_facts() f")).rows[0].f.signin;
    assert.equal(after.members_without_email, base.members_without_email + 1);
    assert.equal(after.emails_without_membership, base.emails_without_membership + 1);
    assert.equal(after.emails, base.emails + 1);
  });
});
