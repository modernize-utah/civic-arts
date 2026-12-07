// Task 5 database tests. Numbers match docs/tasks/task-5-criteria.md.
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
  leader: "00000000-0000-4000-8100-000000000003",
  contributor: "00000000-0000-4000-8100-000000000004",
};

const register = (q, email, canSignIn = true, org = ORG.WJS, role = ROLE.contributor) =>
  q("select public.register_person($1, $2, $3, $4, $5, $6, $7, $8) id", [
    "New Sample Person",
    email,
    "West Jordan",
    canSignIn,
    org,
    role,
    null,
    true,
  ]);

const adminMembership = async (sys) =>
  (await sys("select id from memberships where person_id = $1 and role_id = $2", [PERSON.admin, ROLE.admin])).rows[0].id;

// 1 ------------------------------------------------------------------------
test("1. only administrators can register, bulk assign, or save roles", async () => {
  for (const who of ["wjsLeader", "wjsContributor", "staff", "board"]) {
    await as(db, who, async (q) => {
      await assert.rejects(register(q, `x.${who}@example.com`), (e) => e.code === "42501", who);
      await assert.rejects(
        q("select public.bulk_assign($1, $2, $3, null)", [[PERSON.board], ORG.WJS, ROLE.contributor]),
        (e) => e.code === "42501",
      );
      await assert.rejects(
        q("select public.save_role(null, 'X', null, 'ao', true, '{}', null)"),
        (e) => e.code === "42501",
      );
    });
  }
});

test("1. signed-out visitors cannot read the people list or history", async () => {
  await as(db, "anon", async (q) => {
    await assert.rejects(q("select * from people_overview"), (e) => e.code === "42501");
    await assert.rejects(q("select * from person_history($1)", [PERSON.admin]), (e) => e.code === "42501");
  });
});

test("1. AO leaders see only their own organization's people in the list", async () => {
  await as(db, "wjsLeader", async (q) => {
    const { rows } = await q("select id, memberships from people_overview");
    for (const r of rows) {
      const orgs = new Set(r.memberships.map((m) => m.organization_id));
      assert.ok(orgs.size === 0 || orgs.has(ORG.WJS) || r.id === PERSON.wjsLeader, `unexpected person ${r.id}`);
      assert.ok(!r.memberships.some((m) => m.organization_id === ORG.WJYT), "WJYT membership visible to WJS leader");
    }
    assert.ok(!rows.some((r) => r.id === PERSON.wjytLeader));
  });
});

// 2 ------------------------------------------------------------------------
test("2. registering creates the person, portal access, and first membership together", async () => {
  await as(db, "admin", async (q) => {
    const id = (await register(q, "Registered.One@Example.com")).rows[0].id;
    const row = (await q("select email, portal_access, memberships from people_overview where id = $1", [id])).rows[0];
    assert.equal(row.email, "registered.one@example.com");
    assert.equal(row.portal_access, "not_signed_in");
    assert.equal(row.memberships.length, 1);
    assert.equal(row.memberships[0].role, "Contributor");
    assert.equal(row.memberships[0].status, "active");
  });
});

test("2. a person can be registered without portal access", async () => {
  await as(db, "admin", async (q) => {
    const id = (await register(q, "volunteer.no.access@example.com", false)).rows[0].id;
    const row = (await q("select portal_access from people_overview where id = $1", [id])).rows[0];
    assert.equal(row.portal_access, "none");
    const gate = (await q("select count(*)::int n from allowed_emails where person_id = $1", [id])).rows[0].n;
    assert.equal(gate, 0);
  });
});

test("2. registration is all or nothing, and a duplicate email is refused", async () => {
  await as(db, "admin", async (q, sys) => {
    // A bad role makes the membership fail, so nothing else may be saved.
    await assert.rejects(
      q("select public.register_person('Half', 'half.saved@example.com', null, true, $1, $2, null, true)", [
        ORG.WJS,
        "00000000-0000-4000-8100-0000000000ff",
      ]),
    );
    assert.equal((await sys("select count(*)::int n from people where email = 'half.saved@example.com'")).rows[0].n, 0);
    assert.equal(
      (await sys("select count(*)::int n from allowed_emails where email = 'half.saved@example.com'")).rows[0].n,
      0,
    );
    await assert.rejects(register(q, "SAMPLE.ADMIN@example.com"), (e) => e.code === "23505");
  });
});

