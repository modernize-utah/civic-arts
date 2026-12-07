// Task 4.1 acceptance tests: the monthly check-in. Numbers match docs/tasks/task-4-1-criteria.md.
// All values are made-up samples. "Today" is the real date, so tests use October 2026 and earlier.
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

const save = (q, org, y, m, question, body, expected = 0) =>
  q("select public.save_checkin_answer($1, $2, $3, $4, $5, $6) as r", [org, y, m, question, body, expected])
    .then((res) => res.rows[0].r);
const submit = (q, org, y, m, confirm = true) =>
  q("select public.submit_checkin($1, $2, $3, $4) as r", [org, y, m, confirm]).then((res) => res.rows[0].r);
const QUESTIONS = ["story", "went_well", "caswj_help", "coming_up", "budget"];
const fillAll = async (q, org, y, m) => {
  for (const k of QUESTIONS) await save(q, org, y, m, k, `Sample ${k}`);
};
// A file in Storage, as the upload step leaves it, owned by `who`.
const putFile = (sys, who, path, type = "image/jpeg", size = 2048) =>
  sys(`insert into storage.objects (bucket_id, name, owner_id, metadata) values ('report-photos', $1, $2, $3)`,
    [path, authId(PERSON[who]), JSON.stringify({ mimetype: type, size })]);

test("14. due date: second Wednesday of the next month, including December into January", async () => {
  await as(db, "admin", async (q) => {
    for (const [y, m, due] of [
      [2026, 10, "2026-11-11"], // Nov 1 2026 is a Sunday
      [2026, 11, "2026-12-09"], // Dec 1 2026 is a Tuesday
      [2026, 12, "2027-01-13"], // Jan 1 2027 is a Friday
      [2027, 8, "2027-09-08"], // Sep 1 2027 is a Wednesday: second Wednesday is the 8th
      [2027, 3, "2027-04-14"],
    ]) {
      const r = await q("select app.checkin_due_on($1, $2)::text as d", [y, m]);
      assert.equal(r.rows[0].d, due, `${y}-${m}`);
    }
  });
});

test("Who: write allowed and refused per role, cross-AO refused", async () => {
  for (const [who, org, ok] of [
    ["admin", ORG.WJS, true],
    ["wjsLeader", ORG.WJS, true],
    ["wjsContributor", ORG.WJS, true],
    ["staff", ORG.WJYT, true],
    ["wjsLeader", ORG.WJYT, false],
    ["wjytLeader", ORG.WJS, false],
    ["board", ORG.WJS, false],
    ["former", ORG.WJS, false],
  ]) {
    await as(db, who, async (q) => {
      if (ok) {
        const r = await save(q, org, 2026, 10, "story", "A sample story.");
        assert.equal(r.row_version, 1, who);
      } else {
        await refused(save(q, org, 2026, 10, "story", "x"), /42501/, `${who} writing`);
      }
    });
  }
});

test("Only AOs file check-ins; no future months; unknown question and length refused", async () => {
  await as(db, "admin", async (q) => {
    await refused(save(q, ORG.CASWJ, 2026, 10, "story", "x"), /not_ao/, "CASWJ");
    await refused(save(q, ORG.WJS, 2099, 1, "story", "x"), /future_month/, "future");
    await refused(save(q, ORG.WJS, 2026, 10, "other", "x"), /bad_question/, "question");
    await refused(save(q, ORG.WJS, 2026, 10, "story", "x".repeat(3001)), /answer_too_long/, "length");
    const ok = await save(q, ORG.WJS, 2026, 10, "story", "x".repeat(3000));
    assert.equal(ok.row_version, 1);
  });
});

test("5, 6. stale save refused; every change kept in history", async () => {
  await as(db, "wjsContributor", async (q) => {
    const a = await save(q, ORG.WJS, 2026, 10, "went_well", "First");
    const b = await save(q, ORG.WJS, 2026, 10, "went_well", "Second", a.row_version);
    assert.equal(b.row_version, 2);
    await refused(save(q, ORG.WJS, 2026, 10, "went_well", "Stale", a.row_version), /checkin_conflict/, "stale");
    await refused(save(q, ORG.WJS, 2026, 10, "coming_up", "New", 3), /checkin_conflict/, "expected on new");
    const h = await q("select body from checkin_answer_history where answer_id = $1 order by row_version", [a.id]);
    assert.deepEqual(h.rows.map((r) => r.body), ["First", "Second"]);
  });
});

