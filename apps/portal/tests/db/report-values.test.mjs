// Task 2.3 acceptance tests: entering numbers, conflicts, unit rules, submit and reopen.
// Numbers match docs/tasks/task-2-3-criteria.md. All values are made-up samples.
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

// Sets up a calendar year 2026, a fiscal year 2026-2027, and looks up the five metrics.
async function setup(sys) {
  const year = (await sys(`insert into reporting_periods (kind, name, starts_on, ends_on)
    values ('calendar_year', '2026', '2026-01-01', '2026-12-31') returning id`)).rows[0].id;
  const fy = (await sys(`insert into reporting_periods (kind, name, starts_on, ends_on)
    values ('fiscal_year', 'FY 2026-2027', '2026-07-01', '2027-06-30') returning id`)).rows[0].id;
  const id = async (name) => (await sys("select id from metrics where name = $1", [name])).rows[0].id;
  return {
    year,
    fy,
    westJordan: await id("Participants who live in West Jordan"),
    others: await id("Participants from other communities"),
    request: await id("CASWJ funding request"),
    visits: await id("Website site visits"),
    total: await id("Total participants"),
    attendance: await id("Attendance per event"),
  };
}

const save = (q, org, period, metric, value, expected = 0, { month = null, estimate = false, note = null } = {}) =>
  q("select public.save_report_value($1, $2, $3, $4, $5, $6, $7, $8) as r", [
    org, period, metric, month, value, estimate, note, expected,
  ]).then((res) => res.rows[0].r);

// 1, 11 ----------------------------------------------------------------------
test("11. who may see and enter: each role in the table, allowed and refused", async () => {
  for (const [who, org, ok] of [
    ["admin", ORG.WJS, true],
    ["wjsLeader", ORG.WJS, true],
    ["wjsContributor", ORG.WJS, true],
    ["staff", ORG.WJS, true],
    ["staff", ORG.WJYT, true],
    ["wjsLeader", ORG.WJYT, false],
    ["wjsContributor", ORG.WJYT, false],
    ["wjytLeader", ORG.WJS, false],
    ["board", ORG.WJS, false],
    ["former", ORG.WJS, false],
  ]) {
    await as(db, who, async (q, sys) => {
      const s = await setup(sys);
      if (ok) {
        const r = await save(q, org, s.year, s.westJordan, 12);
        assert.equal(r.row_version, 1, `${who} in ${org}`);
        const seen = await q("select value from report_values where organization_id = $1", [org]);
        assert.equal(seen.rows.length, 1, `${who} sees it`);
      } else {
        await refused(save(q, org, s.year, s.westJordan, 12), /42501|not_allowed/, `${who} in ${org}`);
      }
    });
  }
});

test("11. nobody sees another organization's numbers unless the table allows it", async () => {
  await as(db, "admin", async (q, sys) => {
    const s = await setup(sys);
    await save(q, ORG.WJS, s.year, s.westJordan, 30);
    await save(q, ORG.WJYT, s.year, s.westJordan, 40);
    await save(q, ORG.CASWJ, s.year, s.visits, 500, 0, { month: 1 });
    const count = async (who) => {
      const r = await runAs(db, who, "select organization_id from report_values order by organization_id");
      return r.rows.map((x) => x.organization_id);
    };
    assert.deepEqual(await count("wjsLeader"), [ORG.WJS]);
    assert.deepEqual(await count("wjsContributor"), [ORG.WJS]);
    assert.deepEqual(await count("wjytLeader"), [ORG.WJYT]);
    assert.equal((await count("staff")).length, 3);
    assert.deepEqual(await count("board"), []);
    assert.deepEqual(await count("former"), []);
    assert.equal((await runAs(db, "board", "select * from report_value_history")).rows.length, 0);
    assert.equal((await runAs(db, "wjsLeader", "select * from report_value_history")).rows.length, 1);
  });
});

test("11. suspended or ended access stops on the next request", async () => {
  await as(db, "wjsContributor", async (q, sys) => {
    const s = await setup(sys);
    await save(q, ORG.WJS, s.year, s.westJordan, 5);
    await sys("update memberships set suspended_at = now() where person_id = $1", [PERSON.wjsContributor]);
    await refused(save(q, ORG.WJS, s.year, s.westJordan, 6, 1), /42501|not_allowed/, "suspended");
    assert.equal((await q("select * from report_values")).rows.length, 0);
    await sys("update memberships set suspended_at = null, ends_on = app.today() - 1 where person_id = $1", [PERSON.wjsContributor]);
    await refused(save(q, ORG.WJS, s.year, s.westJordan, 6, 1), /42501|not_allowed/, "ended");
  });
});

