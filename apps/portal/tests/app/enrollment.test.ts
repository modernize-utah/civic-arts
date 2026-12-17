// Task 2.4b: counting the website's participant export on the device. Every row is a made-up sample.
import { test } from "node:test";
import assert from "node:assert/strict";
import {
  BREAKDOWNS,
  COLUMNS,
  countEnrollment,
  ENROLLMENT_PROBLEMS,
  enrollmentProblem,
  splitChoices,
  type Count,
} from "@mc/portal-core/reporting/enrollment-format";
import { MESSAGES } from "@mc/portal-core/admin/messages";

// The heading row Dillon supplied (2026-11-06), in its order, with a few made-up rows.
const HEAD = [
  "First Name", "ID", "Created date", "Updated date", "Owner", "Age Range", "West Jordan Resident (True/False)",
  "Code of Conduct Acknowledged", "Code of Conduct Acknowledgment Date", "Media Release Agreement", "Internal Notes",
  "Comp Ticket Notifications (True/False)", "Volunteer Opportunity Notifications (True/False)",
  "Data Use Acknowledgment (True/False)", "Parent/Guardian Confirmation", "Accessibility or Accommodation Needs",
  "Primary Participant Role(s)", "Zip Code", "Initial Enrollment Date", "Communications Changed Date", "Past Programs",
  "Media Release Date", "Data Use Date", "Renewal Token", "Renewal Token Expiration", "Military/Veteran Status",
  "Last Name", "Email Address", "Phone Number", "Emergency Contact First and Last Name", "Emergency Contact Phone Number",
  "Emergency Contact Relation to Participant", "Program(s) Participating In", "Enrollment Years", "Communications Status",
  "Last Confirmed Date", "Program Feedback", "Feedback Sharing Permission", "How Heard About CASWJ",
  "Fundraising Committee Interest", "Other Program",
];

const q = (s: string) => `"${s.replace(/"/g, '""')}"`;
function row(p: { id: string; first?: string; email?: string; age?: string; resident?: string; roles?: string; zip?: string; programs?: string; years?: string; heard?: string }) {
  const v: Record<string, string> = {
    "First Name": p.first ?? "Sample",
    ID: p.id,
    "Age Range": p.age ?? "35 to 54",
    "West Jordan Resident (True/False)": p.resident ?? "true",
    "Primary Participant Role(s)": p.roles ?? '["Musician"]',
    "Zip Code": p.zip ?? "84084",
    "Email Address": p.email ?? `${p.id}@example.test`,
    "Program(s) Participating In": p.programs ?? '["West Jordan Symphony"]',
    "Enrollment Years": p.years ?? '["2026"]',
    "How Heard About CASWJ": p.heard ?? "",
    "Accessibility or Accommodation Needs": "Sample need that must never be read",
  };
  return HEAD.map((h) => q(v[h] ?? "")).join(",");
}
const csv = (...rows: string[]) => [HEAD.map(q).join(","), ...rows].join("\r\n");
const WJS = { name: "West Jordan Symphony", kind: "ao" as const };
const CASWJ = { name: "Cultural Arts Society of West Jordan", kind: "society" as const };
const get = (counts: Count[], role: string, category = "all") => counts.find((c) => c.role === role && c.category === category)?.value;

test("12 (decision). several choices in one cell: the website's bracketed list, or a plain list", () => {
  assert.deepEqual(splitChoices('["West Jordan Community Band","West Jordan Symphony","West Jordan Winds"]'), [
    "West Jordan Community Band",
    "West Jordan Symphony",
    "West Jordan Winds",
  ]);
  assert.deepEqual(splitChoices('["Other"]'), ["Other"]);
  assert.deepEqual(splitChoices("Musician, Actor"), ["Musician", "Actor"]);
  assert.deepEqual(splitChoices(""), []);
});

