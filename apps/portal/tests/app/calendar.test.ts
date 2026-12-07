// Step 14 checks (docs/tasks/task-14-calendar-criteria.md, approved 2026-11-17). Sample rows in the sheet's shape.
import { test } from "node:test";
import assert from "node:assert/strict";
import {
  checkEvent,
  dateRange,
  failedPayload,
  googleEventBody,
  groupByMonth,
  guessVenueMap,
  importPayload,
  isOpenRow,
  monthGrid,
  eventsOnDay,
  portalWeek,
  readSheet,
  sheetDate,
  syncState,
  timesLabel,
  unmappedVenues,
  dupKey,
  type Owner,
} from "../../lib/calendar/format.ts";

test("B.7 week numbers: Sunday to Saturday, week 1 contains January 1", () => {
  assert.equal(portalWeek("2027-01-01"), 1);
  assert.equal(portalWeek("2027-01-02"), 1);
  assert.equal(portalWeek("2027-01-03"), 2);
  assert.equal(portalWeek("2027-01-15"), 3, "the sheet says 2");
  assert.equal(portalWeek("2027-11-14"), 47, "a Sunday; the sheet says 45");
  assert.equal(portalWeek("2027-12-19"), 52);
  assert.equal(portalWeek("2026-12-31"), 53);
  assert.equal(portalWeek("2028-01-01"), 1); // Saturday
  assert.equal(portalWeek("2028-01-02"), 2);
});

test("A.4 date labels, times, month groups", () => {
  assert.equal(dateRange("2027-02-27", "2027-02-27"), "Feb 27");
  assert.equal(dateRange("2027-03-05", "2027-03-28"), "Mar 5 to Mar 28");
  assert.equal(dateRange("2027-12-30", "2028-01-02"), "Dec 30, 2027 to Jan 2, 2028");
  assert.equal(timesLabel(null, null), "All day");
  assert.equal(timesLabel("19:30:00", "21:00:00"), "7:30 PM to 9:00 PM");
  assert.equal(timesLabel("12:00", null), "12:00 PM");
  const g = groupByMonth([{ start_date: "2027-03-05" }, { start_date: "2027-02-27" }, { start_date: "2027-03-01" }]);
  assert.deepEqual(g.map((x) => [x.label, x.events.length]), [["February 2027", 1], ["March 2027", 2]]);
  assert.equal(g[1].events[0].start_date, "2027-03-01");
});

test("A.5 CAL-01 month grid: Sunday rows with week numbers; a run shows on each of its days", () => {
  const jan = monthGrid(2027, 1);
  assert.equal(jan[0].days[0].date, "2026-12-27");
  assert.equal(jan[0].days[0].inMonth, false);
  assert.equal(jan[0].week, 1);
  assert.equal(jan.at(-1)!.days[6].date, "2027-02-06");
  assert.ok(jan.every((w) => w.days.length === 7));
  const may = monthGrid(2027, 5);
  assert.equal(may[0].week, 18);
  const run = [{ start_date: "2027-04-08", end_date: "2027-05-01", name: "Spring Show" }];
  assert.equal(eventsOnDay(run, "2027-04-20").length, 1);
  assert.equal(eventsOnDay(run, "2027-05-01").length, 1);
  assert.equal(eventsOnDay(run, "2027-05-02").length, 0);
});

test("A.4 Google state: sent, waiting, problem, not sent", () => {
  const e = { status: "confirmed" as const, row_version: 3 };
  assert.equal(syncState(e, []), "waiting");
  assert.equal(syncState(e, [{ target: "caswj", sent_version: 3, cancelled: false, last_problem: null }]), "sent");
  assert.equal(syncState(e, [{ target: "caswj", sent_version: 2, cancelled: false, last_problem: null }]), "waiting");
  assert.equal(syncState(e, [{ target: "venue", sent_version: 3, cancelled: false, last_problem: "forbidden" }]), "problem");
  assert.equal(syncState({ status: "tentative", row_version: 1 }, []), "not-sent");
  assert.equal(syncState({ status: "cancelled", row_version: 4 }, [{ target: "caswj", sent_version: 3, cancelled: false, last_problem: null }]), "waiting");
  assert.equal(syncState({ status: "cancelled", row_version: 4 }, [{ target: "caswj", sent_version: 4, cancelled: true, last_problem: null }]), "not-sent");
  assert.equal(syncState({ status: "tentative", row_version: 2 }, [{ target: "caswj", sent_version: 1, cancelled: false, last_problem: null }]), "waiting", "a leader's change to a Confirmed event");
});