test("1. my_report_orgs lists only the organizations a person may see, and who may submit", async () => {
  const orgs = async (who) =>
    as(db, who, async (q) => (await q("select short_name, can_submit from public.my_report_orgs()")).rows);
  assert.deepEqual(await orgs("wjsLeader"), [{ short_name: "WJS", can_submit: true }]);
  assert.deepEqual(await orgs("wjsContributor"), [{ short_name: "WJS", can_submit: false }]);
  assert.equal((await orgs("staff")).length, 3);
  assert.ok((await orgs("staff")).every((o) => !o.can_submit));
  assert.ok((await orgs("admin")).every((o) => o.can_submit));
  assert.deepEqual(await orgs("board"), []);
  const access = await as(db, "board", async (q) => (await q("select public.my_access() a")).rows[0].a);
  assert.equal(access.sees_reports, false);
  const leader = await as(db, "wjsLeader", async (q) => (await q("select public.my_access() a")).rows[0].a);
  assert.equal(leader.sees_reports, true);
});

test("11. tables cannot be written directly, only through the functions", async () => {
  await as(db, "admin", async (q, sys) => {
    const s = await setup(sys);
    const r = await save(q, ORG.WJS, s.year, s.westJordan, 5);
    await refused(q("update report_values set value = 99 where id = $1", [r.id]), /42501|permission denied/, "update");
    await refused(q("delete from report_values where id = $1", [r.id]), /42501|permission denied/, "delete");
    await refused(q("delete from report_value_history"), /42501|permission denied/, "history delete");
    await refused(
      q("insert into report_submissions (organization_id, period_id, locked) values ($1, $2, true)", [ORG.WJS, s.year]),
      /42501|permission denied/,
      "submission insert",
    );
  });
});

// 4 --------------------------------------------------------------------------
test("4. a save that names an old version is refused; the newer value stays", async () => {
  await as(db, "wjsLeader", async (q, sys) => {
    const s = await setup(sys);
    const first = await save(q, ORG.WJS, s.year, s.westJordan, 10);
    const second = await save(q, ORG.WJS, s.year, s.westJordan, 11, first.row_version);
    assert.equal(second.row_version, 2);
    // A second screen still at version 1.
    await refused(save(q, ORG.WJS, s.year, s.westJordan, 99, 1), /report_conflict/, "stale version");
    // A second screen that saw nothing yet.
    await refused(save(q, ORG.WJS, s.year, s.westJordan, 99, 0), /report_conflict/, "first save race");
    const now = (await q("select value::int v, row_version from report_values")).rows[0];
    assert.deepEqual(now, { v: 11, row_version: 2 });
    // "Use mine": save again naming the version now there.
    const mine = await save(q, ORG.WJS, s.year, s.westJordan, 99, 2);
    assert.equal(mine.row_version, 3);
  });
});

// 5 --------------------------------------------------------------------------
test("5. missing is not zero: null and 0 are kept apart", async () => {
  await as(db, "wjsLeader", async (q, sys) => {
    const s = await setup(sys);
    await save(q, ORG.WJS, s.year, s.westJordan, 0);
    const a = await save(q, ORG.WJS, s.year, s.others, 4);
    await save(q, ORG.WJS, s.year, s.others, null, a.row_version);
    const rows = (await q("select metric_id, value from report_values order by value nulls last")).rows;
    assert.equal(rows.length, 2);
    assert.equal(Number(rows[0].value), 0);
    assert.equal(rows[1].value, null);
  });
});

