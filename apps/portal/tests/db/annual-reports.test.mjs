// Tasks 4.2 and 4.3 acceptance tests: annual report answers, section approval, acknowledgment, submit.
// Numbers match docs/tasks/task-4-2-criteria.md (A) and docs/tasks/task-4-3-criteria.md (B). Made-up samples only.
import { test, before } from "node:test";
import assert from "node:assert/strict";
import { createDb, as, runAs, ORG, PERSON, authId } from "./harness.mjs";

let db;
before(async () => {
  db = await createDb();
});

async function refused(promise, pattern, label) {
  await assert.rejects(promise, (err) => {
    assert.match(`${err.code} ${err.message}`, pattern, `${label}: got ${err.code} ${err.message}`);
    return true;
  }, label);
}

const CHAIR = "00000000-0000-4000-8500-000000000001";
const VICE = "00000000-0000-4000-8500-000000000002";

// Opens the 2026 report now (Opens yesterday, Deadline in 30 days). The seed already makes the WJS
// leader Chair of WJS; `chair` adds another position, `noChair` ends the WJS leader's.
async function openYear(sys, { chair = null, position = CHAIR, noChair = false } = {}) {
  await sys(`update report_years set opens_at = now() - interval '1 day', deadline_at = now() + interval '30 days' where year = 2026`);
  if (noChair) {
    await sys(`update person_positions set ends_on = '2026-01-31' where person_id = $1 and position_id = $2`, [PERSON.wjsLeader, CHAIR]);
  }
  if (chair) {
    await sys(`insert into person_positions (person_id, organization_id, position_id, starts_on) values ($1, $2, $3, '2026-01-01')`,
      [PERSON[chair], ORG.WJS, position]);
  }
}
const answer = (q, key, value, expected = 0, org = ORG.WJS) =>
  q("select public.save_report_answer($1, 2026, $2, $3, $4) as r", [org, key, JSON.stringify(value), expected])
    .then((r) => r.rows[0].r);
const approve = (q, section, org = ORG.WJS) =>
  q("select public.approve_report_section($1, 2026, $2) as r", [org, section]);
const sections = (q, org = ORG.WJS) =>
  q("select section, status, missing from public.report_sections_status($1, 2026)", [org])
    .then((r) => Object.fromEntries(r.rows.map((x) => [x.section, x])));

// Answers every current question in a section with sample values (over any earlier answer).
async function fillSection(q, sys, section) {
  const qs = (await sys(`select key, answer_type from app.current_report_questions where year = 2026 and section = $1
    and retired_at is null`, [section])).rows;
  for (const x of qs) {
    const v = x.answer_type === "text" ? { text: `Sample ${x.key}` }
      : x.answer_type === "number" ? { number: 3 }
      : x.answer_type === "entries" ? { entries: ["Sample entry"] }
      : { venues: {} };
    const cur = (await q("select row_version from report_answers where year = 2026 and question_key = $1 and organization_id = $2",
      [x.key, ORG.WJS])).rows[0];
    await answer(q, x.key, v, cur ? cur.row_version : 0);
  }
}

test("A10. the 2026 question list comes from the template, with 45 days", async () => {
  await as(db, "wjsContributor", async (q) => {
    const r = await q("select key, prompt, factors, answer_type from report_questions where year = 2026 order by section, position");
    assert.equal(r.rows.length, 28);
    const c = r.rows.find((x) => x.key === "q01c");
    assert.match(c.prompt, /at least 45 days/);
    assert.equal(c.answer_type, "number");
    assert.ok(!r.rows.some((x) => /30 days/.test(x.prompt)));
    assert.deepEqual(r.rows.find((x) => x.key === "q05").factors, ["wellness", "impact"]);
  });
});

test("A0. before Opens: questions readable, answers refused; unset dates refused", async () => {
  await as(db, "wjsContributor", async (q) => {
    await refused(answer(q, "q02", { text: "x" }), /report_unset/, "no dates yet");
  });
  await as(db, "wjsContributor", async (q, sys) => {
    await sys(`update report_years set opens_at = now() + interval '1 day', deadline_at = now() + interval '30 days' where year = 2026`);
    await refused(answer(q, "q02", { text: "x" }), /report_preview/, "preview");
  });
});

