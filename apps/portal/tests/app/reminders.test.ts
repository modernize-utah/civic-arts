// Email reminders Part 1 (docs/tasks/task-email-reminders-criteria.md): what every email says (criterion 14) and the
// settings history sentences (criterion 2). Sample values only.
import { test } from "node:test";
import assert from "node:assert/strict";
import { buildReminderEmail, longDate, portalLink, type ReminderLine } from "@mc/portal-core/reminders/email";
import { historySentence } from "../../lib/reminders/settings.ts";

const checkin = (over: Partial<ReminderLine> = {}): ReminderLine => ({
  log_id: "l1",
  name: "Sample WJS Leader",
  email: "sample.wjs.leader@example.com",
  reminder_type: "checkin",
  step: "due_soon",
  details: { title: "Monthly check-in for December 2026", ao: "WJS", due_on: "2027-01-13", path: "/checkins?org=abc&month=2026-12" },
  ...over,
});

test("14. a check-in email says what is due, for which AO, the Utah date, and links to the exact page", () => {
  const m = buildReminderEmail(checkin());
  assert.equal(m.to, "sample.wjs.leader@example.com");
  assert.equal(m.subject, "Due soon: Monthly check-in for December 2026 (WJS)");
  assert.match(m.text, /Monthly check-in for December 2026 for WJS is due Wednesday, January 13, 2027\./);
  assert.match(m.text, /Open in the portal: https:\/\/portal\.wjarts\.org\/checkins\?org=abc&month=2026-12/);
  assert.match(m.text, /You received this because your role is set to receive monthly check-in reminders/);
  assert.doesNotMatch(m.text, /turn (them|reminders) off|unsubscribe/i, "no turn-off link (decision 8)");
  // BTN-01 button: navy, gold bottom edge; the link is written out too.
  assert.match(m.html, /background:#001836;color:#ffffff[^"]*border-bottom:3px solid #D4AC59/);
  assert.match(m.html, /href="https:\/\/portal\.wjarts\.org\/checkins\?org=abc&amp;month=2026-12"/);
  assert.match(m.html, /caswj_flame_badge_100\.png/);
});

test("14. due today and overdue wording; December into January dates", () => {
  assert.match(buildReminderEmail(checkin({ step: "due_today" })).text, /is due today, Wednesday, January 13, 2027\./);
  const late = buildReminderEmail(checkin({ step: "overdue" }));
  assert.equal(late.subject, "Overdue: Monthly check-in for December 2026 (WJS)");
  assert.match(late.text, /was due Wednesday, January 13, 2027 and is not submitted yet\./);
  assert.equal(longDate("2026-12-31"), "Thursday, December 31, 2026");
  assert.equal(longDate("2027-01-01"), "Friday, January 1, 2027");
});

test("14. an administrator's note and name appear; text is escaped in the HTML", () => {
  const m = buildReminderEmail(checkin({ step: "admin", note: "Please finish <today> & thanks", sender: "Sample Admin" }));
  assert.equal(m.subject, "Reminder: Monthly check-in for December 2026 (WJS)");
  assert.match(m.text, /Note from Sample Admin: Please finish <today> & thanks/);
  assert.match(m.html, /Please finish &lt;today&gt; &amp; thanks/);
  assert.doesNotMatch(m.html, /<today>/);
  assert.match(buildReminderEmail(checkin({ step: "admin", sender: "Sample Admin" })).text, /Sent by Sample Admin\./);
});

test("14. links only ever point into the portal, on the given site", () => {
  assert.equal(portalLink("/reminders"), "https://portal.wjarts.org/reminders");
  assert.equal(portalLink("https://evil.example.com"), "https://portal.wjarts.org/");
  assert.equal(portalLink("//evil.example.com"), "https://portal.wjarts.org/");
  assert.equal(portalLink("/x", "https://caswj-portal.vercel.app/"), "https://caswj-portal.vercel.app/x");
  const dev = buildReminderEmail(checkin(), "https://caswj-portal.vercel.app");
  assert.match(dev.text, /https:\/\/caswj-portal\.vercel\.app\/checkins/);
});

test("13. the weekly summary lists counts by AO and the week's sends, with one link", () => {
  const m = buildReminderEmail({
    log_id: "w", name: "Sample Admin", email: "sample.admin@example.com", reminder_type: "weekly", step: "weekly",
    details: { title: "Weekly reminders summary", week_of: "2027-01-25", path: "/reminders", sent: 4, failed: 1,
      aos: [{ ao: "WJS", checkins: 1, annual: 0, onboarding: 2 }, { ao: "WJYT", checkins: 0, annual: 0, onboarding: 0 }] },
  });
  assert.equal(m.subject, "CASWJ Portal: weekly reminders summary");
  assert.match(m.text, /week of Monday, January 25, 2027/);
  assert.match(m.text, /4 sent, 1 failed/);
  assert.match(m.text, /- WJS: 1, 0, 2/);
  assert.match(m.text, /Open reminders: https:\/\/portal\.wjarts\.org\/reminders/);
  assert.equal((m.html.match(/<a /g) ?? []).length, 2, "the button and the written-out link, nothing else");
});

test("2. settings history reads as sentences", () => {
  const base = { occurred_at: "2026-11-16T15:00:00Z", actor_name: "Sample Admin" };
  assert.equal(historySentence({ ...base, action: "update", table_name: "reminder_settings",
    before: { emails_on: false, checkin_days_before: 7, weekly_day: 1 }, after: { emails_on: true, checkin_days_before: 5, weekly_day: 3 } }, {}),
    "Sample Admin set reminder emails On; first check-in email 5 days before; weekly summary on Wednesday.");
  assert.equal(historySentence({ ...base, action: "insert", table_name: "reminder_settings", before: null, after: { emails_on: false } }, {}), null);
  assert.equal(historySentence({ ...base, action: "insert", table_name: "reminder_ticks", before: null, after: { reminder_type: "checkin", role_id: "r1" } }, { r1: "AO leader" }),
    "Sample Admin ticked monthly check-in emails for AO leader.");
  assert.equal(historySentence({ ...base, actor_name: null, action: "delete", table_name: "reminder_ticks", before: { reminder_type: "onboarding", position_id: "p1" }, after: null }, { p1: "Chair" }),
    "An administrator unticked onboarding emails for Chair.");
});

test("24. the test email says it is a test and why it came", () => {
  const m = buildReminderEmail({
    log_id: "t", name: "Sample Admin", email: "sample.admin@example.com", reminder_type: "weekly", step: "test",
    details: { title: "Test email", week_of: "2026-11-16", path: "/reminders", sent: 0, failed: 0, aos: [] },
  });
  assert.equal(m.subject, "CASWJ Portal: test reminder email");
  assert.match(m.text, /This is a test email from Reminder settings/);
  assert.match(m.text, /because you sent yourself a test from Reminder settings/);
});

// Email reminders Part 2 (criteria 39 and 33): a personal reminder email.
const personal = (over: Partial<ReminderLine> = {}): ReminderLine => ({
  log_id: "p1",
  name: "Sample WJS Leader",
  email: "sample.wjs.leader@example.com",
  reminder_type: "personal",
  step: "personal",
  details: { title: "Monthly check-in for December 2026", ao: "WJS", due_on: "2027-01-13", path: "/checkins?org=abc&month=2026-12" },
  notes: ["Bring the sample numbers", "Ask the treasurer"],
  ...over,
});

test("39. a personal reminder: its own subject, the person's notes, the item link and a footer pointing to My reminders", () => {
  const m = buildReminderEmail(personal());
  assert.equal(m.subject, "Your reminder: Monthly check-in for December 2026 (WJS)");
  assert.match(m.text, /A reminder about Monthly check-in for December 2026 for WJS, due Wednesday, January 13, 2027\./);
  assert.match(m.text, /Your note: Bring the sample numbers/);
  assert.match(m.text, /Your note: Ask the treasurer/);
  assert.match(m.text, /Open in the portal: https:\/\/portal\.wjarts\.org\/checkins\?org=abc&month=2026-12/);
  assert.match(m.text, /You set this reminder yourself in the CASWJ Portal\. Change or remove it on My reminders: https:\/\/portal\.wjarts\.org\/my-reminders/);
  assert.doesNotMatch(m.text, /your role is set/);
  assert.match(m.html, /href="https:\/\/portal\.wjarts\.org\/my-reminders"/);
  assert.match(m.html, /Your note: Bring the sample numbers/);
});

test("39. a personal reminder with no note, and a board action item with no AO beyond CASWJ", () => {
  const m = buildReminderEmail(personal({ notes: [], details: { title: "Board action item: Sample task", ao: "CASWJ", due_on: "2027-01-20", path: "/meetings#my-actions" } }));
  assert.equal(m.subject, "Your reminder: Board action item: Sample task (CASWJ)");
  assert.doesNotMatch(m.text, /Your note/);
  assert.match(m.text, /https:\/\/portal\.wjarts\.org\/meetings#my-actions/);
});

test("41. the personal reminders switch is named in the settings history", () => {
  const row = { occurred_at: "2027-01-06T12:00:00Z", actor_name: "Sample Admin", action: "update" as const, table_name: "reminder_settings",
    before: { personal_on: true }, after: { personal_on: false } };
  assert.equal(historySentence(row, {}), "Sample Admin set personal reminders off.");
});
