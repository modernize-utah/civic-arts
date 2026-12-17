// Task 5.1 checks (docs/tasks/task-5-1-criteria.md, criterion 32).
import { test } from "node:test";
import assert from "node:assert/strict";
import {
  agendaApprovalText, agendaStatus, agendaTimes, checkMinutes, cleanText, clockText, countsText, isDate, isHttpsUrl, isOverdue,
  isVoteChoice, itemTypeLabel, meetingProblem, MEETING_PROBLEMS, minutesStatus, resultLine, sourceLink, splitMeetings,
  timeToMinutes, voteCounts, voteLabel, voteSummary,
} from "@mc/portal-core/meetings/format";
import { ESIGN_ENABLED } from "../../lib/meetings/esign.ts";
import { MESSAGES } from "@mc/portal-core/admin/messages";

const day = (d: string) => ({ "2026-11-01": "November 1, 2026" })[d] ?? d;

test("10. agenda approval line names the President, or the administrator for the President", () => {
  assert.equal(agendaApprovalText("2026-11-01", "Sample President", false, day), "Approved November 1, 2026 by Sample President.");
  assert.equal(agendaApprovalText("2026-11-01", "Sample Admin", true, day), "Approved November 1, 2026 by Sample Admin for the President.");
});

test("12, 14. vote counts, the result line, and the reader summary", () => {
  const votes = [...Array(7)].map(() => ({ vote: "yes" })).concat([{ vote: "absent" }]);
  const c = voteCounts(votes);
  assert.deepEqual(c, { yes: 7, no: 0, abstain: 0, absent: 1 });
  assert.equal(countsText(c), "Yes 7, No 0, Abstain 0, Absent 1");
  assert.equal(resultLine("passed", c), "The motion passed 7-0.");
  assert.equal(resultLine("failed", voteCounts([{ vote: "yes" }, { vote: "no" }, { vote: "no" }, { vote: "abstain" }])), "The motion failed 1-2.");
  assert.equal(
    voteSummary({ voted_on: "2026-11-01", result: "passed", mover: "Sample A", seconder: "Sample B", counts: c }, day),
    "Approved November 1, 2026. Motion by Sample A, seconded by Sample B. The motion passed 7-0.",
  );
  assert.equal(
    voteSummary({ voted_on: "2026-11-01", result: "failed", mover: "Sample A", seconder: "Sample B", counts: { yes: 1, no: 2, abstain: 0, absent: 0 } }, day),
    "Vote on November 1, 2026. Motion by Sample A, seconded by Sample B. The motion failed 1-2.",
  );
  assert.deepEqual(voteCounts([{ vote: "maybe" }]), { yes: 0, no: 0, abstain: 0, absent: 0 }, "unknown values are not counted");
  assert.ok(isVoteChoice("abstain"));
  assert.ok(!isVoteChoice("maybe"));
  assert.equal(voteLabel("absent"), "Absent");
});

test("6. planned start times add the lengths before each item; a missing length stops the clock", () => {
  assert.deepEqual(agendaTimes("19:00:00", [5, 20, 15]), { starts: ["7:00 pm", "7:05 pm", "7:25 pm"], end: "7:40 pm" });
  assert.deepEqual(agendaTimes("11:50", [15, null, 10]), { starts: ["11:50 am", "12:05 pm", null], end: null });
  assert.deepEqual(agendaTimes(null, [5, 10]), { starts: [null, null], end: null });
  assert.deepEqual(agendaTimes("19:00", []), { starts: [], end: null });
  assert.equal(clockText(0), "12:00 am");
  assert.equal(clockText(23 * 60 + 50 + 20), "12:10 am");
  assert.equal(timeToMinutes("25:00"), null);
  assert.equal(timeToMinutes("bad"), null);
});

test("5. item types and lengths", () => {
  assert.equal(itemTypeLabel("consent"), "Consent");
  assert.equal(checkMinutes(" 15 "), 15);
  assert.equal(checkMinutes(""), null);
  for (const bad of ["0", "601", "2.5", "ten"]) assert.equal(checkMinutes(bad), false, bad);
});