test("A5, A14. writing per role; cross-AO refused; conflicts refused; history kept", async () => {
  for (const [who, org, ok] of [
    ["wjsContributor", ORG.WJS, true], ["wjsLeader", ORG.WJS, true], ["staff", ORG.WJYT, true], ["admin", ORG.WJS, true],
    ["wjsLeader", ORG.WJYT, false], ["board", ORG.WJS, false], ["former", ORG.WJS, false],
  ]) {
    await as(db, who, async (q, sys) => {
      await openYear(sys, { chair: null });
      if (ok) assert.equal((await answer(q, "q02", { text: "Sample" }, 0, org)).row_version, 1, who);
      else await refused(answer(q, "q02", { text: "x" }, 0, org), /42501/, who);
    });
  }
  await as(db, "wjsContributor", async (q, sys) => {
    await openYear(sys, { chair: null });
    const a = await answer(q, "q02", { text: "First" });
    await answer(q, "q02", { text: "Second" }, 1);
    await refused(answer(q, "q02", { text: "Stale" }, 1), /report_conflict/, "stale");
    const h = await q("select text_value from report_answer_history where answer_id = $1 order by row_version", [a.id]);
    assert.deepEqual(h.rows.map((x) => x.text_value), ["First", "Second"]);
  });
});

test("A6. answer types: whole numbers, up to three entries, per-venue choices", async () => {
  await as(db, "wjsLeader", async (q, sys) => {
    await openYear(sys, { chair: null });
    await refused(answer(q, "q03", { number: 2.5 }), /value_whole_number/, "decimal");
    await refused(answer(q, "q03", { number: -1 }), /value_whole_number/, "negative");
    await refused(answer(q, "q03", { number: "12" }), /value_whole_number/, "string");
    assert.equal((await answer(q, "q03", { number: 1200 })).number, 1200);
    await refused(answer(q, "q12", { entries: ["a", "b", "c", "d"] }), /too_many_entries/, "four stories");
    assert.deepEqual((await answer(q, "q12", { entries: ["a", " ", "b"] })).list, ["a", "b"]);
    await refused(answer(q, "q02", { text: "x".repeat(3001) }), /answer_too_long/, "length");
    // Capacity awareness: one choice per venue used this year.
    const venue = (await sys(`insert into venues (name, capacity) values ('Sample Hall Z', 300) returning id`)).rows[0].id;
    await sys(`insert into program_items (organization_id, kind, item_date, name, activity_type, venue_id, created_by, updated_by)
      values ($1, 'event', '2026-05-01', 'Sample spring show', 'performance', $2, $3, $3)`, [ORG.WJS, venue, PERSON.wjsLeader]);
    let s = await sections(q);
    assert.ok(s.reflection.missing > 0);
    await refused(answer(q, "q04", { venues: { [venue]: "full" } }), /bad_choice/, "bad choice");
    await refused(answer(q, "q04", { venues: { "00000000-0000-4000-9999-000000000001": "near" } }), /bad_choice/, "unused venue");
    const v = await answer(q, "q04", { venues: { [venue]: "capacity" } });
    assert.deepEqual(v.list, { [venue]: "capacity" });
  });
});