test("Tables refuse direct writes", async () => {
  await as(db, "wjsLeader", async (q) => {
    await refused(q(`insert into monthly_checkins (organization_id, year, month, created_by)
      values ($1, 2026, 9, $2)`, [ORG.WJS, PERSON.wjsLeader]), /42501|permission/, "insert");
  });
});

test("12, 13. submit: leaders and admins only; empty answers need confirmation; locks; reopen with a reason", async () => {
  await as(db, "wjsContributor", async (q) => {
    await save(q, ORG.WJS, 2026, 10, "story", "x");
    await refused(submit(q, ORG.WJS, 2026, 10), /42501/, "contributor submits");
  });
  await as(db, "staff", async (q) => {
    await refused(submit(q, ORG.WJS, 2026, 10), /42501/, "staff submits");
  });
  await as(db, "wjsLeader", async (q, sys) => {
    await save(q, ORG.WJS, 2026, 10, "story", "x");
    await refused(submit(q, ORG.WJS, 2026, 10, false), /empty_answers/, "4 empty, not confirmed");
    const at = await submit(q, ORG.WJS, 2026, 10, true);
    assert.ok(at);
    await refused(save(q, ORG.WJS, 2026, 10, "story", "late", 1), /checkin_locked/, "locked answer");
    await refused(submit(q, ORG.WJS, 2026, 10), /already_submitted/, "twice");
    await refused(q("select public.reopen_checkin($1, 2026, 10, 'x')", [ORG.WJS]), /42501/, "leader reopens");
    // Administrator reopens with a reason.
    const admin = (sql, params) => runAs(db, "admin", sql, params);
    await refused(admin("select public.reopen_checkin($1, 2026, 10, '  ')", [ORG.WJS]), /reason_required/, "no reason");
    await admin("select public.reopen_checkin($1, 2026, 10, 'Sample correction')", [ORG.WJS]);
    const ev = await q(`select action, reason from checkin_events e join monthly_checkins c on c.id = e.checkin_id
      where c.organization_id = $1 and c.year = 2026 and c.month = 10 order by e.created_at, e.action desc`, [ORG.WJS]);
    assert.deepEqual(ev.rows.map((r) => r.action), ["submitted", "reopened"]);
    const r = await save(q, ORG.WJS, 2026, 10, "story", "after reopen", 1);
    assert.equal(r.row_version, 2);
  });
});

test("Statuses: on time, late, overdue only from the first month, draft, not started", async () => {
  await as(db, "wjsLeader", async (q, sys) => {
    // Pretend check-ins started in January 2026 so earlier months can be overdue in this test.
    await sys("create or replace function app.checkin_first_month() returns date language sql immutable as $$ select date '2026-01-01' $$");
    await fillAll(q, ORG.WJS, 2026, 9);
    await submit(q, ORG.WJS, 2026, 9);
    await fillAll(q, ORG.WJS, 2026, 8);
    await submit(q, ORG.WJS, 2026, 8);
    // August was due 2026-09-09; make its submit late, September's on time.
    await sys(`update monthly_checkins set submitted_at = '2026-09-10 18:00:00+00' where organization_id = $1 and month = 8`, [ORG.WJS]);
    await sys(`update monthly_checkins set submitted_at = '2026-10-14 18:00:00+00' where organization_id = $1 and month = 9`, [ORG.WJS]);
    await save(q, ORG.WJS, 2026, 10, "story", "draft");
    const rows = (await q("select year, month, status from public.checkin_months($1)", [ORG.WJS])).rows;
    const st = Object.fromEntries(rows.map((r) => [`${r.year}-${r.month}`, r.status]));
    assert.equal(st["2026-8"], "submitted_late");
    assert.equal(st["2026-9"], "submitted_on_time");
    assert.equal(st["2026-7"], "overdue");
    assert.ok(["draft", "overdue"].includes(st["2026-10"]));
    assert.equal(rows[0].month >= 10 || rows[0].year > 2026, true, "newest first");
  });
  await as(db, "wjsLeader", async (q) => {
    // With the real first month (December 2026), an earlier month filled in is a draft, never overdue.
    await save(q, ORG.WJS, 2026, 9, "story", "filled in early");
    const rows = (await q("select year, month, status from public.checkin_months($1)", [ORG.WJS])).rows;
    const sep = rows.find((r) => r.year === 2026 && r.month === 9);
    assert.equal(sep.status, "draft");
    assert.ok(rows.every((r) => r.status !== "overdue"));
  });
});

