// Task 7 checks (criteria in docs/tasks/task-7-criteria.md).
import { test } from "node:test";
import assert from "node:assert/strict";
import { checkFeedback, checkReply, cleanPagePath, hasNewReply, MAX_FEEDBACK_LENGTH, MAX_REPLY_LENGTH } from "@mc/portal-core/feedback";

test("5. a message is required, trimmed, and limited in length", () => {
  assert.deepEqual(checkFeedback("admin", "   "), { ok: false, msg: "feedback-empty" });
  assert.deepEqual(checkFeedback("board", "  Hello  "), { ok: true, body: "Hello", directedTo: "board" });
  assert.deepEqual(checkFeedback("admin", "x".repeat(MAX_FEEDBACK_LENGTH + 1)), { ok: false, msg: "feedback-too-long" });
  assert.equal(checkFeedback("admin", "x".repeat(MAX_FEEDBACK_LENGTH)).ok, true);
});

test("1. feedback goes only to administrators or the board", () => {
  assert.deepEqual(checkFeedback("everyone", "Hi"), { ok: false, msg: "invalid" });
  assert.deepEqual(checkFeedback(undefined, "Hi"), { ok: false, msg: "invalid" });
});

test("2. the attached page is a same-site path with no query string", () => {
  assert.equal(cleanPagePath("/people/123"), "/people/123");
  assert.equal(cleanPagePath("/people?msg=saved&email=a@example.com"), "/people");
  assert.equal(cleanPagePath("https://evil.example.com/x"), null);
  assert.equal(cleanPagePath("//evil.example.com"), null);
  assert.equal(cleanPagePath("/a\\b"), null);
  assert.equal(cleanPagePath("/<script>"), null);
  assert.equal(cleanPagePath(undefined), null);
});

// Page comment tool (draft criteria C1 to C8).
import { checkPageComment, cleanLocator } from "@mc/portal-core/feedback";

const good = {
  type: "fix",
  body: " Too narrow ",
  label: "Button:\n  Register",
  text: "Register",
  locator: "main > form:nth-of-type(2) > button",
  width: "1280",
};

test("C4. a page comment keeps a clean label, short text, and a safe locator", () => {
  const r = checkPageComment(good);
  assert.equal(r.ok, true);
  if (!r.ok) return;
  assert.equal(r.body, "Too narrow");
  assert.equal(r.label, "Button: Register");
  assert.equal(r.locator, "main > form:nth-of-type(2) > button");
  assert.equal(r.width, 1280);
});

test("C4. locators with anything but a plain CSS path are refused", () => {
  assert.equal(cleanLocator("#people-table > tbody > tr:nth-of-type(3)"), "#people-table > tbody > tr:nth-of-type(3)");
  assert.equal(cleanLocator('input[value="secret"]'), null);
  assert.equal(cleanLocator("a, img[src=x]"), null);
  assert.equal(cleanLocator("x".repeat(501)), null);
});

test("C5. picked text is cut to 200 characters; a bad type or missing label is refused", () => {
  const r = checkPageComment({ ...good, text: "y".repeat(500) });
  assert.ok(r.ok && r.text && r.text.length === 200);
  assert.deepEqual(checkPageComment({ ...good, type: "praise" }), { ok: false, msg: "invalid" });
  assert.deepEqual(checkPageComment({ ...good, label: "  " }), { ok: false, msg: "invalid" });
  assert.deepEqual(checkPageComment({ ...good, body: "" }), { ok: false, msg: "feedback-empty" });
});

test("R6. a reply is required and at most 2,000 characters", () => {
  assert.deepEqual(checkReply("  Thanks  "), { ok: true, body: "Thanks" });
  assert.deepEqual(checkReply("   "), { ok: false, msg: "reply-empty" });
  assert.deepEqual(checkReply(null), { ok: false, msg: "reply-empty" });
  assert.deepEqual(checkReply("x".repeat(MAX_REPLY_LENGTH + 1)), { ok: false, msg: "reply-too-long" });
  assert.equal(checkReply("x".repeat(MAX_REPLY_LENGTH)).ok, true);
});

test("R7. New reply shows when the sender wrote after the last administrator reply", () => {
  const e = (author: string, created_at: string) => ({ author, created_at, status_change: null });
  assert.equal(hasNewReply("s", []), false);
  assert.equal(hasNewReply("s", [e("s", "2026-11-05T10:00:00Z")]), true);
  assert.equal(hasNewReply("s", [e("s", "2026-11-05T10:00:00Z"), e("a", "2026-11-05T11:00:00Z")]), false);
  assert.equal(hasNewReply("s", [e("a", "2026-11-05T10:00:00Z"), e("s", "2026-11-05T11:00:00Z")]), true);
});
