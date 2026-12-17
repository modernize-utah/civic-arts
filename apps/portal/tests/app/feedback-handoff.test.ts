// Task 7b checks (docs/tasks/task-7b-criteria.md, approved 2026-11-11).
import { test } from "node:test";
import assert from "node:assert/strict";
import { checkIssueNumber, feedbackRef, handoffText, issueUrl, type HandoffItem } from "@mc/portal-core/feedback";

const message: HandoffItem = {
  id: "3f2a9c1e-1111-4222-8333-444455556666",
  kind: "message",
  comment_type: null,
  page_path: "/budgets",
  target_label: null,
  release_version: "0.11.1 (15768e2)",
  created_at: "2026-11-10T18:04:00Z",
  status: "in_review",
  issue_number: null,
  body: 'The "Projected" column\nshould come first.',
};

// What the page passes in: the row also carries the sender, which must never reach the text.
const withSender = { ...message, sender: { display_name: "Sample Test Chair" }, target_text: "Sample Test Chair" };

test("2. a message handoff holds each field and the body unchanged", () => {
  const t = handoffText(withSender, []);
  for (const part of [
    "Reference: FB-3f2a9c1e",
    "Kind: Message",
    "Page: /budgets",
    "Version: 0.11.1 (15768e2)",
    "Sent: 2026-11-10",
    "Status: In review",
    "Issue: none yet",
    'The "Projected" column\nshould come first.',
  ]) assert.ok(t.includes(part), part);
  assert.ok(!t.includes("Element:"));
});

test("2, decision 3. never the sender's name, email, or the picked page text", () => {
  const t = handoffText({ ...withSender, kind: "page_comment", comment_type: "fix", target_label: "Button: Save" }, []);
  assert.ok(!t.includes("Sample Test Chair"));
  assert.ok(!/@/.test(t));
});

test("2. a page comment adds its type and the part of the page", () => {
  const t = handoffText({ ...message, kind: "page_comment", comment_type: "fix", target_label: "Table: Budget lines", issue_number: 12 }, []);
  assert.ok(t.includes("Kind: Page comment (Fix)"));
  assert.ok(t.includes("Element: Table: Budget lines"));
  assert.ok(t.includes("Issue: #12"));
});

test("2. administrator notes come through with their dates and status changes", () => {
  const t = handoffText(message, [
    { created_at: "2026-11-11T09:00:00Z", body: null, status_change: "in_review" },
    { created_at: "2026-11-11T10:00:00Z", body: "Seen on phone width too", status_change: null },
  ]);
  assert.ok(t.includes("Administrator notes:\n- 2026-11-11, status changed to In review\n- 2026-11-11: Seen on phone width too"));
});

test("3. the first line tells the session what to do and is not an approval", () => {
  const first = handoffText(message, []).split("\n")[0];
  assert.match(first, /^Portal feedback for development\./);
  assert.match(first, /not an approval/);
});

test("4. the issue number is a whole number, 1 or more; empty clears it", () => {
  assert.deepEqual(checkIssueNumber(""), { ok: true, issue: null });
  assert.deepEqual(checkIssueNumber("  "), { ok: true, issue: null });
  assert.deepEqual(checkIssueNumber("12"), { ok: true, issue: 12 });
  assert.deepEqual(checkIssueNumber(" #27 "), { ok: true, issue: 27 });
  for (const bad of ["0", "-3", "1.5", "abc", "12a", "9999999999", undefined]) {
    assert.deepEqual(checkIssueNumber(bad), { ok: false, msg: "issue-invalid" }, String(bad));
  }
});

test("5. the link goes to the issue on GitHub; the reference is short", () => {
  assert.equal(issueUrl(12), "https://github.com/caswj-admin/caswj-portal/issues/12");
  assert.equal(feedbackRef(message.id), "FB-3f2a9c1e");
});

test("2. dates are Utah dates: an evening item is not shown as the next day", () => {
  const t = handoffText({ ...message, created_at: "2026-11-11T04:30:00Z" }, [
    { created_at: "2026-11-12T05:00:00Z", body: "Late note", status_change: null },
  ]);
  assert.ok(t.includes("Sent: 2026-11-10"));
  assert.ok(t.includes("- 2026-11-11: Late note"));
});
