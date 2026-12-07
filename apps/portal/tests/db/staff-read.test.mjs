// Task 9 acceptance tests: CASWJ staff read every organization, read-only. Numbers match docs/tasks/task-9-criteria.md.
import { test, before } from "node:test";
import assert from "node:assert/strict";
import { createDb, as, ORG, PERSON } from "./harness.mjs";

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
const ALL = [ORG.CASWJ, ORG.WJS, ORG.WJYT].sort();
const orgsOf = (rows) => [...new Set(rows.map((r) => r.organization_id))].sort();
const HASH = (c) => c.repeat(64);

async function refused(promise, label) {
  await assert.rejects(promise, (err) => {
    assert.ok(
      ["42501", "P0001"].includes(err.code) || /row-level security|permission denied|not allowed/i.test(err.message),
      `${label}: expected a refusal, got ${err.code}: ${err.message}`,
    );
    return true;
  }, label);
}

// Adds some history in every organization, as an administrator would.
async function historyEverywhere(sys) {
  for (const org of [ORG.CASWJ, ORG.WJS, ORG.WJYT]) {
    await sys("update organizations set name = name where id = $1", [org]);
  }
}

// 1 ------------------------------------------------------------------------
test("1. staff read people, memberships, positions, and contacts in CASWJ, WJS, and WJYT", async () => {
  await as(db, "staff", async (q, sys) => {
    const everyoneWithMembership = (
      await sys("select distinct person_id from memberships order by person_id")
    ).rows.map((r) => r.person_id);
    const people = (await q("select id from people order by id")).rows.map((r) => r.id);
    assert.deepEqual(people, everyoneWithMembership);
    assert.deepEqual(orgsOf((await q("select organization_id from memberships")).rows), ALL);
    assert.deepEqual(
      orgsOf((await q("select organization_id from person_positions")).rows),
      orgsOf((await sys("select organization_id from person_positions")).rows),
    );
    const allContacts = (await sys("select count(*)::int n from contacts")).rows[0].n;
    assert.ok(allContacts > 0);
    assert.equal((await q("select count(*)::int n from contacts")).rows[0].n, allContacts);
    assert.equal((await q("select count(*)::int n from public.list_contacts()")).rows[0].n, allContacts);
    for (const org of [ORG.WJS, ORG.WJYT]) {
      assert.ok((await q("select * from public.list_contacts($1)", [org])).rows.length > 0, `contacts in ${org}`);
    }
    const overview = (await q("select id from people_overview")).rows.map((r) => r.id).sort();
    assert.deepEqual(overview, everyoneWithMembership);
  });
});

test("1. staff read a WJS and a WJYT person's history", async () => {
  await as(db, "staff", async (q, sys) => {
    await sys("update memberships set suspension_reason = null where person_id in ($1, $2)", [PERSON.wjsContributor, PERSON.wjytLeader]);
    for (const pid of [PERSON.wjsContributor, PERSON.wjytLeader]) {
      const rows = (await q("select * from person_history($1)", [pid])).rows;
      assert.ok(rows.some((r) => r.table_name === "memberships"), `history for ${pid}`);
    }
  });
});

test("1. my_access says staff read every organization; others do not", async () => {
  for (const [who, expected] of [["staff", true], ["admin", false], ["wjsLeader", false], ["board", false]]) {
    await as(db, who, async (q) => {
      const a = (await q("select public.my_access() a")).rows[0].a;
      assert.equal(a.reads_all_orgs, expected, who);
    });
  }
});

// 2 ------------------------------------------------------------------------
test("2. staff see organization history in every organization, but not rows with no organization", async () => {
  await as(db, "staff", async (q, sys) => {
    await historyEverywhere(sys);
    await sys("update releases set notes = notes");
    await sys("update roles set description = description where id = $1", [ROLE.contributor]);
    const rows = (await q("select organization_id from audit_events")).rows;
    assert.deepEqual(orgsOf(rows), ALL);
    assert.ok(rows.every((r) => r.organization_id !== null));
    assert.ok((await sys("select count(*)::int n from audit_events where organization_id is null")).rows[0].n > 0);
  });
});

test("2. staff do not see other people's registered emails", async () => {
  await as(db, "staff", async (q) => {
    const rows = (await q("select person_id from allowed_emails")).rows;
    assert.deepEqual(rows.map((r) => r.person_id), [PERSON.staff]);
  });
});

