// Task 7b: GitHub issue number on a feedback item (docs/tasks/task-7b-criteria.md, approved 2026-11-11).
import { test, before } from "node:test";
import assert from "node:assert/strict";
import { createDb, as, PERSON } from "./harness.mjs";

let db;
before(async () => {
  db = await createDb();
});

const item = async (sys, status = "in_review") =>
  (
    await sys(
      "insert into feedback (submitted_by, directed_to, body, status) values ($1, 'admin', 'Please add a filter', $2) returning id",
      [PERSON.wjsContributor, status],
    )
  ).rows[0].id;

const setIssue = (q, id, n) => q("select public.set_feedback_issue($1, $2) r", [id, n]);
const refused = (e) => e.code === "42501" || /row-level security|not_allowed/.test(e.message);

test("4, 6. an administrator sets, changes, and clears the issue number; the status is untouched", async () => {
  await as(db, "admin", async (q, sys) => {
    const id = await item(sys);
    assert.equal((await setIssue(q, id, 12)).rows[0].r, "issue_saved");
    assert.equal((await setIssue(q, id, 12)).rows[0].r, "no_change");
    assert.equal((await setIssue(q, id, 27)).rows[0].r, "issue_saved");
    assert.equal((await sys("select issue_number from feedback where id = $1", [id])).rows[0].issue_number, 27);
    assert.equal((await setIssue(q, id, null)).rows[0].r, "issue_cleared");
    const row = (await sys("select issue_number, status from feedback where id = $1", [id])).rows[0];
    assert.deepEqual(row, { issue_number: null, status: "in_review" });
    // No status entry was added to the thread.
    assert.equal((await sys("select count(*)::int n from feedback_replies where feedback_id = $1", [id])).rows[0].n, 0);
  });
});

test("4. 0 and negative numbers are refused, by the function and by the table", async () => {
  await as(db, "admin", async (q, sys) => {
    const id = await item(sys);
    await assert.rejects(setIssue(q, id, 0), /invalid_issue/);
    await assert.rejects(setIssue(q, id, -3), /invalid_issue/);
    await assert.rejects(sys("update feedback set issue_number = 0 where id = $1", [id]), (e) => e.code === "23514");
  });
});

test("4. only administrators can set it: sender, AO leader, CASWJ staff, and board are refused", async () => {
  for (const who of ["wjsContributor", "wjsLeader", "staff", "board"]) {
    await as(db, who, async (q, sys) => {
      const id = await item(sys);
      await assert.rejects(setIssue(q, id, 5), refused, who);
      // A direct update changes nothing either.
      await q("update feedback set issue_number = 5 where id = $1", [id]).catch(() => {});
      assert.equal((await sys("select issue_number from feedback where id = $1", [id])).rows[0].issue_number, null, who);
    });
  }
});

test("2. several items can share one issue", async () => {
  await as(db, "admin", async (q, sys) => {
    const a = await item(sys);
    const b = await item(sys);
    await setIssue(q, a, 40);
    await setIssue(q, b, 40);
    assert.equal((await sys("select count(*)::int n from feedback where issue_number = 40")).rows[0].n, 2);
  });
});

test("4. the change is kept in the change history, with who made it", async () => {
  await as(db, "admin", async (q, sys) => {
    const id = await item(sys);
    await setIssue(q, id, 8);
    const hist = (
      await sys(
        "select actor_person_id, before ->> 'issue_number' b, after ->> 'issue_number' a from audit_events where table_name = 'feedback' and record_id = $1::text and action = 'update'",
        [id],
      )
    ).rows;
    assert.deepEqual(hist, [{ actor_person_id: PERSON.admin, b: null, a: "8" }]);
  });
});