test("6. counts one organization and year; several programs count in each; roles may exceed the total", () => {
  const r = countEnrollment(
    csv(
      row({ id: "a1", programs: '["West Jordan Community Band","West Jordan Symphony","West Jordan Winds"]', roles: '["Musician","Volunteer"]', heard: '["Friend or family","School"]' }),
      row({ id: "a2", age: "13 to 17", resident: "false", zip: "84118", roles: '["Crew or tech"]' }),
      row({ id: "a3", programs: '["West Jordan Youth Theatre"]' }),
      row({ id: "a4", years: '["2025"]' }),
      row({ id: "a5", zip: "84084-1234", heard: '["Social media"]' }),
    ),
    WJS,
    2026,
  );
  assert.ok(r.ok);
  if (!r.ok) return;
  assert.equal(r.counted, 3);
  assert.deepEqual(r.skipped, [
    { row: 4, reason: "other_org" },
    { row: 5, reason: "other_year" },
  ]);
  assert.equal(get(r.counts, "total"), 3);
  assert.equal(get(r.counts, "west_jordan"), 2);
  assert.equal(get(r.counts, "other_residents"), 1);
  assert.equal(get(r.counts, "age_range", "35_54"), 2);
  assert.equal(get(r.counts, "age_range", "13_17"), 1);
  assert.equal(get(r.counts, "age_range", "65_over"), 0, "every fixed choice is sent, 0 when nobody chose it");
  assert.equal(get(r.counts, "zip", "84084"), 2, "ZIP+4 counts under its 5-digit ZIP");
  assert.equal(get(r.counts, "zip", "84118"), 1);
  assert.equal(get(r.counts, "role", "musician"), 2);
  assert.equal(get(r.counts, "role", "volunteer"), 1);
  assert.equal(get(r.counts, "heard", "friend_family"), 1);
  const roleSum = r.counts.filter((c) => c.role === "role").reduce((s, c) => s + c.value, 0);
  assert.ok(roleSum > 3, "roles add up to more than the total");
});

test("3, 6. each person counts once by ID or email; a missing age range is not counted; a bad ZIP is Not valid", () => {
  const r = countEnrollment(
    csv(
      row({ id: "b1", email: "Same@Example.test" }),
      row({ id: "b1", email: "other@example.test" }),
      row({ id: "b2", email: " same@example.test " }),
      row({ id: "b3", age: "" }),
      row({ id: "b4", zip: "8408" }),
    ),
    WJS,
    2026,
  );
  assert.ok(r.ok);
  if (!r.ok) return;
  assert.equal(r.counted, 2);
  assert.deepEqual(r.skipped.map((s) => s.reason), ["repeat", "repeat", "no_age"]);
  assert.equal(get(r.counts, "zip", "not_valid"), 1);
});

test("4. General Volunteer/Participant counts for CASWJ; Other counts for nobody", () => {
  const r = countEnrollment(
    csv(row({ id: "c1", programs: '["General Volunteer/Participant"]' }), row({ id: "c2", programs: '["Other"]' })),
    CASWJ,
    2026,
  );
  assert.ok(r.ok && r.counted === 1);
});

test("8. wrong or missing headings count nothing and name the columns; extra columns are ignored", () => {
  const bad = countEnrollment(csv(row({ id: "d1" })).replace('"Enrollment Years"', '"Years"'), WJS, 2026);
  assert.deepEqual(bad, { ok: false, problem: "missing-columns", columns: [COLUMNS.years] });
  assert.deepEqual(countEnrollment(HEAD.map(q).join(","), WJS, 2026), { ok: false, problem: "empty" });
  assert.deepEqual(countEnrollment('"ID\n', WJS, 2026), { ok: false, problem: "bad-quotes" });
});

test("12. choices the form does not have are listed, not guessed; nothing from other columns is sent", () => {
  const r = countEnrollment(csv(row({ id: "e1", roles: '["Musician","Conductor"]' })), WJS, 2026);
  assert.ok(r.ok);
  if (!r.ok) return;
  assert.deepEqual(r.unknown, [{ column: COLUMNS.roles, value: "Conductor", rows: 1 }]);
  const sent = JSON.stringify(r);
  for (const secret of ["Sample need", "e1@example.test", '"e1"']) assert.ok(!sent.includes(secret), secret);
  const roles = new Set(BREAKDOWNS.map((b) => b.role));
  assert.ok(r.counts.every((c) => roles.has(c.role)));
});

test("problems and messages", () => {
  assert.equal(enrollmentProblem("ERROR: age_over_total"), "age_over_total");
  for (const k of Object.keys(ENROLLMENT_PROBLEMS)) assert.equal(MESSAGES[`enrollment-${k}`]?.tone, "problem", k);
  for (const k of ["enrollment-counted", "enrollment-zip-added", "enrollment-copied"]) assert.equal(MESSAGES[k]?.tone, "info", k);
  for (const t of Object.values(ENROLLMENT_PROBLEMS)) assert.ok(!t.includes("—"));
});
