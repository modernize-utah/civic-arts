// Tasks 4.1 to 4.3: screen rules for the check-in and the annual report (the database checks them again).
import { test } from "node:test";
import assert from "node:assert/strict";
import {
  annualDraftKey,
  checkinDueOn,
  answerProblem,
  checkinDraftKey,
  fillPrompt,
  formKey,
  monthValue,
  parseAnswer,
  parseMonth,
  photoCredit,
  photoProblem,
  toForm,
} from "@mc/portal-core/annual/format";
import { DRAFT_PREFIX } from "@mc/portal-core/reporting/reporting-format";
import { daysLeft, daysLeftText } from "../../lib/annual/review.ts";
import { MESSAGES } from "@mc/portal-core/admin/messages";

test("fiscal years in the questions follow the template (Dillon 2026-11-10)", () => {
  assert.equal(fillPrompt("approved budget for the {fy_current} fiscal year", 2026), "approved budget for the July 2026 to June 2027 fiscal year");
  assert.equal(fillPrompt("proposed budget for the {fy_next} fiscal year", 2026), "proposed budget for the July 2027 to June 2028 fiscal year");
  assert.equal(fillPrompt("in {year}, and in {next_year}", 2026), "in 2026, and in 2027");
});

test("whole numbers only; empty is not zero", () => {
  assert.deepEqual(parseAnswer("number", toForm("number", null)), { ok: true, value: { number: null } });
  assert.deepEqual(parseAnswer("number", { text: "1,200", entries: [], venues: {} }), { ok: true, value: { number: 1200 } });
  assert.equal(parseAnswer("number", { text: "2.5", entries: [], venues: {} }).ok, false);
  assert.equal(parseAnswer("number", { text: "-1", entries: [], venues: {} }).ok, false);
});

test("text up to 3,000 characters; entries drop blanks; venues drop empty choices", () => {
  assert.equal(parseAnswer("text", { text: "x".repeat(3001), entries: [], venues: {} }).ok, false);
  assert.deepEqual(parseAnswer("text", { text: "  ", entries: [], venues: {} }), { ok: true, value: { text: null, doc: null } });
  assert.deepEqual(parseAnswer("entries", { text: "", entries: ["a", " ", "b"], venues: {} }), { ok: true, value: { entries: ["a", "b"] } });
  assert.deepEqual(parseAnswer("venue_capacity", { text: "", entries: [], venues: { v1: "near", v2: "" } }), { ok: true, value: { venues: { v1: "near" } } });
  assert.equal(toForm("entries", { entries: ["one"] }, 3).entries.length, 3);
  assert.equal(formKey("entries", toForm("entries", { entries: ["one"] }, 3)), formKey("entries", { text: "", entries: ["one", "", ""], venues: {} }));
});

test("drafts use the Task 2.3 prefix, so sign-out clears them", () => {
  assert.ok(checkinDraftKey("o", 2026, 12).startsWith(DRAFT_PREFIX));
  assert.ok(annualDraftKey("o", 2026).startsWith(DRAFT_PREFIX));
});

test("refusals become plain words", () => {
  assert.equal(answerProblem("section_locked"), "section_locked");
  assert.equal(answerProblem("new row violates row-level security"), "not_allowed");
  assert.equal(answerProblem("anything else"), "failed");
  assert.equal(photoProblem("photo_type"), "photo_type");
  assert.equal(photoCredit("Sample Photographer"), "Photo: Sample Photographer");
});

test("month choices", () => {
  assert.deepEqual(parseMonth("2026-12"), { year: 2026, month: 12 });
  assert.equal(parseMonth("2026-13"), null);
  assert.equal(parseMonth(undefined), null);
  assert.equal(monthValue(2027, 1), "2027-01");
});

test("every message code the new pages send has words", () => {
  for (const k of ["checkin-submitted", "checkin-empty-answers", "checkin-photographer-missing", "checkin-reopened", "section-approved",
    "section-unlocked", "section-answers-missing", "annual-submitted", "annual-closed", "annual-sections-not-approved", "annual-reopened",
    "year-saved", "question-saved", "question-invalid", "annual-bad-url", "annual-not-open", "annual-nothing-to-reopen"]) {
    assert.ok(MESSAGES[k], k);
  }
});

test("due date matches the database: second Wednesday of the next month", () => {
  assert.equal(checkinDueOn(2026, 10), "2026-11-11");
  assert.equal(checkinDueOn(2026, 11), "2026-12-09");
  assert.equal(checkinDueOn(2026, 12), "2027-01-13");
  assert.equal(checkinDueOn(2027, 8), "2027-09-08");
});

