// Task 3 acceptance tests. Numbers match docs/tasks/task-3-criteria.md in the CASWJ Admin Shared Drive.
import { test, before } from "node:test";
import assert from "node:assert/strict";
import { createDb, as, runAs, ORG, PERSON } from "./harness.mjs";

let db;
before(async () => {
  db = await createDb();
});

const HASH = (c) => c.repeat(64);

async function refused(promise) {
  await assert.rejects(promise, (err) => {
    assert.ok(
      ["42501", "23505"].includes(err.code) || /row-level security|permission denied|append-only/.test(err.message),
      `expected a refusal, got ${err.code}: ${err.message}`,
    );
    return true;
  });
}

async function permissionError(promise) {
  await assert.rejects(promise, (err) => {
    assert.equal(err.code, "42501", `expected permission error 42501, got ${err.code}: ${err.message}`);
    return true;
  });
}

// 1 ------------------------------------------------------------------------
test("1. every public table has row-level security on", async () => {
  const { rows } = await db.query(
    "select tablename from pg_tables where schemaname = 'public' and not rowsecurity",
  );
  assert.deepEqual(rows, []);
});

// 2 ------------------------------------------------------------------------
test("2. Open actions are administrator-only: AO leader and staff cannot register, assign, or edit roles", async () => {
  for (const who of ["wjsLeader", "staff", "board"]) {
    await as(db, who, async (q) => {
      await permissionError(
        q("insert into people (display_name, email, is_sample) values ('X', 'x@example.com', true)"),
      );
      await permissionError(
        q("insert into allowed_emails (email, person_id) values ('y@example.com', $1)", [PERSON.board]),
      );
      await permissionError(
        q("insert into memberships (person_id, organization_id, role_id) select $1, $2, id from roles limit 1", [
          PERSON.board,
          ORG.WJS,
        ]),
      );
      await permissionError(q("insert into roles (name, scope) values ('New role', 'ao')"));
      const upd = await q("update roles set name = name || '!' ");
      assert.equal(upd.affectedRows, 0, `${who} changed roles`);
    });
  }
});

test("2. board reviewers see only themselves among people, and no contacts or history (staff: Task 9 tests)", async () => {
  for (const who of ["board"]) {
    await as(db, who, async (q) => {
      const people = await q("select id from people");
      assert.deepEqual(people.rows.map((r) => r.id), [PERSON[who]]);
      assert.equal((await q("select * from contacts")).rows.length, 0);
      assert.equal((await q("select * from audit_events")).rows.length, 0);
      assert.equal((await q("select * from import_batches")).rows.length, 0);
    });
  }
});

test("2. administrator can do the Open actions", async () => {
  await as(db, "admin", async (q) => {
    await q("insert into roles (name, scope) values ('Temporary role', 'ao')");
    const { rows } = await q("select count(*)::int n from people");
    assert.equal(rows[0].n, 7);
  });
});

test("2. signed-out visitors see nothing", async () => {
  await as(db, "anon", async (q) => {
    for (const t of ["organizations", "people", "contacts", "roles", "audit_events"]) {
      await permissionError(q(`select * from ${t}`));
    }
  });
});

// 3 ------------------------------------------------------------------------
const pairs = [
  { who: "wjsLeader", own: ORG.WJS, other: ORG.WJYT, otherContact: "00000000-0000-4000-8300-000000000003" },
  { who: "wjytLeader", own: ORG.WJYT, other: ORG.WJS, otherContact: "00000000-0000-4000-8300-000000000001" },
];