// 3 ------------------------------------------------------------------------
test("3. memberships can be ended, suspended, and reactivated by an administrator", async () => {
  await as(db, "admin", async (q) => {
    const m = (await q("select id from memberships where person_id = $1", [PERSON.wjsContributor])).rows[0].id;
    assert.equal((await q("update memberships set suspended_at = now(), suspension_reason = 'Sample' where id = $1", [m])).affectedRows, 1);
    assert.equal((await q("update memberships set suspended_at = null, suspension_reason = null where id = $1", [m])).affectedRows, 1);
    assert.equal((await q("update memberships set ends_on = app.today() where id = $1", [m])).affectedRows, 1);
  });
});

// 5 ------------------------------------------------------------------------
test("5. the last lasting administrator cannot be ended, suspended, revoked, or removed", async () => {
  const attempts = [
    ["end", (q, mid) => q("update memberships set ends_on = app.today() where id = $1", [mid])],
    ["suspend", (q, mid) => q("update memberships set suspended_at = now() where id = $1", [mid])],
    ["delete", (q, mid) => q("delete from memberships where id = $1", [mid])],
    ["revoke", (q) => q("update allowed_emails set revoked_at = now() where person_id = $1", [PERSON.admin])],
    ["deactivate role", (q) => q("update roles set active = false where id = $1", [ROLE.admin])],
    ["remove permission", (q) => q("delete from role_permissions where role_id = $1 and permission_key = 'system.admin'", [ROLE.admin])],
    ["swap permission", (q) => q("update role_permissions set permission_key = 'people.read' where role_id = $1 and permission_key = 'system.admin'", [ROLE.admin])],    ["deactivate org", (q) => q("update organizations set active = false where id = $1", [ORG.CASWJ])],
  ];
  for (const [label, run] of attempts) {
    await as(db, "admin", async (q, sys) => {
      const mid = await adminMembership(sys);
      await assert.rejects(run(q, mid), (e) => /last_admin/.test(e.message), label);
    });
  }
});

test("5. with a second administrator, the first can be ended", async () => {
  await as(db, "admin", async (q, sys) => {
    await q("select public.bulk_assign($1, $2, $3, null)", [[PERSON.staff], ORG.CASWJ, ROLE.admin]);
    const mid = await adminMembership(sys);
    assert.equal((await q("update memberships set ends_on = app.today() where id = $1", [mid])).affectedRows, 1);
  });
});

test("5. an administrator with an end date does not count as lasting", async () => {
  await as(db, "admin", async (q, sys) => {
    // Second admin who is leaving next month.
    await sys(
      "insert into memberships (person_id, organization_id, role_id, starts_on, ends_on) values ($1, $2, $3, app.today(), app.today() + 30)",
      [PERSON.staff, ORG.CASWJ, ROLE.admin],
    );
    const mid = await adminMembership(sys);
    await assert.rejects(q("update memberships set ends_on = app.today() where id = $1", [mid]), (e) => /last_admin/.test(e.message));
  });
});

// 6 ------------------------------------------------------------------------
test("6. roles: create, rename, change permissions; in-use roles cannot be deleted", async () => {
  await as(db, "admin", async (q, sys) => {
    const rid = (await q("select public.save_role(null, 'Sample Coordinator', 'Test', 'ao', true, $1, null) id", [["people.read"]])).rows[0].id;
    let perms = (await sys("select array_agg(permission_key order by permission_key) p from role_permissions where role_id = $1", [rid])).rows[0].p;
    assert.deepEqual(perms, ["people.read"]);

    const v = (await sys("select updated_at from roles where id = $1", [rid])).rows[0].updated_at;
    await q("select public.save_role($1, 'Sample Coordinator 2', null, 'ao', true, $2, $3)", [rid, ["contacts.read", "people.read"], v]);
    perms = (await sys("select array_agg(permission_key order by permission_key) p from role_permissions where role_id = $1", [rid])).rows[0].p;
    assert.deepEqual(perms, ["contacts.read", "people.read"]);
    assert.equal((await sys("select name from roles where id = $1", [rid])).rows[0].name, "Sample Coordinator 2");

    await assert.rejects(q("delete from roles where id = $1", [ROLE.contributor]), (e) => e.code === "23503");
    await assert.rejects(q("insert into permissions (key, description) values ('x.y', 'nope')"), (e) => e.code === "42501");
  });
});