// Step 12 (FLD-15): written answers carry a document; the compare key and the limit use it.
test("rich text answers: old plain answers load without looking changed; empty is no answer", async () => {
  const { textToDoc, docKey } = await import("@mc/portal-core/annual/rich-text");
  const old = toForm("text", { text: "line one\nline two" });
  assert.deepEqual(old.doc, textToDoc("line one\nline two"));
  const editorCopy = { type: "doc", content: [
    { type: "paragraph", attrs: { indent: 0 }, content: [{ type: "text", text: "line one" }] },
    { type: "paragraph", attrs: { indent: 0 }, content: [{ type: "text", text: "line two" }] },
  ] };
  assert.equal(formKey("text", { ...old, doc: editorCopy as never }), formKey("text", old));
  assert.equal(formKey("text", toForm("text", null)), "");
  assert.equal(formKey("text", { text: "", entries: [], venues: {}, doc: { type: "doc", content: [{ type: "paragraph" }] } }), "");
  assert.equal(formKey("text", toForm("text", { text: "a" })), docKey(textToDoc("a")));
});

test("rich text answers: parse gives the cleaned document and its plain text, and keeps the 3,000 limit", () => {
  const doc = { type: "doc", content: [{ type: "bulletList", content: [{ type: "listItem", content: [
    { type: "paragraph", content: [{ type: "text", text: "Bold", marks: [{ type: "bold" }, { type: "strike" }] }] }] }] }] };
  assert.deepEqual(parseAnswer("text", { text: "", entries: [], venues: {}, doc: doc as never }), { ok: true, value: {
    text: "• Bold",
    doc: { type: "doc", content: [{ type: "bulletList", content: [{ type: "listItem", content: [
      { type: "paragraph", content: [{ type: "text", text: "Bold", marks: [{ type: "bold" }] }] }] }] }] },
  } });
  assert.deepEqual(parseAnswer("text", { text: "", entries: [], venues: {}, doc: { type: "doc", content: [{ type: "paragraph" }] } }),
    { ok: true, value: { text: null, doc: null } });
  const long = { type: "doc", content: [{ type: "paragraph", content: [{ type: "text", text: "x".repeat(3001) }] }] };
  assert.equal(parseAnswer("text", { text: "", entries: [], venues: {}, doc: long as never }).ok, false);
  assert.equal(answerProblem("bad_format"), "bad_format");
  // Too much formatting is refused with the typing kept, never saved as an empty answer.
  const content = Array.from({ length: 1200 }, (_, i) => ({ type: "text", text: "ab", marks: [{ type: i % 2 ? "bold" : "italic" }] }));
  const heavy = parseAnswer("text", { text: "", entries: [], venues: {}, doc: { type: "doc", content: [{ type: "paragraph", content }] } as never });
  assert.equal(heavy.ok, false);
  assert.notEqual(formKey("text", { text: "", entries: [], venues: {}, doc: { type: "doc", content: [{ type: "paragraph", content }] } as never }), "");
});

// Step 16: days left to the deadline, counted in Utah calendar days.
test("days left counts Utah calendar days to the deadline", () => {
  // Deadline January 31, 2027, 11:59 PM in Utah (MST, UTC-7).
  const deadline = "2027-02-01T06:59:00Z";
  assert.equal(daysLeft(deadline, new Date("2027-01-19T19:00:00Z")), 12);
  assert.equal(daysLeft(deadline, new Date("2027-01-23T19:00:00Z")), 8);
  assert.equal(daysLeft(deadline, new Date("2027-01-24T19:00:00Z")), 7);
  // 11:30 PM on January 30 in Utah is already January 31 in UTC: still 1 day.
  assert.equal(daysLeft(deadline, new Date("2027-01-31T06:30:00Z")), 1);
  // Five minutes after midnight on the deadline day.
  assert.equal(daysLeft(deadline, new Date("2027-01-31T07:05:00Z")), 0);
  // At or after the deadline: nothing.
  assert.equal(daysLeft(deadline, new Date(deadline)), null);
  assert.equal(daysLeft(deadline, new Date("2027-02-02T19:00:00Z")), null);

  // A 12:00 AM deadline (February 1) is due the day before.
  const midnight = "2027-02-01T07:00:00Z";
  assert.equal(daysLeft(midnight, new Date("2027-01-31T19:00:00Z")), 0);
  assert.equal(daysLeft(midnight, new Date("2027-01-30T19:00:00Z")), 1);

  // Across daylight saving: spring forward on March 14, 2027; fall back on November 1, 2026.
  const spring = "2027-03-15T23:00:00Z"; // March 15, 5:00 PM MDT
  assert.equal(daysLeft(spring, new Date("2027-03-14T06:30:00Z")), 2); // March 13, 11:30 PM MST
  assert.equal(daysLeft(spring, new Date("2027-03-14T07:30:00Z")), 1); // March 14, 12:30 AM MST
  const fall = "2026-11-03T00:00:00Z"; // November 2, 5:00 PM MST
  assert.equal(daysLeft(fall, new Date("2026-11-01T05:30:00Z")), 2); // October 31, 11:30 PM MDT
  assert.equal(daysLeft(fall, new Date("2026-11-02T06:30:00Z")), 1); // November 1, 11:30 PM MST

  assert.equal(daysLeftText(12), "12 days left");
  assert.equal(daysLeftText(1), "1 day left");
  assert.equal(daysLeftText(0), "Due today");
});