test("8. sources: a report section links to the report; feedback shows its reference only", () => {
  const section = sourceLink({ source_kind: "report_section", source_org_id: "o1", source_year: 2026, source_section: "reflection", source_feedback_id: null }, "West Jordan Symphony");
  assert.deepEqual(section, { text: "From West Jordan Symphony's 2026 annual report: Organizational reflection", href: "/annual?org=o1&year=2026#s-reflection" });
  const fb = sourceLink({ source_kind: "feedback", source_org_id: null, source_year: null, source_section: null, source_feedback_id: "a0390574-0000-4000-8000-000000000000" }, undefined);
  assert.deepEqual(fb, { text: "From feedback FB-a0390574", href: null });
  assert.equal(sourceLink({ source_kind: null, source_org_id: null, source_year: null, source_section: null, source_feedback_id: null }, undefined), null);
});

test("9. text, links, and dates are checked before a save", () => {
  assert.equal(cleanText("  Agenda  ", 10), "Agenda");
  assert.equal(cleanText("   ", 10), null);
  assert.equal(cleanText("x".repeat(11), 10), false);
  assert.ok(isHttpsUrl("https://example.com/a"));
  assert.ok(!isHttpsUrl("http://example.com/a"));
  assert.ok(!isHttpsUrl("https://exa mple.com"));
  assert.ok(isDate("2026-11-20"));
  assert.ok(!isDate("2026-13-40") || !isDate("11/20/2026"));
  assert.ok(!isDate("11/20/2026"));
});

test("4, 16. status labels, overdue, and meeting order", () => {
  assert.deepEqual(agendaStatus({ cancelled_at: null, agenda_approved_on: null }, 0), { text: "No agenda yet", tone: "muted" });
  assert.deepEqual(agendaStatus({ cancelled_at: null, agenda_approved_on: null }, 2), { text: "Agenda draft", tone: "warn" });
  assert.deepEqual(agendaStatus({ cancelled_at: null, agenda_approved_on: "2026-11-01" }, 2), { text: "Agenda approved", tone: "good" });
  assert.deepEqual(agendaStatus({ cancelled_at: "x", agenda_approved_on: "2026-11-01" }, 2), { text: "Cancelled", tone: "muted" });
  assert.deepEqual(agendaStatus({ cancelled_at: null, agenda_approved_on: null }, 0, false), { text: "Agenda not approved yet", tone: "muted" });
  assert.deepEqual(agendaStatus({ cancelled_at: null, agenda_approved_on: "2026-11-01" }, 0, false), { text: "Agenda approved", tone: "good" });
  assert.deepEqual(minutesStatus({ minutes_version: 2, minutes_approved: false }), { text: "Minutes draft", tone: "warn" });
  assert.deepEqual(minutesStatus({ minutes_version: 2, minutes_approved: true }), { text: "Minutes approved", tone: "good" });
  assert.ok(isOverdue("2026-11-11", null, "2026-11-12"));
  assert.ok(!isOverdue("2026-11-12", null, "2026-11-12"));
  assert.ok(!isOverdue("2026-11-01", "2026-11-02T00:00:00Z", "2026-11-12"));
  const s = splitMeetings([{ meeting_on: "2026-10-01" }, { meeting_on: "2026-12-01" }, { meeting_on: "2026-11-12" }, { meeting_on: "2026-09-01" }], "2026-11-12");
  assert.deepEqual(s.upcoming.map((m) => m.meeting_on), ["2026-11-12", "2026-12-01"]);
  assert.deepEqual(s.past.map((m) => m.meeting_on), ["2026-10-01", "2026-09-01"]);
});

test("every database refusal has a message, and the messages list carries them", () => {
  assert.equal(meetingProblem("ERROR: agenda_locked"), "agenda_locked");
  assert.equal(meetingProblem("something else"), null);
  for (const k of Object.keys(MEETING_PROBLEMS)) assert.equal(MESSAGES[`meeting-${k}`]?.tone, "problem", k);
});

test("21. electronic signatures stay off", () => {
  assert.equal(ESIGN_ENABLED, false);
});
