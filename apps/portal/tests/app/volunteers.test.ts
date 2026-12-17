// Task 2.7: reading a Volunteer Log or Clockify export on the device. Headings follow the real template and
// Clockify Import tab (read 2026-11-06); every name and email is a made-up example.com sample.
import { test } from "node:test";
import assert from "node:assert/strict";
import { detectKind, parseDate, parseHours, previewTotals, readVolunteers } from "@mc/portal-core/volunteers/volunteer-format";

const ORGS = [
  { id: "wjs", name: "West Jordan Symphony", short_name: "WJS" },
  { id: "wjyt", name: "West Jordan Youth Theatre", short_name: "WJYT" },
];
const CATS = ["Front of House", "Event Setup", "Rehearsal", "Other"];
const YEAR = { starts_on: "2026-01-01", ends_on: "2026-12-31" };
const TODAY = "2026-11-06";
const q = (s: string) => (/[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s);
const csv = (head: string[], rows: Record<string, string>[]) =>
  [head.map(q).join(","), ...rows.map((r) => head.map((h) => q(r[h] ?? "")).join(","))].join("\r\n");

const LOG = ["Date", "Project / Event", "Volunteer", "Group / Organization", "Task Category", "Entry Method", "Start Time", "End Time",
  "Manual Hours", "Hours", "Rate Type", "Hourly Rate", "In-Kind Value", "Tags", "Entered By", "Date Entered", "Notes", "Volunteer ID"];
const CLOCKIFY = ["Project", "Client", "Description", "Task", "User", "Group", "Email", "Tags", "Billable", "Start Date", "Start Time",
  "End Date", "End Time", "Duration (h)", "Duration (decimal)", "Billable Rate (USD)", "Billable Amount (USD)", "Date of creation"];

const read = (text: string) => readVolunteers("v.csv", text.length, text, YEAR, ORGS, CATS, TODAY);

test("dates and hours in the forms the sheet and Clockify use", () => {
  assert.equal(parseDate("2026-03-01"), "2026-03-01");
  assert.equal(parseDate("3/1/2026"), "2026-03-01");
  assert.equal(parseDate("2/30/2026"), null);
  assert.equal(parseHours("2.5"), 2.5);
  assert.equal(parseHours("1:30:00"), 1.5);
  assert.equal(parseHours("abc"), null);
  assert.equal(detectKind(LOG), "log");
  assert.equal(detectKind(CLOCKIFY), "clockify");
  assert.equal(detectKind(["Name", "Email"]), null);
});

test("Volunteer Log: rows become entries; rate and in-kind columns are never read; problems name the row", () => {
  const text = csv(LOG, [
    { Date: "2026-03-01", "Project / Event": "General - WJS", Volunteer: "Sample Adult", "Group / Organization": "West Jordan Symphony", "Task Category": "Front of House", Hours: "2", "In-Kind Value": "70.94", "Entered By": "Sample Coordinator" },
    { Date: "2026-03-02", Volunteer: "Sample Adult", "Group / Organization": "WJS", "Task Category": "Event Setup", "Start Time": "6:00 PM", "End Time": "7:30 PM" },
    { Date: "2026-03-03", Volunteer: "Sample Adult", "Group / Organization": "Nobody", "Task Category": "Event Setup", Hours: "1" },
    { Date: "2027-01-01", Volunteer: "Sample Adult", "Group / Organization": "WJS", "Task Category": "Event Setup", Hours: "1" },
    { Date: "2026-03-01", "Project / Event": "General - WJS", Volunteer: "Sample Adult", "Group / Organization": "West Jordan Symphony", "Task Category": "Front of House", Hours: "2" },
    { Date: "2026-03-04", Volunteer: "Sample Adult", "Group / Organization": "WJS", "Task Category": "Juggling", Hours: "1" },
  ]);
  const r = read(text);
  assert.ok(r.ok);
  if (!r.ok) return;
  assert.equal(r.kind, "log");
  assert.deepEqual(r.entries.map((e) => [e.row, e.hours, e.category]), [[2, 2, "Front of House"], [3, 1.5, "Event Setup"]]);
  assert.equal(r.entries[0].entered_by, "Sample Coordinator");
  assert.deepEqual(r.problems.map((p) => [p.row, p.reason]), [
    [4, 'Unknown organization "Nobody"'],
    [5, "Date outside the chosen year"],
    [6, "Repeats row 2"],
    [7, 'Unknown task category "Juggling"'],
  ]);
  assert.equal(JSON.stringify(r.entries).includes("70.94"), false);
});

test("Clockify: tags carry the organization, the task category, and the Youth mark", () => {
  const text = csv(CLOCKIFY, [
    { Project: "Spring Concert", User: "Sample Adult", Email: "Adult@Example.com", Tags: "WJS, Front of House", "Start Date": "03/01/2026", "Duration (decimal)": "2.00" },
    { Project: "Spring Show", User: "Sample Kid One", Email: "kid1@example.com", Tags: "WJYT, Rehearsal, Youth", "Start Date": "03/02/2026", "Duration (decimal)": "3" },
    { Project: "Spring Show", User: "Sample Kid Two", Email: "kid2@example.com", Tags: "WJYT, Rehearsal, Youth", "Start Date": "03/02/2026", "Duration (decimal)": "1" },
    { Project: "Spring Show", User: "Sample Kid One", Email: "kid1@example.com", Tags: "WJYT, Event Setup, Youth", "Start Date": "03/03/2026", "Duration (h)": "1:30:00" },
    { Project: "x", User: "Sample Adult", Email: "adult@example.com", Tags: "Front of House", "Start Date": "03/04/2026", "Duration (decimal)": "1" },
    { Project: "x", User: "Sample Adult", Email: "adult@example.com", Tags: "WJS, WJYT, Other", "Start Date": "03/04/2026", "Duration (decimal)": "1" },
    { Project: "x", User: "Sample Adult", Email: "adult@example.com", Tags: "WJS", "Start Date": "03/04/2026", "Duration (decimal)": "1" },
  ]);
  const r = read(text);
  assert.ok(r.ok);
  if (!r.ok) return;
  assert.equal(r.kind, "clockify");
  const [adult, k1, k2, k1again] = r.entries;
  assert.deepEqual([adult.org, adult.email, adult.name, adult.youth], ["wjs", "adult@example.com", "Sample Adult", null]);
  assert.deepEqual([k1.org, k1.name, k1.email, k1.youth], ["wjyt", null, null, "Youth 1"]);
  assert.equal(k2.youth, "Youth 2");
  assert.equal(k1again.youth, "Youth 1", "the same youth keeps the same number");
  assert.equal(k1again.hours, 1.5);
  assert.equal(JSON.stringify(r.entries).includes("Kid"), false, "no youth name leaves the device");
  assert.equal(JSON.stringify(r.entries).includes("kid1@"), false, "no youth email leaves the device");
  assert.deepEqual(r.problems.map((p) => p.reason), ["No organization tag", "More than one organization tag", "No task category tag"]);
  assert.equal(r.youthCount, 2);
});

test("preview totals: hours, entries, and different volunteers per organization", () => {
  const t = previewTotals([
    { org: "wjs", date: "2026-03-01", project: null, category: "Other", hours: 2, name: "A", email: "a@example.com", youth: null, entered_by: null, row: 2 },
    { org: "wjs", date: "2026-04-01", project: null, category: "Other", hours: 1.25, name: "A", email: "a@example.com", youth: null, entered_by: null, row: 3 },
    { org: "wjs", date: "2026-04-02", project: null, category: "Rehearsal", hours: 1, name: "B", email: null, youth: null, entered_by: null, row: 4 },
  ]).get("wjs")!;
  assert.equal(t.hours, 4.25);
  assert.equal(t.entries, 3);
  assert.equal(t.volunteers, 2);
  assert.equal(t.months.get("2026-04"), 2.25);
});

test("files that are not volunteer files are refused", () => {
  const t = "Name,Email\r\nA,a@example.com";
  assert.deepEqual(read(t), { ok: false, problem: "not-volunteer-file" });
});
