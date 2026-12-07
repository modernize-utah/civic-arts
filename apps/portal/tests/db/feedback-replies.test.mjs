// Task 7: replies on a feedback item (criteria R1 to R8).
import { test, before } from "node:test";
import assert from "node:assert/strict";
import { createDb, as, PERSON } from "./harness.mjs";

let db;
before(async () => {
  db = await createDb();
});

// A feedback item sent by the contributor, created as the database owner.
const item = async (sys, status = "new") =>
  (
    await sys(
      "insert into feedback (submitted_by, directed_to, body, status) values ($1, 'admin', 'Please add a filter', $2) returning id",
      [PERSON.wjsContributor, status],
    )
  ).rows[0].id;

const reply = (q, who, id, body = "More detail") =>
  q("insert into feedback_replies (feedback_id, author, body) values ($1, $2, $3) returning id", [id, PERSON[who], body]);

const refused = (e) => e.code === "42501" || /row-level security|not_allowed/.test(e.message);

test("R1. the sender can reply while the item is open, and not once it is closed", async () => {
  await as(db, "wjsContributor", async (q, sys) => {
    for (const status of ["new", "in_review", "in_backlog"]) {
      const id = await item(sys, status);
      await reply(q, "wjsContributor", id);
    }
    const closed = await item(sys, "closed");
    await assert.rejects(reply(q, "wjsContributor", closed), refused);
  });
});

test("R2. administrators can reply to any item, closed or not", async () => {
  await as(db, "admin", async (q, sys) => {
    await reply(q, "admin", await item(sys, "new"), "Thanks, looking at it");
    await reply(q, "admin", await item(sys, "closed"), "Done in 0.2.0");
  });
});

test("R3. a status change with or without a note shows in the thread; same status with a note is a reply", async () => {
  await as(db, "admin", async (q, sys) => {
    const id = await item(sys);
    assert.equal((await q("select public.set_feedback_status($1, 'in_backlog', 'Added to the backlog') r", [id])).rows[0].r, "status_saved");
    assert.equal((await q("select public.set_feedback_status($1, 'closed', '  ') r", [id])).rows[0].r, "status_saved");
    assert.equal((await q("select public.set_feedback_status($1, 'closed', null) r", [id])).rows[0].r, "no_change");
    assert.equal((await q("select public.set_feedback_status($1, 'closed', 'One more thing') r", [id])).rows[0].r, "note_saved");
    const thread = (await q("select body, status_change from feedback_replies where feedback_id = $1 order by created_at", [id])).rows;
    assert.deepEqual(
      thread.map((r) => [r.status_change, r.body]),
      [["in_backlog", "Added to the backlog"], ["closed", null], [null, "One more thing"]],
    );
    assert.equal((await sys("select status from feedback where id = $1", [id])).rows[0].status, "closed");
  });
  await as(db, "wjsContributor", async (q, sys) => {
    const id = await item(sys);
    await assert.rejects(q("select public.set_feedback_status($1, 'closed', 'x')", [id]), refused);
    await assert.rejects(
      q("insert into feedback_replies (feedback_id, author, status_change) values ($1, $2, 'new')", [id, PERSON.wjsContributor]),
      refused,
    );
  });
  await as(db, "admin", async (q, sys) => {
    const id = await item(sys, "new");
    // A status entry must match the item's real status, so the thread cannot claim a change that did not happen.
    await assert.rejects(
      q("insert into feedback_replies (feedback_id, author, status_change) values ($1, $2, 'closed')", [id, PERSON.admin]),
      refused,
    );
  });
});

test("R4. only the sender and administrators read the thread", async () => {
  let id;
  await as(db, "wjsLeader", async (q, sys) => {
    id = await item(sys);
    await sys("insert into feedback_replies (feedback_id, author, body) values ($1, $2, 'Admin note')", [id, PERSON.admin]);
    assert.equal((await q("select count(*)::int n from feedback_replies where feedback_id = $1", [id])).rows[0].n, 0);
    await assert.rejects(reply(q, "wjsLeader", id), refused);
  });
  await as(db, "wjsContributor", async (q, sys) => {
    id = await item(sys);
    await sys("insert into feedback_replies (feedback_id, author, body) values ($1, $2, 'Admin note')", [id, PERSON.admin]);
    assert.equal((await q("select count(*)::int n from feedback_replies where feedback_id = $1", [id])).rows[0].n, 1);
  });
});

test("R5. replies are saved as yourself, never edited or deleted, and write the history", async () => {
  await as(db, "wjsContributor", async (q, sys) => {
    const id = await item(sys);
    await assert.rejects(
      q("insert into feedback_replies (feedback_id, author, body) values ($1, $2, 'x')", [id, PERSON.admin]),
      refused,
    );
    const rid = (await reply(q, "wjsContributor", id)).rows[0].id;
    await assert.rejects(q("update feedback_replies set body = 'changed' where id = $1", [rid]), (e) => e.code === "42501");
    await assert.rejects(q("delete from feedback_replies where id = $1", [rid]), (e) => e.code === "42501");
    const audited = (await sys("select count(*)::int n from audit_events where table_name = 'feedback_replies' and record_id = $1::text", [rid])).rows[0].n;
    assert.equal(audited, 1);
  });
  await as(db, "admin", async (q, sys) => {
    const rid = (await reply(q, "admin", await item(sys))).rows[0].id;
    await assert.rejects(q("delete from feedback_replies where id = $1", [rid]), (e) => e.code === "42501");
  });
});

test("R6. a reply cannot be empty or longer than 2,000 characters", async () => {
  await as(db, "wjsContributor", async (q, sys) => {
    const id = await item(sys);
    await assert.rejects(reply(q, "wjsContributor", id, "   "), (e) => e.code === "23514");
    await assert.rejects(reply(q, "wjsContributor", id, "x".repeat(2001)), (e) => e.code === "23514");
    await reply(q, "wjsContributor", id, "x".repeat(2000));
  });
});

test("R7. a sender's reply does not change the status", async () => {
  await as(db, "wjsContributor", async (q, sys) => {
    const id = await item(sys, "in_review");
    await reply(q, "wjsContributor", id);
    assert.equal((await sys("select status from feedback where id = $1", [id])).rows[0].status, "in_review");
  });
});