for (const { who, own, other, otherContact } of pairs) {
  test(`3. ${who} cannot read the other AO's people, contacts, imports, or history`, async () => {
    await as(db, who, async (q, sys) => {
      // Create history in both AOs first.
      await sys("update contacts set city_of_residence = city_of_residence where organization_id in ($1, $2)", [
        own,
        other,
      ]);
      const contacts = await q("select distinct organization_id from contacts");
      assert.deepEqual(contacts.rows.map((r) => r.organization_id), [own]);
      // Task 6 decision 5: import attempts are administrator-only, so leaders see none at all.
      const imports = await q("select distinct organization_id from import_batches");
      assert.deepEqual(imports.rows, []);
      const audit = await q("select distinct organization_id from audit_events");
      assert.deepEqual(audit.rows.map((r) => r.organization_id), [own]);
      const people = await q(
        "select p.id from people p where exists (select 1 from memberships m where m.person_id = p.id and m.organization_id = $1)",
        [other],
      );
      assert.deepEqual(people.rows, []);
      const memberships = await q("select distinct organization_id from memberships");
      assert.deepEqual(memberships.rows.map((r) => r.organization_id), [own]);
    });
  });

  test(`3. ${who} cannot add, change, or delete the other AO's records`, async () => {
    await as(db, who, async (q, sys) => {
      await permissionError(
        q("insert into contacts (organization_id, name, created_by) values ($1, 'Intruder', $2)", [other, PERSON[who]]),
      );
      await permissionError(
        q(
          "insert into import_batches (organization_id, file_name, file_hash, created_by) values ($1, 'x.csv', $2, $3)",
          [other, HASH("c"), PERSON[who]],
        ),
      );
      const upd = await q("update contacts set name = 'Changed' where id = $1", [otherContact]);
      assert.equal(upd.affectedRows, 0);
      const del = await q("delete from contacts where id = $1", [otherContact]);
      assert.equal(del.affectedRows, 0);
      const updBatch = await q("update import_batches set status = 'failed' where organization_id = $1", [other]);
      assert.equal(updBatch.affectedRows, 0);
      const still = await sys("select name from contacts where id = $1", [otherContact]);
      assert.notEqual(still.rows[0].name, "Changed");
    });
  });

  // Task 6 decision 5: only administrators import, so leaders cannot add contacts even in their own AO.
  test(`3. ${who} reads own AO contacts but cannot add any, even in their own AO`, async () => {
    await as(db, who, async (q) => {
      assert.ok((await q("select count(*)::int n from contacts where organization_id = $1", [own])).rows[0].n > 0);
      await permissionError(
        q("insert into contacts (organization_id, name, created_by) values ($1, 'Sample New Contact', $2)", [own, PERSON[who]]),
      );
      await permissionError(
        q("insert into import_batches (organization_id, file_name, file_hash, created_by) values ($1, 'x.csv', $2, $3)", [
          own,
          HASH("e"),
          PERSON[who],
        ]),
      );
    });
  });
}

test("3. contributor reads own AO contacts but cannot import", async () => {
  await as(db, "wjsContributor", async (q) => {
    const { rows } = await q("select distinct organization_id from contacts");
    assert.deepEqual(rows.map((r) => r.organization_id), [ORG.WJS]);
    await permissionError(
      q("insert into contacts (organization_id, name, created_by) values ($1, 'Nope', $2)", [ORG.WJS, PERSON.wjsContributor]),
    );
  });
});

test("3. nobody can import as someone else", async () => {
  await as(db, "wjsLeader", async (q) => {
    await permissionError(
      q("insert into contacts (organization_id, name, created_by) values ($1, 'Spoof', $2)", [ORG.WJS, PERSON.admin]),
    );
  });
});

// 4 ------------------------------------------------------------------------
test("4. an ended membership grants nothing", async () => {
  await as(db, "former", async (q) => {
    assert.equal((await q("select * from contacts")).rows.length, 0);
    assert.equal((await q("select * from import_batches")).rows.length, 0);
    await permissionError(
      q("insert into contacts (organization_id, name, created_by) values ($1, 'Late', $2)", [ORG.WJS, PERSON.former]),
    );
    // They can still see their own record and past membership.
    assert.equal((await q("select * from people")).rows.length, 1);
  });
});

test("4. access ends on the next request and past history still names the person", async () => {
  await as(db, "wjsLeader", async (q, sys) => {
    // Some history by the leader first (feedback: leaders no longer import, Task 6 decision 5).
    const ins = await q(
      "insert into feedback (submitted_by, directed_to, body) values ($1, 'admin', 'Before Ending') returning id",
      [PERSON.wjsLeader],
    );
    const id = ins.rows[0].id;
    assert.ok((await q("select * from contacts")).rows.length > 0);
    await sys("update memberships set ends_on = app.today() - 1 where person_id = $1", [PERSON.wjsLeader]);
    assert.equal((await q("select * from contacts")).rows.length, 0);
    const audit = await sys("select actor_person_id from audit_events where table_name = 'feedback' and record_id = $1", [
      id,
    ]);
    assert.equal(audit.rows[0].actor_person_id, PERSON.wjsLeader);
  });
});