test("2. people with no membership at all stay administrator-only", async () => {
  await as(db, "staff", async (q, sys) => {
    const id = (
      await sys("insert into people (display_name, email, is_sample) values ('Sample Unassigned', 'sample.unassigned@example.com', true) returning id")
    ).rows[0].id;
    assert.equal((await q("select * from people where id = $1", [id])).rows.length, 0);
  });
});

// 3 ------------------------------------------------------------------------
test("3. staff cannot change people, emails, memberships, roles, or organizations directly", async () => {
  await as(db, "staff", async (q) => {
    await refused(q("insert into people (display_name, email, is_sample) values ('X', 'x@example.com', true)"), "add person");
    await refused(q("insert into allowed_emails (email, person_id) values ('y@example.com', $1)", [PERSON.board]), "register email");
    await refused(
      q("insert into memberships (person_id, organization_id, role_id) values ($1, $2, $3)", [PERSON.board, ORG.WJS, ROLE.contributor]),
      "assign membership",
    );
    await refused(q("insert into roles (name, scope) values ('New role', 'ao')"), "add role");
    await refused(q("insert into role_permissions (role_id, permission_key) values ($1, 'people.read')", [ROLE.staff]), "give permission");
    await refused(q("insert into contacts (organization_id, name, created_by) values ($1, 'X', $2)", [ORG.WJS, PERSON.staff]), "add contact");
    await refused(
      q("insert into person_positions (person_id, organization_id, position_id) values ($1, $2, '00000000-0000-4000-8500-000000000003')", [PERSON.board, ORG.WJS]),
      "add position",
    );
    for (const [label, sql] of [
      ["edit person", "update people set display_name = display_name || '!'"],
      ["revoke email", "update allowed_emails set revoked_at = now()"],
      ["end membership", "update memberships set ends_on = current_date"],
      ["suspend membership", "update memberships set suspended_at = now()"],
      ["edit role", "update roles set name = name || '!'"],
      ["edit organization", "update organizations set name = name || '!'"],
      ["edit contact", "update contacts set name = name || '!'"],
      ["end position", "update person_positions set ends_on = current_date"],
      ["edit feedback", "update feedback set status = 'closed'"],
      ["delete contact", "delete from contacts"],
      ["delete membership", "delete from memberships"],
      ["delete person", "delete from people"],
      ["delete role permission", "delete from role_permissions"],
    ]) {
      let result;
      try {
        result = await q(sql);
      } catch (err) {
        assert.ok(err.code === "42501" || /row-level security|permission denied/.test(err.message), `${label}: ${err.message}`);
        continue;
      }
      assert.equal(result.affectedRows, 0, `${label} changed rows`);
    }
  });
});

test("3. staff cannot register, bulk assign, save roles, or change onboarding through database functions", async () => {
  await as(db, "staff", async (q, sys) => {
    await refused(
      q("select public.register_person('X', 'x9@example.com', null, true, $1, $2, null, true)", [ORG.WJS, ROLE.contributor]),
      "register_person",
    );
    await refused(q("select public.bulk_assign($1, $2, $3, null)", [[PERSON.board], ORG.WJS, ROLE.contributor]), "bulk_assign");
    await refused(q("select public.save_role(null, 'X', null, 'ao', true, '{}', null)"), "save_role new");
    await refused(q("select public.save_role($1, 'CASWJ staff', null, 'society', true, '{system.admin}', null)", [ROLE.staff]), "save_role own");
    await refused(
      q("select public.assign_onboarding_group($1, '00000000-0000-4000-8700-000000000005', $2)", [PERSON.board, ORG.WJS]),
      "assign_onboarding_group",
    );
    const assignment = (await sys("select id from person_onboarding_groups limit 1")).rows[0].id;
    await refused(q("select public.remove_onboarding_group($1)", [assignment]), "remove_onboarding_group");
    await refused(
      q("select public.save_onboarding_group('00000000-0000-4000-8700-000000000005', 'X', true, true, '{}', null)"),
      "save_onboarding_group",
    );
    await refused(
      q("select public.mark_onboarding_done($1, '00000000-0000-4000-8600-000000000001', current_date)", [PERSON.wjsContributor]),
      "mark_onboarding_done",
    );
    await refused(q("select public.set_feedback_status(gen_random_uuid(), 'closed', null)"), "set_feedback_status");
  });
});