// 6 --------------------------------------------------------------------------
test("6. unit rules, calculated metrics, frequency, and the reported-by rule", async () => {
  await as(db, "admin", async (q, sys) => {
    const s = await setup(sys);
    await refused(save(q, ORG.WJS, s.year, s.westJordan, 2.5), /value_whole_number/, "count with decimals");
    await refused(save(q, ORG.WJS, s.year, s.westJordan, -1), /value_negative/, "negative count");
    await refused(save(q, ORG.WJS, s.fy, s.request, 100.123), /value_decimals/, "three decimals");
    await refused(save(q, ORG.WJS, s.fy, s.request, -5), /value_negative/, "negative dollars");
    const ok = await save(q, ORG.WJS, s.fy, s.request, 1500.5);
    assert.equal(Number(ok.value), 1500.5);
    await refused(save(q, ORG.WJS, s.year, s.total, 10), /metric_not_entered/, "calculated");
    await refused(save(q, ORG.WJS, s.year, s.attendance, 10), /metric_not_entered/, "per event (Task 2.4)");
    // Reported by: website figures only for CASWJ; AO metrics only for AOs.
    await refused(save(q, ORG.WJS, s.year, s.visits, 10, 0, { month: 1 }), /metric_reported_by/, "website for an AO");
    await refused(save(q, ORG.CASWJ, s.year, s.westJordan, 10), /metric_reported_by/, "AO metric for CASWJ");
    // Period type: the funding request is a fiscal-year metric.
    await refused(save(q, ORG.WJS, s.year, s.request, 10), /metric_period_type/, "fiscal metric in a calendar year");
    // Months: monthly needs 1 to 12; per period has none.
    await refused(save(q, ORG.CASWJ, s.year, s.visits, 10), /month_required/, "monthly without month");
    await refused(save(q, ORG.WJS, s.year, s.westJordan, 10, 0, { month: 3 }), /month_not_allowed/, "month on per period");
    await refused(save(q, ORG.CASWJ, s.year, s.visits, 10, 0, { month: 13 }), /23514|check/, "month 13");
    for (let m = 1; m <= 12; m++) await save(q, ORG.CASWJ, s.year, s.visits, 100 + m, 0, { month: m });
    assert.equal((await q("select count(*)::int n from report_values where metric_id = $1", [s.visits])).rows[0].n, 12);
    // Archived periods take no numbers.
    await sys("update reporting_periods set archived_at = now() where id = $1", [s.year]);
    await refused(save(q, ORG.WJS, s.year, s.others, 1), /period_archived/, "archived period");
  });
});

test("6. a season of one organization takes numbers only for that organization", async () => {
  await as(db, "admin", async (q, sys) => {
    const season = (await sys(`insert into reporting_periods (kind, organization_id, name, starts_on, ends_on)
      values ('season', $1, 'Sample season', '2026-08-01', '2027-05-31') returning id`, [ORG.WJS])).rows[0].id;
    const id = (await q(`select public.add_metric('Sample season count', 'participation', 'each_ao', null, 'per_period',
      'confirmed', 'A sample count.', 'count', false, null, 'any', 'typed') id`)).rows[0].id;
    await save(q, ORG.WJS, season, id, 3);
    await refused(save(q, ORG.WJYT, season, id, 3), /period_org/, "other organization's season");
  });
});

// 7 --------------------------------------------------------------------------
test("7. estimate mark and note up to 500 characters", async () => {
  await as(db, "wjsContributor", async (q, sys) => {
    const s = await setup(sys);
    const r = await save(q, ORG.WJS, s.year, s.westJordan, 20, 0, { estimate: true, note: "  Counted from sign-in sheets.  " });
    assert.equal(r.is_estimate, true);
    assert.equal(r.note, "Counted from sign-in sheets.");
    await refused(save(q, ORG.WJS, s.year, s.westJordan, 20, 1, { note: "x".repeat(501) }), /note_too_long/, "long note");
  });
});

// 8 --------------------------------------------------------------------------
test("8. every save keeps who and when in the value's history", async () => {
  await as(db, "wjsLeader", async (q, sys) => {
    const s = await setup(sys);
    const a = await save(q, ORG.WJS, s.year, s.westJordan, 1);
    const b = await save(q, ORG.WJS, s.year, s.westJordan, 2, a.row_version);
    await save(q, ORG.WJS, s.year, s.westJordan, null, b.row_version);
    const h = (await q("select row_version, value, changed_by from report_value_history order by row_version")).rows;
    assert.deepEqual(h.map((x) => [x.row_version, x.value === null ? null : Number(x.value)]), [[1, 1], [2, 2], [3, null]]);
    assert.ok(h.every((x) => x.changed_by === PERSON.wjsLeader));
    const audit = await sys("select count(*)::int n from audit_events where table_name = 'report_values'");
    assert.equal(audit.rows[0].n, 3);
  });
});