test("4. revoking a registered email removes all access", async () => {
  await as(db, "wjsLeader", async (q, sys) => {
    await sys("update allowed_emails set revoked_at = now() where person_id = $1", [PERSON.wjsLeader]);
    assert.equal((await q("select * from contacts")).rows.length, 0);
    assert.equal((await q("select * from organizations")).rows.length, 0);
    assert.equal((await q("select * from people")).rows.length, 0);
  });
});

test("4. membership that ends today still works today", async () => {
  await as(db, "wjsLeader", async (q, sys) => {
    await sys("update memberships set ends_on = app.today() where person_id = $1", [PERSON.wjsLeader]);
    assert.ok((await q("select * from contacts")).rows.length > 0);
  });
});

test("4. a suspended membership grants nothing until reactivated, and both are in the history", async () => {
  await as(db, "admin", async (adminQ, sys) => {
    const m = await sys("select id from memberships where person_id = $1", [PERSON.wjsLeader]);
    const mid = m.rows[0].id;
    const leaderSees = async () => {
      const r = await runAs(db, "wjsLeader", "select count(*)::int n from contacts");
      return r.rows[0].n;
    };
    assert.ok((await leaderSees()) > 0);

    const s = await adminQ(
      "update memberships set suspended_at = now(), suspension_reason = 'Sample reason' where id = $1",
      [mid],
    );
    assert.equal(s.affectedRows, 1);
    assert.equal(await leaderSees(), 0);
    // A suspended person still sees their own record and membership, including that it is suspended.
    const own = await runAs(db, "wjsLeader", "select suspended_at from memberships where person_id = $1", [
      PERSON.wjsLeader,
    ]);
    assert.ok(own.rows[0].suspended_at);

    await adminQ("update memberships set suspended_at = null, suspension_reason = null where id = $1", [mid]);
    assert.ok((await leaderSees()) > 0);

    const hist = await sys(
      "select actor_person_id, before->>'suspended_at' b, after->>'suspended_at' a from audit_events where table_name = 'memberships' and action = 'update' and record_id = $1 order by id",
      [mid],
    );
    assert.equal(hist.rows.length, 2);
    assert.ok(hist.rows.every((r) => r.actor_person_id === PERSON.admin));
    assert.equal(hist.rows[0].b, null);
    assert.ok(hist.rows[0].a);
    assert.ok(hist.rows[1].b);
    assert.equal(hist.rows[1].a, null);
  });
});

test("4. only administrators can suspend or reactivate", async () => {
  await as(db, "wjsLeader", async (q) => {
    const r = await q("update memberships set suspended_at = now() where organization_id = $1", [ORG.WJS]);
    assert.equal(r.affectedRows, 0);
  });
  await as(db, "wjsLeader", async (q) => {
    // Not even their own membership.
    const r = await q("update memberships set suspended_at = null where person_id = $1", [PERSON.wjsLeader]);
    assert.equal(r.affectedRows, 0);
  });
});

// 5 ------------------------------------------------------------------------
test("5. history cannot be changed or deleted, even by administrators or the service key", async () => {
  for (const who of ["admin", "wjsLeader", "service_role"]) {
    await as(db, who, async (q, sys) => {
      await sys("update contacts set city_of_residence = city_of_residence");
      await refused(q("update audit_events set table_name = 'x'"));
      await refused(q("delete from audit_events"));
      await refused(
        q("insert into audit_events (action, table_name) values ('insert', 'fake')"),
      );
    });
  }
  // Even the database owner is blocked by the trigger.
  await as(db, "admin", async (_q, sys) => {
    await sys("update contacts set city_of_residence = city_of_residence");
    await sys("savepoint s");
    await refused(sys("delete from audit_events"));
    await sys("rollback to savepoint s");
  });
});

// 6 ------------------------------------------------------------------------
test("6. every insert, update, and delete writes history with who, what, and when", async () => {
  await as(db, "admin", async (q, sys) => {
    const ins = await q(
      "insert into contacts (organization_id, name, created_by) values ($1, 'Audit Me', $2) returning id",
      [ORG.WJS, PERSON.admin],
    );
    const id = ins.rows[0].id;
    await q("update contacts set phone = '555-0100' where id = $1", [id]);
    await q("delete from contacts where id = $1", [id]);
    const { rows } = await sys(
      "select action, actor_person_id, organization_id, occurred_at, before, after from audit_events where record_id = $1 order by id",
      [id],
    );
    assert.deepEqual(rows.map((r) => r.action), ["insert", "update", "delete"]);
    for (const r of rows) {
      assert.equal(r.actor_person_id, PERSON.admin);
      assert.equal(r.organization_id, ORG.WJS);
      assert.ok(r.occurred_at);
    }
    assert.equal(rows[1].before.phone, null);
    assert.equal(rows[1].after.phone, "555-0100");
    assert.equal(rows[2].after, null);
  });
});

