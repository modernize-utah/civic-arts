// Tasks 4.4 to 4.6 acceptance tests: staff review, board scoring, finalize. Made-up samples only.
import { test, before } from "node:test";
import assert from "node:assert/strict";
import { createDb, as, runAs, ORG, PERSON } from "./harness.mjs";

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
const asWho = (who) => (sql, p) => runAs(db, who, sql, p);

// The WJS 2026 report, submitted (set directly as the owner; 4.3 is tested elsewhere).
async function submitted(sys, { ready = false, window = "before" } = {}) {
  await sys(`update report_years set opens_at = now() - interval '30 days', deadline_at = now() + interval '1 day',
    board_review_starts_on = $1, board_review_ends_on = $2 where year = 2026`,
    window === "open" ? ["2026-01-01", "2099-12-31"] : window === "closed" ? ["2026-01-01", "2026-01-02"] : ["2099-01-01", "2099-01-02"]);
  await sys(`insert into annual_reports (organization_id, year, locked, submitted_at, ready_for_board)
    values ($1, 2026, true, now(), $2)`, [ORG.WJS, ready]);
  await sys(`insert into report_answers (report_id, organization_id, year, question_key, question_id, text_value, created_by, updated_by)
    select r.id, r.organization_id, 2026, 'q02', q.id, 'Sample answer', $2, $2
    from annual_reports r, report_questions q where r.organization_id = $1 and r.year = 2026 and q.year = 2026 and q.key = 'q02'`,
    [ORG.WJS, PERSON.wjsLeader]);
}
const KEYS = async (q) => (await q("select key, score from rubric_criteria where year = 2026 order by score desc, position")).rows;

test("4.4: staff comment, AO replies, comments never change answers", async () => {
  await as(db, "staff", async (q, sys) => {
    await submitted(sys);
    const c = (await q("select public.add_report_comment($1, 2026, 'reflection', 'q02', null, 'Please add a sample figure.') as r", [ORG.WJS])).rows[0].r;
    const reply = asWho("wjsContributor");
    await reply("select public.add_report_comment($1, 2026, 'reflection', null, $2, 'Added in the budget section.')", [ORG.WJS, c.id]);
    await refused(reply("select public.add_report_comment($1, 2026, 'reflection', null, null, 'Top-level from AO')", [ORG.WJS]), /42501/, "AO top-level");
    await refused(asWho("wjytLeader")("select public.add_report_comment($1, 2026, 'reflection', null, $2, 'x')", [ORG.WJS, c.id]), /42501/, "other AO");
    await refused(asWho("board")("select public.add_report_comment($1, 2026, 'reflection', null, $2, 'x')", [ORG.WJS, c.id]), /42501/, "board");
    await refused(q("select public.edit_report_comment($1, 'Edited', 1)", [c.id]), /has_replies/, "edit after reply");
    const a = await q("select text_value, row_version from report_answers where organization_id = $1 and question_key = 'q02'", [ORG.WJS]);
    assert.deepEqual(a.rows[0], { text_value: "Sample answer", row_version: 1 });
    await q("select public.resolve_report_comment($1, true)", [c.id]);
    await refused(reply("select public.add_report_comment($1, 2026, 'reflection', null, $2, 'late')", [ORG.WJS, c.id]), /resolved/, "reply after resolve");
    const list = (await q("select status, open_comments from public.staff_review_list(2026) where organization_id = $1", [ORG.WJS])).rows[0];
    assert.deepEqual(list, { status: "in_review", open_comments: 0 });
  });
  await as(db, "staff", async (q) => {
    await refused(q("select public.add_report_comment($1, 2026, 'reflection', null, null, 'x')", [ORG.WJS]), /not_submitted/, "not submitted");
  });
});

test("4.4: ready for board by staff only; undo only before the window; board sees nothing until then", async () => {
  await as(db, "staff", async (q, sys) => {
    await submitted(sys, { window: "before" });
    await refused(asWho("wjsLeader")("select public.set_ready_for_board($1, 2026, true)", [ORG.WJS]), /42501/, "AO marks ready");
    await q("select public.set_ready_for_board($1, 2026, true)", [ORG.WJS]);
    await q("select public.set_ready_for_board($1, 2026, false)", [ORG.WJS]);
    await q("select public.set_ready_for_board($1, 2026, true)", [ORG.WJS]);
    // Ready, but the window has not opened: the board sees nothing.
    assert.equal((await asWho("board")("select count(*)::int n from report_answers")).rows[0].n, 0);
    await sys(`update report_years set board_review_starts_on = '2026-01-01', board_review_ends_on = '2099-12-31' where year = 2026`);
    assert.equal((await asWho("board")("select count(*)::int n from report_answers")).rows[0].n, 1, "window open");
    await refused(q("select public.set_ready_for_board($1, 2026, false)", [ORG.WJS]), /window_open/, "undo in window");
  });
});

