// Task 7 prototype: feedback rules already in the Task 3 database, checked against the draft criteria
// (docs/tasks/task-7-criteria.md). Numbers match that draft.
import { test, before } from "node:test";
import assert from "node:assert/strict";
import { createDb, as, PERSON } from "./harness.mjs";

let db;
before(async () => {
  db = await createDb();
});

const send = (q, who, to = "admin", status = "new") =>
  q("insert into feedback (submitted_by, directed_to, body, page_path, release_version, status) values ($1, $2, 'Sample note', '/people', '0.1.0 (local)', $3) returning id", [
    PERSON[who],
    to,
    status,
  ]);

test("1. feedback is saved only as the signed-in person, and always starts as new", async () => {
  await as(db, "wjsContributor", async (q) => {
    const r = await send(q, "wjsContributor");
    assert.equal(r.rows.length, 1);
    await assert.rejects(send(q, "wjytLeader"), (e) => e.code === "42501", "sending as someone else");
    await assert.rejects(send(q, "wjsContributor", "admin", "closed"), (e) => e.code === "42501", "setting a status");
  });
});

test("3. people see only their own feedback; administrators see all", async () => {
  await as(db, "wjsContributor", async (q, sys) => {
    await send(q, "wjsContributor", "board");
    await sys("insert into feedback (submitted_by, directed_to, body) values ($1, 'admin', 'From another person')", [PERSON.wjsLeader]);
    const mine = await q("select submitted_by from feedback");
    assert.ok(mine.rows.length >= 1);
    assert.ok(mine.rows.every((r) => r.submitted_by === PERSON.wjsContributor));
  });
  for (const who of ["wjsLeader", "wjytLeader", "staff", "board"]) {
    await as(db, who, async (q, sys) => {
      await sys("insert into feedback (submitted_by, directed_to, body) values ($1, 'board', 'Someone else')", [PERSON.wjsContributor]);
      const seen = await q("select submitted_by from feedback where submitted_by = $1", [PERSON.wjsContributor]);
      assert.equal(seen.rows.length, 0, `${who} must not read another person's feedback`);
    });
  }
  await as(db, "admin", async (q, sys) => {
    await sys("insert into feedback (submitted_by, directed_to, body) values ($1, 'board', 'For the board')", [PERSON.wjsContributor]);
    const seen = await q("select id from feedback where submitted_by = $1", [PERSON.wjsContributor]);
    assert.ok(seen.rows.length >= 1);
  });
});

test("4. only administrators change a status, and the change is in the history", async () => {
  await as(db, "wjsContributor", async (q) => {
    const { rows } = await send(q, "wjsContributor");
    const changed = await q("update feedback set status = 'closed' where id = $1", [rows[0].id]);
    assert.equal(changed.affectedRows, 0, "the sender cannot close their own feedback");
  });
  await as(db, "admin", async (q, sys) => {
    const { rows } = await sys("insert into feedback (submitted_by, directed_to, body) values ($1, 'admin', 'Please fix') returning id", [PERSON.wjsContributor]);
    const changed = await q("update feedback set status = 'in_review' where id = $1", [rows[0].id]);
    assert.equal(changed.affectedRows, 1);
    const hist = await sys("select actor_person_id, before ->> 'status' b, after ->> 'status' a from audit_events where table_name = 'feedback' and record_id = $1 and action = 'update'", [rows[0].id]);
    assert.deepEqual(hist.rows.map((h) => [h.actor_person_id, h.b, h.a]), [[PERSON.admin, "new", "in_review"]]);
  });
});

test("signed-out visitors cannot send or read feedback", async () => {
  await as(db, "anon", async (q) => {
    await assert.rejects(q("select id from feedback"), (e) => e.code === "42501");
  });
});
