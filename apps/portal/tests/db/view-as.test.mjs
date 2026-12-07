// View as acceptance tests (docs/tasks/task-view-as-criteria.md, issue #22). Made-up samples only.
import { test, before } from "node:test";
import assert from "node:assert/strict";
import { createDb, as, runAs, ORG, PERSON } from "./harness.mjs";

let db;
before(async () => {
  db = await createDb();
});

const ROLE = {
  admin: "00000000-0000-4000-8100-000000000001",
  staff: "00000000-0000-4000-8100-000000000002",
  aoLeader: "00000000-0000-4000-8100-000000000003",
  contributor: "00000000-0000-4000-8100-000000000004",
  board: "00000000-0000-4000-8100-000000000005",
};
const CHAIR = "00000000-0000-4000-8500-000000000001";

async function refused(promise, pattern, label) {
  await assert.rejects(promise, (err) => {
    assert.match(`${err.code} ${err.message}`, pattern, `${label}: got ${err.code} ${err.message}`);
    return true;
  }, label);
}
// The database owner, with no signed-in person (the test session keeps the last sign-in otherwise).
const owner = async (sql, p = []) => { await db.query("select set_config('request.jwt.claim.sub', '', true)"); return db.query(sql, p); };
const one = async (q, sql, p) => (await q(sql, p)).rows[0];

test("only active administrators start a view; administrator roles and people are refused", async () => {
  await as(db, "admin", async (q) => {
    await refused(runAs(db, "staff", "select public.start_view_as_role($1, $2, null)", [ROLE.contributor, ORG.WJS]), /42501/, "staff starts");
    await refused(runAs(db, "wjsLeader", "select public.start_view_as_person($1)", [PERSON.wjsContributor]), /42501/, "leader starts");
    await refused(q("select public.start_view_as_role($1, $2, null)", [ROLE.admin, ORG.CASWJ]), /admin_role/, "admin role");
    await refused(q("select public.start_view_as_role($1, $2, null)", [ROLE.contributor, ORG.CASWJ]), /bad_org/, "AO role in CASWJ");
    await refused(q("select public.start_view_as_role($1, $2, null)", [ROLE.board, ORG.WJS]), /bad_org/, "CASWJ role in an AO");
    await refused(q("select public.start_view_as_role($1, $2, $3)", [ROLE.board, ORG.CASWJ, CHAIR]), /bad_position/, "position outside an AO");
    await refused(q("select public.start_view_as_person($1)", [PERSON.admin]), /self/, "self");
    await refused(q("select public.start_view_as_person($1)", [PERSON.former]), /bad_person/, "person without access");
  });
});

test("the database answers as the viewed role, and the administrator's access does not leak", async () => {
  await as(db, "admin", async (q) => {
    const real = await one(q, "select (public.my_access()) as a");
    assert.equal(real.a.is_admin, true);
    const v = await one(q, "select public.start_view_as_role($1, $2, null) as v", [ROLE.contributor, ORG.WJS]);
    assert.equal(v.v.label, "Contributor in WJS");
    assert.equal(v.v.writable, false, "production by default");
    const a = (await one(q, "select public.my_access() as a")).a;
    assert.equal(a.is_admin, false);
    assert.equal(a.sees_onboarding, false);
    assert.deepEqual(a.memberships.map((m) => `${m.short_name} ${m.role}`), ["WJS Contributor"]);
    assert.equal(a.viewing.mode, "role");
    assert.equal((await one(q, "select app.can_see_reports($1) as ok", [ORG.WJS])).ok, true);
    assert.equal((await one(q, "select app.can_see_reports($1) as ok", [ORG.WJYT])).ok, false);
    assert.equal((await one(q, "select app.is_system_admin() as ok")).ok, false);
    // People: the contributor reads WJS people only (people.read), never the stand-in in lists.
    const people = (await q("select id from people")).rows.map((r) => r.id);
    assert.ok(people.includes(PERSON.wjsLeader));
    assert.ok(!people.includes(PERSON.wjytLeader));
    // Chair position on a role view makes the stand-in a chair (Task 4.3 approve and submit).
    await q("select public.start_view_as_role($1, $2, $3)", [ROLE.aoLeader, ORG.WJS, CHAIR]);
    assert.equal((await one(q, "select app.is_ao_chair($1) as ok", [ORG.WJS])).ok, true);
    assert.equal((await one(q, "select app.sees_onboarding_in($1) as ok", [ORG.WJS])).ok, true);
    await q("select public.stop_view_as('stopped')");
    assert.equal((await one(q, "select app.is_system_admin() as ok")).ok, true, "back to administrator");
  });
});

test("viewing as a person uses that person's own access", async () => {
  await as(db, "admin", async (q) => {
    await q("select public.start_view_as_person($1)", [PERSON.board]);
    const a = (await one(q, "select public.my_access() as a")).a;
    assert.equal(a.person_id, PERSON.board);
    assert.equal(a.sees_board, true);
    assert.equal(a.is_admin, false);
    assert.equal(a.viewing.writable, false);
  });
});