test("6. every Phase 1 table except the history itself has an audit trigger", async () => {
  const { rows } = await db.query(`
    select t.tablename from pg_tables t
    where t.schemaname = 'public' and t.tablename <> 'audit_events'
      and not exists (
        select 1 from pg_trigger g join pg_class c on c.oid = g.tgrelid
        where c.relname = t.tablename and g.tgname = t.tablename || '_audit')`);
  assert.deepEqual(rows, []);
});

// 7 ------------------------------------------------------------------------
test("7. emails are stored lowercased and cannot be registered twice by capitalization", async () => {
  await as(db, "admin", async (q) => {
    const { rows } = await q(
      "insert into people (display_name, email, is_sample) values ('Case Test', '  Mixed.Case@Example.COM ', true) returning email",
    );
    assert.equal(rows[0].email, "mixed.case@example.com");
    await refused(q("insert into people (display_name, email, is_sample) values ('Dup', 'MIXED.case@example.com', true)"));
    await refused(q("insert into people (display_name, email, is_sample) values ('Dup2', 'Sample.Admin@example.com', true)"));
  });
});

// 8 ------------------------------------------------------------------------
test("8. the same file cannot be imported twice into the same organization", async () => {
  await as(db, "admin", async (q) => {
    await refused(
      q(
        "insert into import_batches (organization_id, file_name, file_hash, created_by) values ($1, 'again.csv', $2, $3)",
        [ORG.WJS, HASH("a"), PERSON.admin],
      ),
    );
  });
});

test("8. the same file can go to a different organization, and a failed attempt can be retried", async () => {
  await as(db, "admin", async (q, sys) => {
    await q(
      "insert into import_batches (organization_id, file_name, file_hash, created_by) values ($1, 'same.csv', $2, $3)",
      [ORG.WJYT, HASH("a"), PERSON.admin],
    );
    await sys(
      "insert into import_batches (organization_id, file_name, file_hash, status, created_by) values ($1, 'bad.csv', $2, 'failed', $3)",
      [ORG.WJS, HASH("d"), PERSON.admin],
    );
    await q(
      "insert into import_batches (organization_id, file_name, file_hash, created_by) values ($1, 'bad.csv', $2, $3)",
      [ORG.WJS, HASH("d"), PERSON.admin],
    );
  });
});

test("8. contacts must be sample data in Phase 1", async () => {
  await as(db, "admin", async (q) => {
    await assert.rejects(
      q("insert into contacts (organization_id, name, is_sample, created_by) values ($1, 'Real', false, $2)", [
        ORG.WJS,
        PERSON.admin,
      ]),
      (err) => err.code === "23514",
    );
  });
});

// 9 ------------------------------------------------------------------------
test("9. no table has fields for youth names, birth dates, or individual youth records", async () => {
  const { rows } = await db.query(`
    select table_name, column_name from information_schema.columns
    where table_schema = 'public'
      and column_name ~* '(^|_)(youth|child|children|minor|student|birth|birthday|birthdate|dob|age|grade|school|guardian|parent)(_|$)'
      -- Task 2.7 decision 5 (Dillon 2026-11-06): a youth volunteer's entry carries only "Youth 1", "Youth 2" (no name,
      -- email, or age; the database refuses a name next to it). The one named exception.
      and not (table_name = 'volunteer_entries' and column_name = 'youth_label')`);
  assert.deepEqual(rows, []);
  const tables = await db.query(
    "select tablename from pg_tables where schemaname = 'public' and tablename ~* '(youth|child|minor|student|participant)'",
  );
  assert.deepEqual(tables.rows, []);
});

// 10 -----------------------------------------------------------------------
test("10. migrations apply to an empty database and the seed loads", async () => {
  const counts = await db.query(`
    select (select count(*)::int from organizations) orgs,
           (select count(*)::int from people) people,
           (select count(*)::int from memberships) memberships,
           (select count(*)::int from contacts) contacts,
           (select count(*)::int from permissions) permissions`);
  assert.deepEqual(counts.rows[0], { orgs: 3, people: 7, memberships: 7, contacts: 4, permissions: 13 });
});