test("D.2 the Google copy: name, organization, venue, dates; notes never sent", () => {
  const ev = { name: "Fall Concert", start_date: "2027-10-16", end_date: "2027-10-16", start_time: null, end_time: null, notes: "secret" };
  const b = googleEventBody(ev, "West Jordan Symphony", "Viridian Event Center", "https://portal.wjarts.org/calendar/x");
  assert.deepEqual(b.start, { date: "2027-10-16" });
  assert.deepEqual(b.end, { date: "2027-10-17" }, "all-day end is the next day");
  assert.match(b.description, /Managed in the CASWJ Portal: https:\/\/portal.wjarts.org\/calendar\/x/);
  assert.ok(!JSON.stringify(b).includes("secret"));
  const t = googleEventBody({ ...ev, start_time: "19:30:00", end_time: "21:00:00" }, "WJS", null, "https://x");
  assert.deepEqual(t.start, { dateTime: "2027-10-16T19:30:00", timeZone: "America/Denver" });
  assert.equal(t.location, undefined);
});

const owners: Owner[] = [
  { id: "00000000-0000-4000-8000-000000000001", name: "Cultural Arts Society of West Jordan", kind: "society" },
  { id: "00000000-0000-4000-8000-000000000002", name: "West Jordan Symphony", kind: "ao" },
  { id: "00000000-0000-4000-8000-000000000003", name: "Visual Arts Society of West Jordan", kind: "ao" },
  { id: "00000000-0000-4000-8000-000000000009", name: "Sky Island Quartet", kind: "partner" },
];
const venues = [
  { id: "00000000-0000-4000-8600-000000000001", name: "Canyon View Credit Union Community & Arts Center" },
  { id: "00000000-0000-4000-8600-000000000002", name: "Viridian Event Center" },
  { id: "00000000-0000-4000-8600-000000000003", name: "Veteran's Memorial Park" },
];
const HEAD = "Year,Artistic Organization,Venue,Event Name,Event Duration (Days),Start Day of Week,Week # (Start),Start Date,End Day of Week,Week # (End),End Date,Date Range,Notes";
const csv = [
  HEAD,
  "2026,West Jordan Symphony,CVCUCAC-Full,Masterworks Performance,1,Saturday,22,5/30/2026,Saturday,22,5/30/2026,\"May 30, 2026\",",
  "2027,Sky Island Quartet,CVCUCAC-Full,,1,Saturday,5,2/6/2027,Saturday,5,2/6/2027,\"February 6, 2027\",",
  "2027,Visual Arts Society of West Jordan,Veterans Memorial Park,Art in the Park,1,Saturday,20,5/22/2027,Saturday,20,5/22/2027,\"May 22, 2027\",",
  "2027,Visual Arts Society of West Jordan,Viridian,Art in the Park (Back-up),1,Saturday,18,5/8/2027,Saturday,18,5/8/2027,\"May 8, 2027\",Fallback to CVCUCAC if Veridian is Reserved",
  "2027,West Jordan Symphony,CVCUCAC-Full,Masterworks Performance,1,Saturday,21,5/29/2027,Saturday,21,5/29/2027,\"May 29, 2027\",",
  "2027,West Jordan Symphony,CVCUCAC-Full,Masterworks Performance,1,Saturday,21,5/29/2027,Saturday,21,5/29/2027,\"May 29, 2027\",",
  "2027,Cultural Arts Society of West Jordan,Viridian,Holiday Concert,1,Saturday,48,12/4/2027,Saturday,48,12/4/2027,\"December 4, 2027\",12/11 is an option at Viridian",
  "2027,Unknown Group,Viridian,Thing,1,Saturday,48,12/4/2027,Saturday,48,12/4/2027,,",
  "2027,West Jordan Symphony,Viridian,Backwards,1,Saturday,48,12/4/2027,Saturday,48,12/1/2027,,",
  "2027,West Jordan Symphony,Mid-Valley Performing Arts Center,New Venue Concert,1,Saturday,48,12/11/2027,Saturday,48,12/11/2027,,",
].join("\r\n");