test("A8, B1-B6. sections: needs attention, approve only when complete, lock, unlock", async () => {
  await as(db, "wjsLeader", async (q, sys) => {
    await openYear(sys);
    let s = await sections(q);
    assert.equal(s.reflection.status, "not_started");
    await answer(q, "q02", { text: "Started" });
    s = await sections(q);
    assert.equal(s.reflection.status, "needs_attention");
    await refused(approve(q, "reflection"), /answers_missing/, "incomplete");
    await fillSection(q, sys, "reflection");
    s = await sections(q);
    assert.equal(s.reflection.status, "draft");
    await approve(q, "reflection");
    s = await sections(q);
    assert.equal(s.reflection.status, "approved");
    await refused(approve(q, "reflection"), /already_approved/, "twice");
    // Locked for everyone, including the person who approved.
    await refused(answer(q, "q02", { text: "Change" }, 2), /section_locked/, "locked answer");
    const staff = (sql, p) => runAs(db, "staff", sql, p);
    await refused(staff("select public.save_report_answer($1, 2026, 'q02', '{\"text\":\"x\"}', 2)", [ORG.WJS]), /section_locked/, "staff");
    // Other sections are still open.
    await answer(q, "f01", { text: "Finance answer" });
    // Unlock returns it to Draft and keeps the history.
    await q("select public.unlock_report_section($1, 2026, 'reflection')", [ORG.WJS]);
    s = await sections(q);
    assert.equal(s.reflection.status, "draft");
    const ev = await q("select action, section from annual_report_events order by created_at, action");
    assert.deepEqual(ev.rows.map((x) => x.action).sort(), ["approved", "unlocked"]);
  });
});

test("B13. only the AO's Chair or Vice Chair and administrators approve and submit", async () => {
  for (const [who, setup, ok] of [
    ["wjsLeader", {}, true],
    ["wjsContributor", { chair: "wjsContributor", position: VICE }, true],
    ["admin", { chair: null }, true],
    ["wjsLeader", { noChair: true }, false], // an AO leader without the Chair position
    ["wjsContributor", {}, false],
    ["staff", { chair: null }, false],
    ["board", { chair: null }, false],
  ]) {
    await as(db, who, async (q, sys) => {
      await openYear(sys, setup);
      if (ok) await approve(q, "data_tracking");
      else await refused(approve(q, "data_tracking"), /42501/, `${who} approving`);
      if (!ok) await refused(q("select public.submit_annual_report($1, 2026)", [ORG.WJS]), /42501/, `${who} submitting`);
    });
  }
  await as(db, "wjytLeader", async (q, sys) => {
    await sys(`insert into person_positions (person_id, organization_id, position_id, starts_on) values ($1, $2, $3, '2026-01-01')`,
      [PERSON.wjytLeader, ORG.WJS, VICE]); // Vice Chair of WJS on paper, but cannot see WJS reports
    await openYear(sys);
    await refused(approve(q, "data_tracking"), /42501/, "chair without access");
  });
});

test("B9, B10. submit only with every section approved; acknowledgment filled from the chair; locks all", async () => {
  await as(db, "wjsLeader", async (q, sys) => {
    await openYear(sys);
    await refused(q("select public.submit_annual_report($1, 2026)", [ORG.WJS]), /sections_not_approved/, "nothing approved");
    for (const s of ["reflection", "financial_compliance", "financial_planning"]) await fillSection(q, sys, s);
    // Step 13: the Organization section needs the profile's three written answers.
    for (const f of ["mission", "privacy", "ai"]) {
      await q("select public.save_org_profile($1, $2, $3, 0)", [ORG.WJS, f, JSON.stringify({ text: `Sample ${f}` })]);
    }
    for (const s of ["organization", "data_tracking", "compliance", "reflection", "financial_compliance", "financial_planning", "photos"]) {
      await approve(q, s);
    }
    const r = (await q("select public.submit_annual_report($1, 2026) as r", [ORG.WJS])).rows[0].r;
    assert.equal(r.name, "Sample WJS Leader");
    assert.equal(r.role, "Chair");
    await refused(q("select public.unlock_report_section($1, 2026, 'reflection')", [ORG.WJS]), /report_locked/, "unlock after submit");
    await refused(answer(q, "q02", { text: "x" }, 1), /report_locked/, "answer after submit");
    await refused(q("select public.submit_annual_report($1, 2026)", [ORG.WJS]), /already_submitted/, "twice");
    // Reopen: administrators only, with a reason; approvals stay.
    await refused(q("select public.reopen_annual_report($1, 2026, 'x')", [ORG.WJS]), /42501/, "chair reopens");
    const admin = (sql, p) => runAs(db, "admin", sql, p);
    await refused(admin("select public.reopen_annual_report($1, 2026, ' ')", [ORG.WJS]), /reason_required/, "no reason");
    await admin("select public.reopen_annual_report($1, 2026, 'Sample correction')", [ORG.WJS]);
    const s = await sections(q);
    assert.equal(s.reflection.status, "approved");
  });
});