test("6. a new role permission takes effect for its holders on their next request", async () => {
  await as(db, "admin", async (q, sys) => {
    const seen = async () =>
      (await runAs(db, "wjsContributor", "select count(*)::int n from contacts")).rows[0].n;
    assert.ok((await seen()) > 0, "contributor starts with contacts.read");
    const v = (await sys("select updated_at from roles where id = $1", [ROLE.contributor])).rows[0].updated_at;
    await q("select public.save_role($1, 'Contributor', null, 'ao', true, $2, $3)", [ROLE.contributor, ["people.read"], v]);
    assert.equal(await seen(), 0, "removing contacts.read takes effect on the next request");
  });
});

// 7 ------------------------------------------------------------------------
test("7. bulk assign adds new memberships, skips existing ones, and is all or nothing", async () => {
  await as(db, "admin", async (q, sys) => {
    const r = (await q("select public.bulk_assign($1, $2, $3, null) r", [[PERSON.board, PERSON.wjsContributor], ORG.WJS, ROLE.contributor])).rows[0].r;
    assert.deepEqual(r.added, [PERSON.board]);
    assert.deepEqual(r.skipped, [PERSON.wjsContributor]);

    const count = async () => (await sys("select count(*)::int n from memberships")).rows[0].n;
    const n = await count();
    await assert.rejects(
      q("select public.bulk_assign($1, $2, $3, null)", [[PERSON.staff, "00000000-0000-4000-8200-0000000000ff"], ORG.WJYT, ROLE.contributor]),
    );
    assert.equal(await count(), n, "nothing saved when one person fails");
  });
});

// 8 ------------------------------------------------------------------------
test("8. a person's history lists their changes with who made them", async () => {
  await as(db, "admin", async (q) => {
    const m = (await q("select id from memberships where person_id = $1", [PERSON.wjsContributor])).rows[0].id;
    await q("update memberships set role_id = $1 where id = $2", [ROLE.leader, m]);
    const h = (await q("select * from person_history($1)", [PERSON.wjsContributor])).rows;
    const change = h.find((e) => e.table_name === "memberships" && e.action === "update");
    assert.ok(change);
    assert.equal(change.actor_name, "Sample Admin");
    assert.equal(change.before.role_id, ROLE.contributor);
    assert.equal(change.after.role_id, ROLE.leader);
  });
});

// 10 -----------------------------------------------------------------------
test("10. a save based on an old version changes nothing", async () => {
  await as(db, "admin", async (q, sys) => {
    const v = (await sys("select updated_at from people where id = $1", [PERSON.board])).rows[0].updated_at;
    // Someone else saves first.
    await q("update people set city_of_residence = 'Sandy' where id = $1", [PERSON.board]);
    const stale = await q("update people set city_of_residence = 'Murray' where id = $1 and updated_at = $2", [PERSON.board, v]);
    assert.equal(stale.affectedRows, 0);
    assert.equal((await sys("select city_of_residence c from people where id = $1", [PERSON.board])).rows[0].c, "Sandy");

    const rv = (await sys("select updated_at from roles where id = $1", [ROLE.contributor])).rows[0].updated_at;
    await q("select public.save_role($1, 'Contributor', null, 'ao', true, $2, $3)", [ROLE.contributor, ["people.read", "contacts.read"], rv]);
    await assert.rejects(
      q("select public.save_role($1, 'Contributor X', null, 'ao', true, $2, $3)", [ROLE.contributor, ["people.read"], rv]),
      (e) => /conflict/.test(e.message),
    );
  });
});

// 11 -----------------------------------------------------------------------
test("11. no new youth fields", async () => {
  const { rows } = await db.query(`
    select table_name, column_name from information_schema.columns
    where table_schema = 'public'
      and column_name ~* '(^|_)(youth|child|children|minor|student|birth|birthday|birthdate|dob|age|grade|school|guardian|parent)(_|$)'
      -- Task 2.7 decision 5 (Dillon 2026-11-06): a youth volunteer's entry carries only "Youth 1", "Youth 2" (no name,
      -- email, or age; the database refuses a name next to it). The one named exception.
      and not (table_name = 'volunteer_entries' and column_name = 'youth_label')`);
  assert.deepEqual(rows, []);
});

test("my_access reports administrators", async () => {
  await as(db, "admin", async (q) => assert.equal((await q("select public.my_access() a")).rows[0].a.is_admin, true));
  await as(db, "wjsLeader", async (q) => assert.equal((await q("select public.my_access() a")).rows[0].a.is_admin, false));
});
