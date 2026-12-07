// Task 4 database tests: sign-in gate, account linking, revoke blocking, and my_access().
import { test, before } from "node:test";
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { createDb, as, runAs, ORG, PERSON } from "./harness.mjs";

let db;
before(async () => {
  db = await createDb();
});

const hook = async (email, shape = "user") => {
  const event = shape === "user" ? { user: { email } } : { email };
  const { rows } = await db.query("select app.before_user_created($1::jsonb) r", [JSON.stringify(event)]);
  return rows[0].r;
};

test("2. a registered, active email may get a sign-in account", async () => {
  assert.deepEqual(await hook("sample.admin@example.com"), {});
});

test("2. capitalization and spaces do not matter", async () => {
  assert.deepEqual(await hook("  Sample.Admin@EXAMPLE.com "), {});
  assert.deepEqual(await hook("Sample.Admin@example.com", "flat"), {});
});

test("2. an unregistered email is refused", async () => {
  const r = await hook("stranger@example.com");
  assert.equal(r.error.http_code, 403);
  assert.deepEqual(await hook(""), r);
  assert.deepEqual((await db.query("select app.before_user_created('{}'::jsonb) r")).rows[0].r, r);
});

test("2. a revoked email is refused", async () => {
  await db.exec("begin");
  try {
    await db.query("update allowed_emails set revoked_at = now() where email = 'sample.staff@example.com'");
    assert.equal((await hook("sample.staff@example.com")).error.http_code, 403);
  } finally {
    await db.exec("rollback");
  }
});

test("2. only the auth service may call the hook", async () => {
  for (const who of ["wjsLeader", "anon"]) {
    await as(db, who, async (q) => {
      await assert.rejects(q("select app.before_user_created('{}'::jsonb)"), (e) => e.code === "42501");
    });
  }
});

test("4. a new sign-in account links to its person record, and the link is in the history", async () => {
  await as(db, "admin", async (_q, sys) => {
    const person = (
      await sys(
        "insert into people (display_name, email, is_sample) values ('New Sample', 'new.sample@example.com', true) returning id",
      )
    ).rows[0].id;
    const uid = randomUUID();
    await sys("insert into auth.users (id, email) values ($1, 'New.Sample@Example.com')", [uid]);
    const linked = await sys("select auth_user_id from people where id = $1", [person]);
    assert.equal(linked.rows[0].auth_user_id, uid);
    const hist = await sys(
      "select after->>'auth_user_id' a from audit_events where table_name = 'people' and action = 'update' and record_id = $1",
      [person],
    );
    assert.equal(hist.rows[0].a, uid);
  });
});

test("4. linking never takes over a person who is already linked", async () => {
  await as(db, "admin", async (_q, sys) => {
    const before = (await sys("select auth_user_id from people where id = $1", [PERSON.admin])).rows[0].auth_user_id;
    await sys("insert into auth.users (id, email) values ($1, 'sample.admin@example.com')", [randomUUID()]);
    const after = (await sys("select auth_user_id from people where id = $1", [PERSON.admin])).rows[0].auth_user_id;
    assert.equal(after, before);
  });
});

test("6. revoking an email deletes the sign-in account but keeps the person and their history", async () => {
  await as(db, "admin", async (q, sys) => {
    const uid = (await sys("select auth_user_id from people where id = $1", [PERSON.wjsLeader])).rows[0].auth_user_id;
    // Some history by this person first.
    await runAs(db, "wjsLeader", "insert into feedback (submitted_by, directed_to, body) values ($1, 'admin', 'Before Revoke')", [
      PERSON.wjsLeader,
    ]);
    await q("update allowed_emails set revoked_at = now() where person_id = $1", [PERSON.wjsLeader]);

    assert.equal((await sys("select count(*)::int n from auth.users where id = $1", [uid])).rows[0].n, 0);
    const person = (await sys("select display_name, auth_user_id from people where id = $1", [PERSON.wjsLeader])).rows[0];
    assert.deepEqual(person, { display_name: "Sample WJS Leader", auth_user_id: null });
    const authored = await sys(
      "select count(*)::int n from audit_events where actor_person_id = $1 and table_name = 'feedback'",
      [PERSON.wjsLeader],
    );
    assert.equal(authored.rows[0].n, 1);
    const unlink = await sys(
      "select actor_person_id from audit_events where table_name = 'people' and record_id = $1 and before->>'auth_user_id' = $2 and after->>'auth_user_id' is null",
      [PERSON.wjsLeader, uid],
    );
    assert.equal(unlink.rows.length, 1, "the unlink is in the history");
    assert.equal(unlink.rows[0].actor_person_id, PERSON.admin);
  });
});

test("6. a revoked email cannot get a new sign-in account; restoring lets the next sign-in link again", async () => {
  await as(db, "admin", async (_q, sys) => {
    await sys("update allowed_emails set revoked_at = now() where person_id = $1", [PERSON.wjsLeader]);
    const refused = (await sys("select app.before_user_created($1::jsonb) r", [
      JSON.stringify({ user: { email: "sample.wjs.leader@example.com" } }),
    ])).rows[0].r;
    assert.equal(refused.error.http_code, 403);

    await sys("update allowed_emails set revoked_at = null where person_id = $1", [PERSON.wjsLeader]);
    const allowed = (await sys("select app.before_user_created($1::jsonb) r", [
      JSON.stringify({ user: { email: "sample.wjs.leader@example.com" } }),
    ])).rows[0].r;
    assert.deepEqual(allowed, {});
    const newUid = randomUUID();
    await sys("insert into auth.users (id, email) values ($1, 'sample.wjs.leader@example.com')", [newUid]);
    const linked = (await sys("select auth_user_id from people where id = $1", [PERSON.wjsLeader])).rows[0].auth_user_id;
    assert.equal(linked, newUid);
  });
});

test("6. my_access shows active memberships, and nothing for ended, suspended, or revoked", async () => {
  await as(db, "admin", async (_q, sys) => {
    const access = async (who) => (await runAs(db, who, "select public.my_access() a")).rows[0].a;

    const leader = await access("wjsLeader");
    assert.equal(leader.display_name, "Sample WJS Leader");
    assert.deepEqual(leader.memberships, [
      { organization: "West Jordan Symphony", short_name: "WJS", role: "AO leader" },
    ]);

    assert.deepEqual((await access("former")).memberships, []);

    await sys("update memberships set suspended_at = now() where person_id = $1", [PERSON.wjytLeader]);
    assert.deepEqual((await access("wjytLeader")).memberships, []);

    await sys("update allowed_emails set revoked_at = now() where person_id = $1", [PERSON.board]);
    assert.equal(await access("board"), null);
  });
});

test("6. my_access agrees with the database permission check for every sample person", async () => {
  for (const who of Object.keys(PERSON)) {
    await as(db, who, async (q) => {
      const a = (await q("select public.my_access() a")).rows[0].a;
      const anyRole = (
        await q(
          "select exists (select 1 from memberships m where m.person_id = app.current_person_id() and m.starts_on <= app.today() and (m.ends_on is null or m.ends_on >= app.today()) and m.suspended_at is null) x",
        )
      ).rows[0].x;
      assert.equal(a.memberships.length > 0, anyRole, who);
    });
  }
});

test("signed-out visitors cannot call my_access", async () => {
  await as(db, "anon", async (q) => {
    await assert.rejects(q("select public.my_access()"), (e) => e.code === "42501");
  });
});