test("B11, B12. at the Deadline the report closes; administrator reopens one AO after it", async () => {
  await as(db, "wjsLeader", async (q, sys) => {
    await openYear(sys);
    await answer(q, "q02", { text: "Before the deadline" });
    await sys(`update report_years set opens_at = now() - interval '30 days', deadline_at = now() - interval '1 minute' where year = 2026`);
    await refused(answer(q, "q02", { text: "Late" }, 1), /report_closed/, "answer after deadline");
    await refused(approve(q, "data_tracking"), /report_closed/, "approve after deadline");
    await refused(q("select public.submit_annual_report($1, 2026)", [ORG.WJS]), /report_closed/, "submit after deadline");
    const admin = (sql, p) => runAs(db, "admin", sql, p);
    await admin("select public.reopen_annual_report($1, 2026, 'Sample extension')", [ORG.WJS]);
    const r = await answer(q, "q02", { text: "After reopen" }, 1);
    assert.equal(r.row_version, 2);
    // Other AOs stay closed.
    const w = (await q("select app.report_window($1, 2026) as w", [ORG.WJYT])).rows[0].w;
    assert.equal(w, "closed");
  });
});

test("A11. isolation: other AOs and board reviewers outside the review window see nothing", async () => {
  await as(db, "wjsLeader", async (q, sys) => {
    await openYear(sys, { chair: null });
    await answer(q, "q02", { text: "WJS only" });
    const other = (sql, p) => runAs(db, "wjytLeader", sql, p);
    assert.equal((await other("select count(*)::int as n from report_answers")).rows[0].n, 0);
    await refused(other("select * from public.report_sections_status($1, 2026)", [ORG.WJS]), /42501/, "status");
    const board = (sql, p) => runAs(db, "board", sql, p);
    assert.equal((await board("select count(*)::int as n from report_answers")).rows[0].n, 0);
  });
});

test("A9. question versions: answers keep the wording they answered; new year copies the list", async () => {
  await as(db, "admin", async (q, sys) => {
    await openYear(sys, { chair: null });
    const a = await answer(q, "q02", { text: "Answered first wording" });
    const before = a.question_id;
    const newId = (await q(`select public.save_report_question(2026, 'q02', 'reflection', 20, '2', 'Attendance & Volunteer Tracking',
      'New wording', array['wellness'], 'text', null, true, null, false) as id`)).rows[0].id;
    assert.notEqual(newId, before);
    const kept = await q("select question_id from report_answers where id = $1", [a.id]);
    assert.equal(kept.rows[0].question_id, before, "old answer keeps old wording");
    // A question nobody answered changes in place.
    const same = (await q(`select public.save_report_question(2026, 'q05', 'reflection', 50, '5', 'High-Demand Events',
      'Edited', array['wellness','impact'], 'text', null, true, null, false) as id`)).rows[0].id;
    const v = await q("select version from report_questions where id = $1", [same]);
    assert.equal(v.rows[0].version, 1);
    await q("select public.save_report_year(2027, null, null, null, null, null, null)");
    const n = await q("select count(*)::int as n from report_questions where year = 2027");
    assert.equal(n.rows[0].n, 28);
    const w = await q("select prompt from report_questions where year = 2027 and key = 'q02'");
    assert.equal(w.rows[0].prompt, "New wording");
  });
  await as(db, "wjsLeader", async (q) => {
    await refused(q("select public.save_report_year(2028, null, null, null, null, null, null)"), /42501/, "leader edits years");
  });
});

test("A (photos). annual photos: photographer required to approve the photos section", async () => {
  await as(db, "wjsLeader", async (q, sys) => {
    await openYear(sys);
    const path = `${ORG.WJS}/00000000-0000-4000-9000-000000000101.jpg`;
    await sys(`insert into storage.objects (bucket_id, name, owner_id, metadata) values ('report-photos', $1, $2, $3)`,
      [path, authId(PERSON.wjsLeader), JSON.stringify({ mimetype: "image/jpeg", size: 1000 })]);
    const id = (await q("select public.add_annual_photo($1, 2026, $2, null, null) as id", [ORG.WJS, path])).rows[0].id;
    await refused(approve(q, "photos"), /photographer_missing/, "no photographer");
    await q("select public.save_photo_details($1, 'Sample Photographer', null, 1)", [id]);
    await approve(q, "photos");
    await refused(q("select public.remove_photo($1)", [id]), /photo_locked/, "locked photos");
  });
});