test("8 (board). board reviewers read submitted check-ins only, never drafts", async () => {
  await as(db, "wjsLeader", async (q, sys) => {
    await fillAll(q, ORG.WJS, 2026, 9);
    await submit(q, ORG.WJS, 2026, 9);
    await save(q, ORG.WJS, 2026, 10, "story", "draft only");
    const board = (sql, params) => runAs(db, "board", sql, params);
    const c = await board("select year, month from monthly_checkins where organization_id = $1 order by month", [ORG.WJS]);
    assert.deepEqual(c.rows.map((r) => r.month), [9]);
    const a = await board("select count(*)::int as n from checkin_answers where organization_id = $1", [ORG.WJS]);
    assert.equal(a.rows[0].n, 5);
    const months = await board("select month from public.checkin_months($1)", [ORG.WJS]);
    assert.deepEqual(months.rows.map((r) => r.month), [9]);
    const n = await board("select public.checkin_numbers($1, 2026, 9) as r", [ORG.WJS]);
    assert.ok(n.rows[0].r);
    await refused(board("select public.checkin_numbers($1, 2026, 10)", [ORG.WJS]), /42501/, "draft numbers");
    const h = await board("select count(*)::int as n from checkin_answer_history where organization_id = $1", [ORG.WJS]);
    assert.equal(h.rows[0].n, 0, "board sees no history");
  });
});

test("3. numbers: missing is null, not zero; counts events, attendance, rehearsals, volunteers", async () => {
  await as(db, "wjsLeader", async (q, sys) => {
    const empty = (await q("select public.checkin_numbers($1, 2026, 10) as r", [ORG.WJS])).rows[0].r;
    assert.equal(empty.events, 0);
    assert.equal(empty.attendance, null);
    assert.equal(empty.volunteer_hours, null);
    assert.equal(empty.volunteers, null);
    const ev = (await sys(`insert into program_items (organization_id, kind, item_date, name, activity_type, created_by, updated_by)
      values ($1, 'event', '2026-10-03', 'Sample concert', 'performance', $2, $2) returning id`, [ORG.WJS, PERSON.wjsLeader])).rows[0].id;
    await sys(`insert into program_items (organization_id, kind, item_date, name, rehearsal_kind, created_by, updated_by)
      values ($1, 'rehearsal', '2026-10-01', 'Sample rehearsal', 'full_group', $2, $2)`, [ORG.WJS, PERSON.wjsLeader]);
    const m = (await sys(`select r.metric_id, v.id as vid from app.item_metrics r
      join metric_versions v on v.metric_id = r.metric_id where r.role = 'attendance' order by v.version desc limit 1`)).rows[0];
    await sys(`insert into item_values (item_id, organization_id, metric_id, metric_version_id, value, created_by, updated_by)
      values ($1, $2, $3, $4, 120, $5, $5)`, [ev, ORG.WJS, m.metric_id, m.vid, PERSON.wjsLeader]);
    const n = (await q("select public.checkin_numbers($1, 2026, 10) as r", [ORG.WJS])).rows[0].r;
    assert.equal(n.events, 1);
    assert.equal(Number(n.attendance), 120);
    assert.equal(n.rehearsals, 1);
  });
  await as(db, "wjytLeader", async (q) => {
    await refused(q("select public.checkin_numbers($1, 2026, 10)", [ORG.WJS]), /42501/, "cross-AO numbers");
  });
});