test("read only: every kind of write is refused, on production and when viewing a person on dev", async () => {
  await as(db, "admin", async (q, sys) => {
    // A write the identity is otherwise allowed to make: the guard names itself.
    await sys(`update report_years set opens_at = now() - interval '1 day', deadline_at = now() + interval '30 days' where year = 2026`);
    await q("select public.start_view_as_role($1, $2, $3)", [ROLE.aoLeader, ORG.WJS, CHAIR]);
    await refused(q("select public.save_report_answer($1, 2026, 'q02', '{\"text\":\"x\"}'::jsonb, 0)", [ORG.WJS]), /view_as_read_only/, "answer in window");
    await refused(q("select public.add_report_comment($1, 2026, 'reflection', null, null, 'x')", [ORG.WJS]), /view_as_read_only|not_submitted|42501/, "comment");
    assert.equal((await one(q, "select app.viewing_read_only() as ro")).ro, true, "uploads refused by the storage policy");
    await sys("insert into app.settings (key, value) values ('environment', 'development')");
    await q("select public.start_view_as_person($1)", [PERSON.wjsLeader]);
    await refused(q("select public.save_report_answer($1, 2026, 'q02', '{\"text\":\"x\"}'::jsonb, 0)", [ORG.WJS]), /view_as_read_only/, "person view on dev");
  });
});

test("on dev, a role view writes as the stand-in, recorded as a preview", async () => {
  await as(db, "admin", async (q, sys) => {
    await sys("insert into app.settings (key, value) values ('environment', 'development')");
    await sys(`update report_years set opens_at = now() - interval '1 day', deadline_at = now() + interval '30 days' where year = 2026`);
    const v = await one(q, "select public.start_view_as_role($1, $2, null) as v", [ROLE.contributor, ORG.WJS]);
    assert.equal(v.v.writable, true);
    await q("select public.save_report_answer($1, 2026, 'q02', '{\"text\":\"Preview answer\"}'::jsonb, 0)", [ORG.WJS]);
    const who = await one(sys, `select p.display_name, p.stand_in_for from report_answers a join people p on p.id = a.updated_by
      where a.organization_id = $1 and a.question_key = 'q02'`, [ORG.WJS]);
    assert.match(who.display_name, /^Preview: Contributor in WJS \(by /);
    assert.equal(who.stand_in_for, PERSON.admin);
    // Hidden: not in memberships, positions, or anyone's people list, and cannot sign in.
    await q("select public.stop_view_as('stopped')");
    const stand = (await one(sys, "select id from people where stand_in_for = $1", [PERSON.admin])).id;
    assert.equal((await one(sys, "select count(*)::int as n from memberships where person_id = $1", [stand])).n, 0);
    assert.equal((await one(sys, "select count(*)::int as n from allowed_emails where person_id = $1", [stand])).n, 0);
    assert.equal((await q("select id from people where id = $1", [stand])).rows.length, 0, "admin list");
    assert.equal((await runAs(db, "wjsLeader", "select id from people where id = $1", [stand])).rows.length, 0, "leader list");
  });
});

test("a view ends: stop, sign-out, replaced, expired, administrator access revoked, viewed person's access revoked", async () => {
  await as(db, "admin", async (q, sys) => {
    const viewing = async () => (await one(q, "select public.my_view() as v")).v;
    await q("select public.start_view_as_person($1)", [PERSON.wjsLeader]);
    await q("select public.start_view_as_person($1)", [PERSON.board]);
    const boardName = (await one(sys, "select display_name from people where id = $1", [PERSON.board])).display_name;
    assert.equal((await viewing()).label, boardName, "the newer view replaces the older");
    assert.equal((await one(sys, "select count(*)::int as n from view_as_sessions where end_reason = 'replaced'")).n, 1);
    await q("select public.stop_view_as('signed_out')");
    assert.equal(await viewing(), null);
    assert.equal((await one(sys, "select count(*)::int as n from view_as_sessions where end_reason = 'signed_out'")).n, 1);
    await q("select public.start_view_as_person($1)", [PERSON.board]);
    await sys("update view_as_sessions set expires_at = now() - interval '1 second' where ended_at is null");
    assert.equal(await viewing(), null, "expired");
    assert.equal((await one(q, "select app.is_system_admin() as ok")).ok, true);
    await q("select public.start_view_as_person($1)", [PERSON.board]);
    await owner("update allowed_emails set revoked_at = now() where person_id = $1", [PERSON.board]);
    assert.equal(await viewing(), null, "viewed person revoked");
    await owner("update allowed_emails set revoked_at = null where person_id = $1", [PERSON.board]);
    await q("select public.start_view_as_person($1)", [PERSON.board]);
    // Another administrator first, so this one can stop being one (the last administrator cannot).
    await owner("insert into memberships (person_id, organization_id, role_id) values ($1, $2, $3)", [PERSON.staff, ORG.CASWJ, ROLE.admin]);
    await owner("update memberships set suspended_at = now() where person_id = $1 and role_id = $2", [PERSON.admin, ROLE.admin]);
    assert.equal(await viewing(), null, "no longer an administrator");
    assert.equal((await one(q, "select app.current_person_id() as id")).id, PERSON.admin, "back to their own identity");
  });
});

test("history is for administrators", async () => {
  await as(db, "admin", async (q) => {
    await q("select public.start_view_as_person($1)", [PERSON.board]);
    assert.equal((await q("select id from view_as_sessions")).rows.length, 1, "still readable while viewing");
    await q("select public.stop_view_as('stopped')");
    assert.equal((await runAs(db, "staff", "select id from view_as_sessions")).rows.length, 0);
  });
});

test("every table in public has the read-only guard (new tables need it too)", async () => {
  const { rows } = await db.query(`
    select c.relname from pg_class c join pg_namespace n on n.oid = c.relnamespace
    where n.nspname = 'public' and c.relkind in ('r', 'p') and c.relname not in ('view_as_sessions', 'audit_events')
      and not exists (select 1 from pg_trigger t where t.tgrelid = c.oid and t.tgname = 'zz_view_as_guard')`);
  assert.deepEqual(rows, []);
});