// 9 --------------------------------------------------------------------------
test("9. submit locks; only submitters submit; only administrators reopen, with a reason", async () => {
  await as(db, "wjsLeader", async (q, sys) => {
    const s = await setup(sys);
    const a = await save(q, ORG.WJS, s.year, s.westJordan, 7);
    const asWho = (who, sql, p) => runAs(db, who, sql, p);

    await refused(asWho("wjsContributor", "select public.submit_report($1, $2)", [ORG.WJS, s.year]), /not_allowed|42501/, "contributor submit");
    await refused(asWho("staff", "select public.submit_report($1, $2)", [ORG.WJS, s.year]), /not_allowed|42501/, "staff submit");
    await refused(asWho("wjytLeader", "select public.submit_report($1, $2)", [ORG.WJS, s.year]), /not_allowed|42501/, "other AO submit");

    await q("select public.submit_report($1, $2)", [ORG.WJS, s.year]);
    await refused(q("select public.submit_report($1, $2)", [ORG.WJS, s.year]), /already_submitted/, "twice");
    for (const who of ["wjsLeader", "wjsContributor", "staff", "admin"]) {
      await refused(
        asWho(who, "select public.save_report_value($1, $2, $3, null, 8, false, null, $4)", [ORG.WJS, s.year, s.westJordan, a.row_version]),
        /report_locked/,
        `${who} after submit`,
      );
    }
    // The fiscal year is a separate report and stays open.
    await save(q, ORG.WJS, s.fy, s.request, 100);

    await refused(q("select public.reopen_report($1, $2, 'Fix a typo')", [ORG.WJS, s.year]), /not_allowed|42501/, "leader reopen");
    await refused(asWho("admin", "select public.reopen_report($1, $2, '  ')", [ORG.WJS, s.year]), /reason_required/, "no reason");
    await asWho("admin", "select public.reopen_report($1, $2, 'Sample: correct a count')", [ORG.WJS, s.year]);
    await refused(asWho("admin", "select public.reopen_report($1, $2, 'Again')", [ORG.WJS, s.year]), /not_submitted/, "not locked");
    await save(q, ORG.WJS, s.year, s.westJordan, 8, a.row_version);
    await q("select public.submit_report($1, $2)", [ORG.WJS, s.year]);

    const ev = (await q("select action, reason, actor_person_id from report_submission_events order by created_at, action desc")).rows;
    assert.deepEqual(ev.map((e) => e.action).sort(), ["reopened", "submitted", "submitted"]);
    assert.equal(ev.find((e) => e.action === "reopened").reason, "Sample: correct a count");
    assert.equal(ev.find((e) => e.action === "reopened").actor_person_id, PERSON.admin);
    const sub = (await q("select locked, submitted_by from report_submissions")).rows[0];
    assert.deepEqual(sub, { locked: true, submitted_by: PERSON.wjsLeader });
  });
});

// 10 -------------------------------------------------------------------------
test("10. each number is tied to the version in effect for its period", async () => {
  await as(db, "admin", async (q, sys) => {
    const s = await setup(sys);
    const y2027 = (await sys(`insert into reporting_periods (kind, name, starts_on, ends_on)
      values ('calendar_year', '2027', '2027-01-01', '2027-12-31') returning id`)).rows[0].id;
    const v1 = (await sys("select id from metric_versions where metric_id = $1 and version = 1", [s.westJordan])).rows[0].id;
    const first = await save(q, ORG.WJS, s.year, s.westJordan, 10);
    assert.equal(first.metric_version_id, v1);
    await q(`insert into metric_versions (metric_id, definition, unit, calculated, period_type, effective_on, reason, created_by)
      values ($1, 'Sample new meaning.', 'count', false, 'calendar_year', '2027-01-01', 'Sample change', $2)`, [s.westJordan, PERSON.admin]);
    const v2 = (await sys("select id from metric_versions where metric_id = $1 and version = 2", [s.westJordan])).rows[0].id;
    // 2026 keeps version 1, even when changed again; 2027 uses version 2.
    const again = await save(q, ORG.WJS, s.year, s.westJordan, 11, first.row_version);
    assert.equal(again.metric_version_id, v1);
    const next = await save(q, ORG.WJS, y2027, s.westJordan, 12);
    assert.equal(next.metric_version_id, v2);
  });
});

// 12 -------------------------------------------------------------------------
test("12. WJYT numbers are organization totals only: no person columns", async () => {
  const cols = (await db.query(`select column_name from information_schema.columns
    where table_schema = 'public' and table_name in ('report_values', 'report_value_history') order by 1`)).rows.map((r) => r.column_name);
  for (const c of cols) assert.ok(!/name|birth|age|grade|school|address|email|phone/.test(c), `column ${c}`);
});

test("4, 9. names of the people who saved or submitted, only for those who may see the numbers", async () => {
  await as(db, "admin", async (q, sys) => {
    const s = await setup(sys);
    await save(q, ORG.WJS, s.year, s.westJordan, 3);
    const names = async (who, org) => (await runAs(db, who, "select display_name from public.report_people($1)", [org])).rows;
    assert.deepEqual(await names("wjsContributor", ORG.WJS), [{ display_name: "Sample Admin" }]);
    assert.deepEqual(await names("wjytLeader", ORG.WJS), []);
    assert.deepEqual(await names("board", ORG.WJS), []);
  });
});
