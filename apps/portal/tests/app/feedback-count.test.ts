// Unresolved feedback count (docs/tasks/task-feedback-count-criteria.md).
import { test } from "node:test";
import assert from "node:assert/strict";
import { UNRESOLVED_STATUSES, attentionText, countText, feedbackLabel, totalCount } from "../../lib/feedback-count.ts";

test("only New and In review count as unresolved", () => {
  assert.deepEqual([...UNRESOLVED_STATUSES], ["new", "in_review"]);
});

test("the count shows up to 99, then 99+", () => {
  assert.equal(countText(1), "1");
  assert.equal(countText(99), "99");
  assert.equal(countText(100), "99+");
});

test("tooltip sentence: total, then each status that has items", () => {
  assert.equal(attentionText({ new: 0, inReview: 0 }), "");
  assert.equal(attentionText({ new: 1, inReview: 0 }), "1 item needs your attention: 1 new");
  assert.equal(attentionText({ new: 0, inReview: 1 }), "1 item needs your attention: 1 in review");
  assert.equal(attentionText({ new: 2, inReview: 1 }), "3 items need your attention: 2 new, 1 in review");
  assert.equal(attentionText({ new: 150, inReview: 100 }), "99+ items need your attention: 99+ new, 99+ in review");
});

test("screen readers hear the page name and the same sentence; at 0 the link is just Feedback", () => {
  assert.equal(feedbackLabel({ new: 0, inReview: 0 }), "Feedback");
  assert.equal(feedbackLabel({ new: 2, inReview: 1 }), "Feedback: 3 items need your attention: 2 new, 1 in review");
  assert.equal(totalCount({ new: 2, inReview: 1 }), 3);
});
