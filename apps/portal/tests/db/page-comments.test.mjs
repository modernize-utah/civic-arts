// Page comment tool (Task 7 addition, draft criteria C1 to C8; prototype).
import { test, before } from "node:test";
import assert from "node:assert/strict";
import { createDb, as, PERSON } from "./harness.mjs";

let db;
before(async () => {
  db = await createDb();
});

const comment = (q, who, extra = {}) => {
  const v = {
    comment_type: "fix",
    target_label: "Button: Register",
    target_text: "Register",
    target_locator: "main > form > button",
    viewport_width: 1280,
    ...extra,
  };
  return q(
    `insert into feedback (submitted_by, directed_to, kind, body, page_path, release_version, comment_type, target_label, target_text, target_locator, viewport_width)
     values ($1, 'admin', 'page_comment', 'Make this button wider', '/people/new', '0.1.0 (local)', $2, $3, $4, $5, $6) returning id`,
    [PERSON[who], v.comment_type, v.target_label, v.target_text, v.target_locator, v.viewport_width],
  );
};

test("C1. anyone signed in can send a page comment; only they and administrators can read it", async () => {
  await as(db, "wjsContributor", async (q, sys) => {
    const id = (await comment(q, "wjsContributor")).rows[0].id;
    const mine = (await q("select target_label, target_locator, viewport_width from feedback where id = $1", [id])).rows[0];
    assert.equal(mine.target_label, "Button: Register");
    assert.equal(mine.target_locator, "main > form > button");
    assert.equal(mine.viewport_width, 1280);
  });
  await as(db, "wjsLeader", async (q, sys) => {
    await sys("insert into feedback (submitted_by, directed_to, kind, body, page_path, comment_type, target_label, target_locator) values ($1, 'admin', 'page_comment', 'x', '/', 'fix', 'Page title: Home', 'main > h1')", [PERSON.wjsContributor]);
    const seen = (await q("select count(*)::int n from feedback where kind = 'page_comment'")).rows[0].n;
    assert.equal(seen, 0, "an AO leader cannot read someone else's comment");
  });
  await as(db, "admin", async (q, sys) => {
    await sys("insert into feedback (submitted_by, directed_to, kind, body, page_path, comment_type, target_label, target_locator) values ($1, 'admin', 'page_comment', 'x', '/', 'fix', 'Page title: Home', 'main > h1')", [PERSON.wjsContributor]);
    assert.ok((await q("select count(*)::int n from feedback where kind = 'page_comment'")).rows[0].n >= 1);
  });
});

test("C4. a page comment needs its page, type, label, and locator; a plain message has none of them", async () => {
  await as(db, "wjsContributor", async (q) => {
    await assert.rejects(comment(q, "wjsContributor", { target_locator: null }), (e) => e.code === "23514");
    await assert.rejects(comment(q, "wjsContributor", { comment_type: null }), (e) => e.code === "23514");
    await assert.rejects(comment(q, "wjsContributor", { comment_type: "complaint" }), (e) => e.code === "23514");
    await assert.rejects(comment(q, "wjsContributor", { comment_type: "consider" }), (e) => e.code === "23514");
    await comment(q, "wjsContributor", { comment_type: "feedback" });
    await assert.rejects(
      q("insert into feedback (submitted_by, directed_to, body, target_label) values ($1, 'admin', 'Hi', 'Button: X')", [PERSON.wjsContributor]),
      (e) => e.code === "23514",
    );
  });
});

test("C5. the picked text and the message are limited in length", async () => {
  await as(db, "wjsContributor", async (q) => {
    await assert.rejects(comment(q, "wjsContributor", { target_text: "x".repeat(201) }), (e) => e.code === "23514");
    await assert.rejects(
      q("insert into feedback (submitted_by, directed_to, body) values ($1, 'admin', $2)", [PERSON.wjsContributor, "x".repeat(4001)]),
      (e) => e.code === "23514",
    );
  });
});

test("C6. administrators can mark a comment In backlog; nobody else can change its status", async () => {
  await as(db, "wjsContributor", async (q, sys) => {
    const id = (await comment(q, "wjsContributor")).rows[0].id;
    const r = await q("update feedback set status = 'in_backlog' where id = $1", [id]);
    assert.equal(r.affectedRows ?? 0, 0);
  });
  await as(db, "admin", async (q) => {
    const id = (await comment(q, "admin")).rows[0].id;
    await q("update feedback set status = 'in_backlog' where id = $1", [id]);
    assert.equal((await q("select status from feedback where id = $1", [id])).rows[0].status, "in_backlog");
  });
});