test("Tracking, compliance, numbers: readable by the AO, refused across AOs", async () => {
  await as(db, "wjsContributor", async (q, sys) => {
    await openYear(sys, { chair: null });
    const t = (await q("select public.report_tracking($1, 2026) as r", [ORG.WJS])).rows[0].r;
    assert.equal(t.volunteer_hours_imported, false);
    const n = (await q("select public.report_numbers($1, 2026) as r", [ORG.WJS])).rows[0].r;
    assert.equal(n.attendance, null, "missing, not zero");
    await q("select * from public.report_compliance($1, 2026)", [ORG.WJS]);
    const other = (sql, p) => runAs(db, "wjytLeader", sql, p);
    await refused(other("select public.report_tracking($1, 2026)", [ORG.WJS]), /42501/, "tracking");
    await refused(other("select public.report_numbers($1, 2026)", [ORG.WJS]), /42501/, "numbers");
  });
});

// Approved 2026-11-11: administrators work outside the dates until a final report exists; a submitted
// report still needs Reopen; everyone else follows the dates.
test("administrators work outside the report dates until a final report exists", async () => {
  const states = [
    ["unset", null],
    ["preview", `opens_at = now() + interval '1 day', deadline_at = now() + interval '30 days'`],
    ["closed", `opens_at = now() - interval '30 days', deadline_at = now() - interval '1 minute'`],
  ];
  for (const [state, dates] of states) {
    await as(db, "admin", async (q, sys) => {
      if (dates) await sys(`update report_years set ${dates} where year = 2026`);
      assert.equal((await q("select app.report_window_dates($1, 2026) as w", [ORG.WJS])).rows[0].w, state, `${state}: dates`);
      assert.equal((await q("select app.report_window($1, 2026) as w", [ORG.WJS])).rows[0].w, "open", `${state}: administrator`);
      const r = await answer(q, "q02", { text: `Administrator, ${state}` });
      assert.equal(r.row_version, 1, `${state}: answer saved`);
      await fillSection(q, sys, "data_tracking");
      await approve(q, "data_tracking");
      await q("select public.unlock_report_section($1, 2026, 'data_tracking')", [ORG.WJS]);
    });
    await as(db, "wjsLeader", async (q, sys) => {
      if (dates) await sys(`update report_years set ${dates} where year = 2026`);
      await refused(answer(q, "q02", { text: "Leader" }), new RegExp(`report_${state}`), `${state}: leader follows the dates`);
    });
  }
  // Submitted: still locked for administrators until Reopen.
  await as(db, "admin", async (q, sys) => {
    await sys(`update report_years set opens_at = now() - interval '30 days', deadline_at = now() - interval '1 minute' where year = 2026`);
    await sys("insert into annual_reports (organization_id, year, locked) values ($1, 2026, true) on conflict (organization_id, year) do update set locked = true", [ORG.WJS]);
    await refused(answer(q, "q02", { text: "Locked" }), /report_locked/, "submitted report");
  });
  // A final report exists: the dates apply to administrators too.
  await as(db, "admin", async (q, sys) => {
    await sys(`update report_years set opens_at = now() - interval '30 days', deadline_at = now() - interval '1 minute' where year = 2026`);
    await sys(`insert into annual_finals (organization_id, year, version, status, snapshot, finalized_by)
      values ($1, 2026, 1, 'not_submitted', '{}'::jsonb, $2)`, [ORG.WJS, PERSON.admin]);
    assert.equal((await q("select app.report_window($1, 2026) as w", [ORG.WJS])).rows[0].w, "closed");
    await refused(answer(q, "q02", { text: "After final" }), /report_closed/, "after the final report");
  });
});