test("C.2, C.4 preview: other years, duplicates, problems, Tentative rows, unnamed partner rows", () => {
  const existing = new Set([dupKey(owners[0].id, "2027-12-04", "holiday concert")]);
  const r = readSheet(csv, 2027, owners, existing);
  assert.ok(r.ok);
  if (!r.ok) return;
  const by = (n: number) => r.rows.find((x) => x.row === n)!;
  assert.equal(by(2).outcome, "other-year", "2026 rows are not imported");
  assert.equal(by(3).name, "Sky Island Quartet concert");
  assert.equal(by(3).status, "tentative");
  assert.equal(by(4).status, "confirmed", "Art in the Park 5/22, Confirmed (Dillon 2026-11-17)");
  assert.equal(by(4).week, 21);
  assert.equal(by(5).status, "tentative", "backup with a fallback note");
  assert.equal(by(6).outcome, "add");
  assert.equal(by(7).outcome, "duplicate", "the same row twice in the file");
  assert.equal(by(8).outcome, "duplicate", "already in the portal");
  assert.equal(by(9).outcome, "problem");
  assert.match(by(9).problem!, /Unknown organization/);
  assert.match(by(10).problem!, /End date before start/);
  assert.deepEqual(r.sheetVenues, ["CVCUCAC-Full", "Mid-Valley Performing Arts Center", "Veterans Memorial Park", "Viridian"]);

  const map = guessVenueMap(r.sheetVenues, venues);
  assert.deepEqual(map["CVCUCAC-Full"], { venue_id: venues[0].id, note: "Full" });
  assert.deepEqual(map["Veterans Memorial Park"], { venue_id: venues[2].id, note: null });
  assert.deepEqual(unmappedVenues(r.sheetVenues, map), ["Mid-Valley Performing Arts Center"], "C.3 the import stops until mapped");

  map["Mid-Valley Performing Arts Center"] = { venue_id: venues[1].id, note: null };
  const payload = importPayload(r.rows, map);
  assert.equal(payload.length, 5);
  const siq = payload.find((p) => p.row === 3)!;
  assert.equal(siq.partner_id, owners[3].id);
  assert.equal(siq.organization_id, null);
  assert.equal(siq.venue_note, "Full");
  assert.deepEqual(failedPayload(r.rows).map((f) => f.row), [9, 10]);
});

test("C file checks: headings, quotes, size", () => {
  assert.equal(readSheet("Name,Email\na,b", 2027, owners, new Set()).ok, false);
  assert.equal(readSheet(`${HEAD}\n"2027,unclosed`, 2027, owners, new Set()).ok, false);
  assert.equal(readSheet(HEAD, 2027, owners, new Set()).ok, false);
  assert.equal(readSheet("x".repeat(600 * 1024), 2027, owners, new Set()).ok, false);
});

test("C.4 open rows and sheet dates", () => {
  assert.equal(isOpenRow("Summer Concert", "Friday May 21st? (Prefer Thursday or Friday or Saturday)"), true);
  assert.equal(isOpenRow("Fall Concert", "UMEA Conflict?"), true);
  assert.equal(isOpenRow("", ""), true);
  assert.equal(isOpenRow("Sky Island", "Confirm with SIQ (not 5/8/27)"), true);
  assert.equal(isOpenRow("Spring Show", "City Event 4/21/2027 (MP Room)"), false);
  assert.equal(isOpenRow("The Addams Family", "Western Stampede 6/28-7/9"), false);
  assert.equal(sheetDate("5/22/2027"), "2027-05-22");
  assert.equal(sheetDate("2/30/2027"), null);
  assert.equal(sheetDate(""), null);
});

test("event form checks", () => {
  const ok = { owner: `org:${owners[1].id}`, name: " Fall  Concert ", start_date: "2027-10-16" };
  const r = checkEvent(ok);
  assert.ok(r.ok);
  if (r.ok) {
    assert.equal(r.value.name, "Fall Concert");
    assert.equal(r.value.end_date, "2027-10-16");
  }
  assert.deepEqual(checkEvent({ ...ok, owner: "x" }), { ok: false, msg: "calendar-owner" });
  assert.deepEqual(checkEvent({ ...ok, name: "" }), { ok: false, msg: "calendar-name" });
  assert.deepEqual(checkEvent({ ...ok, end_date: "2027-10-01" }), { ok: false, msg: "calendar-end-before-start" });
  assert.deepEqual(checkEvent({ ...ok, start_date: "2027-02-30" }), { ok: false, msg: "calendar-dates" });
  assert.deepEqual(checkEvent({ ...ok, end_time: "21:00" }), { ok: false, msg: "calendar-times" });
  assert.deepEqual(checkEvent({ ...ok, start_time: "21:00", end_time: "20:00" }), { ok: false, msg: "calendar-times" });
  assert.deepEqual(checkEvent({ ...ok, notes: "x".repeat(1001) }), { ok: false, msg: "calendar-notes" });
});
