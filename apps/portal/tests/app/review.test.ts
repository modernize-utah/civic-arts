// Tasks 4.4 to 4.6: screen rules for staff review, board scoring, and final reports (the database checks
// them again: see tests/db/review-board-final.test.mjs).
import { test } from "node:test";
import assert from "node:assert/strict";
import {
  bandIndex,
  boardWindow,
  changedKeys,
  finalFileName,
  finalPdfPath,
  memberScores,
  oneDecimal,
  reviewProblem,
  scoreText,
  scoreTone,
  varietyNote,
  type RubricCriterion,
} from "../../lib/annual/review.ts";

const rubric: RubricCriterion[] = [
  ...Array.from({ length: 9 }, (_, i) => ({ key: `w${i + 1}`, score: "wellness" as const, position: i + 1, title: `W${i + 1}`, prompt: "?" })),
  ...Array.from({ length: 9 }, (_, i) => ({ key: `i${i + 1}`, score: "impact" as const, position: i + 1, title: `I${i + 1}`, prompt: "?" })),
];
const fill = (w: number[], im: number[]) => Object.fromEntries([...w.map((v, i) => [`w${i + 1}`, v]), ...im.map((v, i) => [`i${i + 1}`, v])]);

test("score buttons: pink 0 to 4, gold 5 to 7, teal 8 to 10", () => {
  assert.deepEqual([0, 4, 5, 7, 8, 10].map(scoreTone), ["low", "low", "mid", "mid", "high", "high"]);
  assert.deepEqual([0, 2, 3, 4, 5, 6, 7, 8, 9, 10].map(bandIndex), [0, 0, 1, 1, 2, 2, 3, 3, 4, 4]);
  assert.equal(bandIndex(null), -1);
});

test("score math: averages of 9, 40% Wellness plus 60% Impact, one decimal", () => {
  const m = memberScores(rubric, fill([8, 8, 8, 8, 8, 8, 8, 8, 7], [9, 9, 9, 9, 9, 9, 9, 9, 9]));
  assert.equal(m.complete, true);
  assert.equal(m.left, 0);
  assert.equal(m.wellness.total, 71);
  assert.equal(scoreText(m.wellness.average), "7.9");
  assert.equal(scoreText(m.impact.average), "9.0");
  assert.equal(scoreText(m.overall), "8.6"); // 0.4 * 7.888 + 0.6 * 9 = 8.555
  assert.equal(oneDecimal(8.25), 8.3);
});

test("incomplete scorecards: no score until all 9 of a score are given", () => {
  const scores = fill([5, 5, 5, 5, 5, 5, 5, 5], [6, 6, 6, 6, 6, 6, 6, 6, 6]);
  const m = memberScores(rubric, scores);
  assert.equal(m.complete, false);
  assert.equal(m.left, 1);
  assert.equal(m.wellness.average, null);
  assert.equal(m.overall, null);
  assert.equal(scoreText(m.overall), "–");
  assert.equal(scoreText(m.impact.average), "6.0");
});

test("variety note: same score on all 9, or within 1 point; never for partial or spread scores", () => {
  assert.match(varietyNote(rubric, fill([10, 10, 10, 10, 10, 10, 10, 10, 10], []), "wellness") ?? "", /given 10 to all 9 Wellness/);
  assert.match(varietyNote(rubric, fill([], [7, 8, 7, 8, 8, 7, 7, 8, 8]), "impact") ?? "", /between 7 and 8/);
  assert.equal(varietyNote(rubric, fill([], [6, 8, 7, 8, 8, 7, 7, 8, 8]), "impact"), null);
  assert.equal(varietyNote(rubric, fill([5, 5, 5, 5, 5, 5, 5, 5], []), "wellness"), null);
});

test("board window by Utah day, both ends included", () => {
  assert.equal(boardWindow(null, "2027-03-01", "2027-02-20"), "unset");
  assert.equal(boardWindow("2027-02-20", "2027-03-01", "2027-02-19"), "before");
  assert.equal(boardWindow("2027-02-20", "2027-03-01", "2027-02-20"), "open");
  assert.equal(boardWindow("2027-02-20", "2027-03-01", "2027-03-01"), "open");
  assert.equal(boardWindow("2027-02-20", "2027-03-01", "2027-03-02"), "closed");
});

test("final PDF file name and storage path", () => {
  assert.equal(finalFileName("WJS", 2026, 1), "WJS 2026 Annual Report v1.pdf");
  assert.equal(finalFileName("A/B: Co", 2026, 2), "A B Co 2026 Annual Report v2.pdf");
  assert.equal(finalPdfPath("o1", 2026, 3), "o1/2026/v3.pdf");
});

test("what changed between versions ignores save times", () => {
  const a = { q1: { text: "x", updated_at: "1" }, q2: { text: "y" } };
  const b = { q1: { text: "x", updated_at: "2" }, q2: { text: "z" }, q3: { text: "new" } };
  assert.deepEqual(changedKeys(a, b), ["q2", "q3"]);
});

test("database refusals become plain words", () => {
  assert.equal(reviewProblem('P0001: has_replies'), "has_replies");
  assert.equal(reviewProblem("window_closed"), "window_closed");
  assert.equal(reviewProblem("permission denied for table"), "not_allowed");
  assert.equal(reviewProblem(undefined), "failed");
});