test("4.5: scoring per role, window, conflicts, math (40/60, one decimal, complete only, ED apart)", async () => {
  await as(db, "admin", async (q, sys) => {
    await submitted(sys, { ready: true, window: "open" });
    const keys = await KEYS(q);
    assert.equal(keys.length, 18);
    await refused(asWho("staff")("select public.save_board_score($1, 2026, $2, 5)", [ORG.WJS, keys[0].key]), /42501/, "staff scores");
    await refused(asWho("wjsLeader")("select public.save_board_score($1, 2026, $2, 5)", [ORG.WJS, keys[0].key]), /42501/, "AO scores");
    const board = asWho("board");
    await refused(board("select public.save_board_score($1, 2026, $2, 11)", [ORG.WJS, keys[0].key]), /bad_score/, "11");
    // Board member: wellness 8 everywhere, impact 6 everywhere: overall 0.4*8 + 0.6*6 = 6.8.
    for (const k of keys) await board("select public.save_board_score($1, 2026, $2, $3)", [ORG.WJS, k.key, k.score === "wellness" ? 8 : 6]);
    // Administrator (the ED) scores 0s: shown apart, never counted.
    for (const k of keys) await q("select public.save_board_score($1, 2026, $2, 0)", [ORG.WJS, k.key]);
    let r = (await q("select public.board_results($1, 2026) as r", [ORG.WJS])).rows[0].r;
    assert.equal(r.members_counted, 1);
    assert.equal(Number(r.wellness), 8);
    assert.equal(Number(r.impact), 6);
    assert.equal(Number(r.overall), 6.8);
    // An incomplete scorecard does not count: clear one score.
    await board("select public.save_board_score($1, 2026, $2, null)", [ORG.WJS, keys[0].key]);
    r = (await q("select public.board_results($1, 2026) as r", [ORG.WJS])).rows[0].r;
    assert.equal(r.members_counted, 0);
    assert.equal(r.overall, null);
    // Members see only their own scorecard; results only after the window closes.
    await refused(board("select public.board_results($1, 2026)", [ORG.WJS]), /42501/, "board results during window");
    assert.equal((await board("select count(*)::int n from board_scorecards")).rows[0].n, 1, "own card only");
    // Conflict: the card is skipped and further scores refused.
    await board("select public.save_board_card($1, 2026, 'conflict', 'true', null)", [ORG.WJS]);
    await refused(board("select public.save_board_score($1, 2026, $2, 5)", [ORG.WJS, keys[0].key]), /conflict_marked/, "after conflict");
    // Recommendation with version check.
    const rv = (await board("select public.save_board_card($1, 2026, 'rationale', 'Sample rationale', null) as r", [ORG.WJS])).rows[0].r.row_version;
    await refused(board("select public.save_board_card($1, 2026, 'rationale', 'Stale', $2)", [ORG.WJS, rv - 1]), /recommendation_conflict/, "stale");
  });
});

test("4.5: read only after the window closes; board then sees averages", async () => {
  await as(db, "admin", async (q, sys) => {
    await submitted(sys, { ready: true, window: "closed" });
    const keys = await KEYS(q);
    const board = asWho("board");
    await refused(board("select public.save_board_score($1, 2026, $2, 5)", [ORG.WJS, keys[0].key]), /window_closed/, "after window");
    const r = (await board("select public.board_results($1, 2026) as r", [ORG.WJS])).rows[0].r;
    assert.equal(r.members_counted, 0);
  });
});

test("4.6: finalize by administrators on or after the date; snapshot frozen; amendments need a reason", async () => {
  await as(db, "admin", async (q, sys) => {
    await submitted(sys, { ready: true, window: "closed" });
    await refused(q("select public.finalize_annual_report($1, 2026, null)", [ORG.WJS]), /too_early/, "no date");
    await sys(`update report_years set finalized_on = '2026-01-01' where year = 2026`);
    await refused(asWho("staff")("select public.finalize_annual_report($1, 2026, null)", [ORG.WJS]), /42501/, "staff");
    await q("select public.save_board_results($1, 2026, 'Sample feedback', 85)", [ORG.WJS]);
    const f = (await q("select public.finalize_annual_report($1, 2026, null) as r", [ORG.WJS])).rows[0].r;
    assert.equal(f.version, 1);
    assert.equal(f.status, "final");
    // A later change to the answer never changes the snapshot.
    await sys(`update report_answers set text_value = 'Changed later' where organization_id = $1 and question_key = 'q02'`, [ORG.WJS]);
    const snap = (await q("select snapshot from annual_finals where id = $1", [f.id])).rows[0].snapshot;
    assert.equal(snap.answers.q02.text, "Sample answer");
    assert.equal(Number(snap.board.funding_percent), 85);
    assert.equal(snap.rubric.length, 18);
    await refused(q("select public.finalize_annual_report($1, 2026, null)", [ORG.WJS]), /reason_required/, "amend without reason");
    const v2 = (await q("select public.finalize_annual_report($1, 2026, 'Sample correction') as r", [ORG.WJS])).rows[0].r;
    assert.equal(v2.version, 2);
    // Who reads finals: own AO, staff, board; not another AO.
    assert.equal((await asWho("wjsContributor")("select count(*)::int n from annual_finals")).rows[0].n, 2);
    assert.equal((await asWho("board")("select count(*)::int n from annual_finals")).rows[0].n, 2);
    assert.equal((await asWho("wjytLeader")("select count(*)::int n from annual_finals")).rows[0].n, 0);
    // A report never submitted is finalized as Not submitted.
    const ns = (await q("select public.finalize_annual_report($1, 2026, null) as r", [ORG.WJYT])).rows[0].r;
    assert.equal(ns.status, "not_submitted");
    // Snapshots never hold individual scores.
    assert.ok(!JSON.stringify(snap).includes("member_id"));
  });
});

test("4.5: a new report year copies the rubric", async () => {
  await as(db, "admin", async (q) => {
    await q("select public.save_report_year(2027, null, null, null, null, null, null)");
    assert.equal((await q("select count(*)::int n from rubric_criteria where year = 2027")).rows[0].n, 18);
  });
});

test("my_access: staff review and board pages", async () => {
  for (const [who, staff, board] of [["staff", true, false], ["board", false, true], ["admin", true, true], ["wjsLeader", false, false]]) {
    await as(db, who, async (q) => {
      const a = (await q("select public.my_access() as a")).rows[0].a;
      assert.equal(a.sees_staff_review, staff, `${who} staff`);
      assert.equal(a.sees_board, board, `${who} board`);
    });
  }
});