test("8 to 11. photos: recorded after upload, photographer required to submit, type and size, lock", async () => {
  await as(db, "wjsLeader", async (q, sys) => {
    const path = `${ORG.WJS}/00000000-0000-4000-9000-000000000001.jpg`;
    await refused(q("select public.add_checkin_photo($1, 2026, 10, $2, null, null)", [ORG.WJS, path]),
      /photo_missing_file/, "no file yet");
    await putFile(sys, "wjsLeader", path);
    await refused(q("select public.add_checkin_photo($1, 2026, 10, $2, null, null)", [ORG.WJYT, path]),
      /42501/, "other AO");
    const id = (await q("select public.add_checkin_photo($1, 2026, 10, $2, null, 'Sample caption') as id", [ORG.WJS, path])).rows[0].id;
    // Bad type and size.
    const gif = `${ORG.WJS}/00000000-0000-4000-9000-000000000002.gif`;
    await putFile(sys, "wjsLeader", gif, "image/gif");
    await refused(q("select public.add_checkin_photo($1, 2026, 10, $2, 'A', null)", [ORG.WJS, gif]), /photo_type/, "gif");
    const big = `${ORG.WJS}/00000000-0000-4000-9000-000000000003.png`;
    await putFile(sys, "wjsLeader", big, "image/png", 10485761);
    await refused(q("select public.add_checkin_photo($1, 2026, 10, $2, 'A', null)", [ORG.WJS, big]), /photo_size/, "size");
    // Someone else's upload cannot be claimed.
    const other = `${ORG.WJS}/00000000-0000-4000-9000-000000000004.jpg`;
    await putFile(sys, "wjsContributor", other);
    await refused(q("select public.add_checkin_photo($1, 2026, 10, $2, 'A', null)", [ORG.WJS, other]), /photo_missing_file/, "not mine");

    await fillAll(q, ORG.WJS, 2026, 10);
    await refused(submit(q, ORG.WJS, 2026, 10), /photographer_missing/, "photographer missing");
    const v = (await q("select public.save_photo_details($1, 'Sample Photographer', 'Sample caption', 1) as v", [id])).rows[0].v;
    assert.equal(v, 2);
    await refused(q("select public.save_photo_details($1, 'X', null, 1)", [id]), /photo_conflict/, "stale photo save");
    await submit(q, ORG.WJS, 2026, 10);
    await refused(q("select public.remove_photo($1)", [id]), /photo_locked/, "remove after submit");
    const seen = await q("select photographer from report_photos where id = $1", [id]);
    assert.equal(seen.rows[0].photographer, "Sample Photographer");
  });
  await as(db, "wjytLeader", async (q, sys) => {
    const path = `${ORG.WJS}/00000000-0000-4000-9000-000000000005.jpg`;
    await putFile(sys, "wjsLeader", path);
    const r = await q("select count(*)::int as n from report_photos");
    assert.equal(r.rows[0].n, 0, "WJYT leader sees no WJS photos");
  });
});

test("16. storage: uploads only into your own AO's folder", async () => {
  await as(db, "wjsLeader", async (q) => {
    await q(`insert into storage.objects (bucket_id, name, owner_id, metadata) values ('report-photos', $1, $2, '{}')`,
      [`${ORG.WJS}/00000000-0000-4000-9000-000000000010.jpg`, authId(PERSON.wjsLeader)]);
    await refused(q(`insert into storage.objects (bucket_id, name, owner_id, metadata) values ('report-photos', $1, $2, '{}')`,
      [`${ORG.WJYT}/00000000-0000-4000-9000-000000000011.jpg`, authId(PERSON.wjsLeader)]), /row-level security|42501/, "other AO folder");
  });
  await as(db, "board", async (q) => {
    await refused(q(`insert into storage.objects (bucket_id, name, owner_id, metadata) values ('report-photos', $1, $2, '{}')`,
      [`${ORG.WJS}/00000000-0000-4000-9000-000000000012.jpg`, authId(PERSON.board)]), /row-level security|42501/, "board uploads");
  });
});

test("15. reminders: overdue and due within 7 days, for the person's AOs", async () => {
  await as(db, "wjsLeader", async (q, sys) => {
    await sys("create or replace function app.checkin_first_month() returns date language sql immutable as $$ select date '2026-01-01' $$");
    const r = await q("select short_name, year, month, status from public.my_checkin_reminders()");
    assert.ok(r.rows.length > 0);
    assert.ok(r.rows.every((x) => x.short_name === "WJS"), "own AO only");
    assert.ok(r.rows.some((x) => x.status === "overdue"));
  });
  await as(db, "wjsLeader", async (q) => {
    // Real first month (December 2026): nothing is due before January 2027.
    const r = await q("select count(*)::int as n from public.my_checkin_reminders()");
    assert.equal(r.rows[0].n, 0);
  });
});

test("my_access shows the page to AO members, staff, board, and admins", async () => {
  for (const [who, sees] of [["wjsContributor", true], ["staff", true], ["board", true], ["admin", true], ["former", null]]) {
    await as(db, who, async (q) => {
      const r = (await q("select public.my_access() as a")).rows[0].a;
      if (sees === null) assert.equal(r?.sees_checkins ?? false, false, who);
      else assert.equal(r.sees_checkins, sees, who);
    });
  }
});