test("3. staff cannot import contacts", async () => {
  await as(db, "staff", async (q) => {
    await refused(
      q("select public.preview_contact_import($1, 'x.csv', $2, '[]'::jsonb)", [ORG.WJS, HASH("9")]),
      "preview_contact_import",
    );
    await refused(
      q("insert into import_batches (organization_id, file_name, file_hash, created_by) values ($1, 'x.csv', $2, $3)", [
        ORG.WJS,
        HASH("8"),
        PERSON.staff,
      ]),
      "insert import batch",
    );
  });
});

// 4 ------------------------------------------------------------------------
for (const [label, change] of [
  ["ended", "update memberships set ends_on = app.today() - 1 where person_id = $1"],
  ["suspended", "update memberships set suspended_at = now() where person_id = $1"],
  ["email revoked", "update allowed_emails set revoked_at = now() where person_id = $1"],
]) {
  test(`4. staff membership ${label}: the wider access is gone on the next request`, async () => {
    await as(db, "staff", async (q, sys) => {
      assert.ok((await q("select * from contacts")).rows.length > 0);
      await sys(change, [PERSON.staff]);
      assert.equal((await q("select * from contacts")).rows.length, 0);
      assert.equal((await q("select * from audit_events")).rows.length, 0);
      assert.equal((await q("select * from memberships where person_id <> $1", [PERSON.staff])).rows.length, 0);
      const people = (await q("select id from people")).rows.map((r) => r.id);
      assert.ok(people.every((id) => id === PERSON.staff));
    });
  });
}

// 5 ------------------------------------------------------------------------
test("5. orgs.read_all given to an AO role opens nothing beyond that leader's own organization", async () => {
  await as(db, "wjsLeader", async (q, sys) => {
    await sys("insert into role_permissions (role_id, permission_key) values ($1, 'orgs.read_all')", [ROLE.leader]);
    assert.deepEqual(orgsOf((await q("select organization_id from contacts")).rows), [ORG.WJS]);
    assert.deepEqual(orgsOf((await q("select organization_id from memberships where person_id <> $1", [PERSON.wjsLeader])).rows), [ORG.WJS]);
    await historyEverywhere(sys);
    assert.deepEqual(orgsOf((await q("select organization_id from audit_events")).rows), [ORG.WJS]);
  });
});

test("5. a staff membership held in an AO opens nothing beyond that AO", async () => {
  await as(db, "board", async (q, sys) => {
    await sys("insert into memberships (person_id, organization_id, role_id, starts_on) values ($1, $2, $3, '2026-01-01')", [
      PERSON.board,
      ORG.WJS,
      ROLE.staff,
    ]);
    assert.equal((await q("select * from contacts")).rows.length, 0);
    assert.equal((await q("select public.my_access() a")).rows[0].a.reads_all_orgs, false);
  });
});

// 8 ------------------------------------------------------------------------
test("8. imports history, onboarding checklists, and others' feedback stay hidden from staff", async () => {
  await as(db, "staff", async (q, sys) => {
    await sys("insert into import_batches (organization_id, file_name, file_hash, created_by) values ($1, 'x.csv', $2, $3)", [
      ORG.WJS,
      HASH("7"),
      PERSON.admin,
    ]);
    assert.equal((await q("select * from import_batches")).rows.length, 0);
    assert.equal((await q("select * from import_rows")).rows.length, 0);
    const others = (await q("select person_id from person_onboarding_groups where person_id <> $1", [PERSON.staff])).rows;
    assert.equal(others.length, 0);
    assert.equal((await q("select * from person_onboarding_items where person_id <> $1", [PERSON.staff])).rows.length, 0);
    const overview = (await q("select person_id from public.onboarding_overview()")).rows;
    assert.ok(overview.every((r) => r.person_id === PERSON.staff));
    await sys("insert into feedback (submitted_by, directed_to, body) values ($1, 'admin', 'Not for staff')", [PERSON.wjsLeader]);
    assert.equal((await q("select * from feedback where submitted_by <> $1", [PERSON.staff])).rows.length, 0);
  });
});
