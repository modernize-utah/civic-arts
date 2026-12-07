// Task 2.4b acceptance tests: enrollment counts. Numbers match docs/tasks/task-2-4b-criteria.md.
// All values are made-up samples.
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

const FP = (n) => String(n).padStart(64, "a");

async function setup(sys) {
  const year = (await sys(`insert into reporting_periods (kind, name, starts_on, ends_on)
    values ('calendar_year', '2026', '2026-01-01', '2026-12-31') returning id`)).rows[0].id;
  const m = {};
  for (const r of (await sys("select role, metric_id from app.enrollment_metrics")).rows) m[r.role] = r.metric_id;
  return { year, m };
}

const save = (q, org, period, metric, category, value, expected = 0, { estimate = false, note = null } = {}) =>
  q("select public.save_enrollment_count($1, $2, $3, $4, $5, $6, $7, $8) as r", [org, period, metric, category, value, estimate, note, expected])
    .then((r) => r.rows[0].r);

const replace = (q, org, period, fp, counts, counted = 3, skipped = 0) =>
  q("select public.replace_enrollment_counts($1, $2, $3, $4, $5, $6::jsonb) as id", [org, period, fp, counted, skipped, JSON.stringify(counts)])
    .then((r) => r.rows[0].id);

const value = async (sys, org, period, metric, category) =>
  (await sys("select value from enrollment_counts where organization_id = $1 and period_id = $2 and metric_id = $3 and category = $4",
    [org, period, metric, category])).rows[0]?.value;

// 13 ---------------------------------------------------------------------------------------
test("13. the seven enrollment metrics are in the catalog at version 1, and save_report_value refuses them", async () => {
  const rows = (await db.query(`select m.name, m.frequency, m.status, m.current_version, v.unit, v.period_type, v.calculated
    from metrics m join metric_versions v on v.metric_id = m.id where m.frequency = 'enrollment' order by m.name`)).rows;
  assert.equal(rows.length, 7);
  for (const r of rows) {
    assert.equal(r.current_version, 1, r.name);
    assert.equal(r.status, "confirmed", r.name);
    assert.equal(r.unit, "count", r.name);
    assert.equal(r.period_type, "calendar_year", r.name);
    assert.equal(r.calculated, false, r.name);
  }
  await as(db, "admin", async (q, sys) => {
    const s = await setup(sys);
    await refused(q("select public.save_report_value($1, $2, $3, null, 1, false, null, 0)", [ORG.WJS, s.year, s.m.total]),
      /metric_not_entered/, "per-period screen");
  });
});

// Who ------------------------------------------------------------------------------------------
test("11. who may type counts: each role allowed and refused", async () => {
  for (const [who, org, ok] of [
    ["admin", ORG.WJS, true],
    ["wjsLeader", ORG.WJS, true],
    ["wjsContributor", ORG.WJS, true],
    ["staff", ORG.WJYT, true],
    ["staff", ORG.CASWJ, true],
    ["wjytLeader", ORG.WJYT, true],
    ["wjsLeader", ORG.WJYT, false],
    ["wjytLeader", ORG.WJS, false],
    ["board", ORG.WJS, false],
    ["former", ORG.WJS, false],
  ]) {
    await as(db, who, async (q, sys) => {
      const s = await setup(sys);
      if (ok) {
        const r = await save(q, org, s.year, s.m.total, "all", 40);
        assert.equal(r.row_version, 1, `${who} in ${org}`);
        assert.equal((await q("select * from enrollment_counts where organization_id = $1", [org])).rows.length, 1);
      } else {
        await refused(save(q, org, s.year, s.m.total, "all", 40), /42501|not_allowed/, `${who} in ${org}`);
      }
    });
  }
});

test("2, 6. only administrators replace counts from a CSV", async () => {
  for (const who of ["wjsLeader", "wjsContributor", "staff", "board"]) {
    await as(db, who, async (q, sys) => {
      const s = await setup(sys);
      await refused(replace(q, ORG.WJS, s.year, FP(1), [{ role: "total", category: "all", value: 3 }]), /42501|not_allowed/, who);
    });
  }
});

test("11. nobody sees another organization's counts; board and signed-out see nothing", async () => {
  await as(db, "admin", async (q, sys) => {
    const s = await setup(sys);
    await save(q, ORG.WJS, s.year, s.m.total, "all", 40);
    await save(q, ORG.WJYT, s.year, s.m.total, "all", 30);
    await replace(q, ORG.WJYT, s.year, FP(2), [{ role: "total", category: "all", value: 30 }]);
    const seen = async (who, table) =>
      [...new Set((await runAs(db, who, `select organization_id from ${table}`)).rows.map((r) => r.organization_id))].sort();
    for (const t of ["enrollment_counts", "enrollment_count_history"]) {
      assert.deepEqual(await seen("wjsLeader", t), [ORG.WJS], `wjsLeader ${t}`);
      assert.deepEqual(await seen("wjytLeader", t), [ORG.WJYT], `wjytLeader ${t}`);
      assert.equal((await seen("staff", t)).length, 2, `staff ${t}`);
      assert.deepEqual(await seen("board", t), [], `board ${t}`);
      assert.deepEqual(await seen("former", t), [], `former ${t}`);
    }
    assert.deepEqual(await seen("wjsLeader", "enrollment_imports"), []);
    assert.deepEqual(await seen("wjytLeader", "enrollment_imports"), [ORG.WJYT]);
    await refused(runAs(db, "anon", "select * from enrollment_counts"), /42501|permission denied/, "signed out");
  });
});

test("11. suspended or ended access stops on the next request", async () => {
  await as(db, "wjsContributor", async (q, sys) => {
    const s = await setup(sys);
    await save(q, ORG.WJS, s.year, s.m.total, "all", 10);
    await sys("update memberships set suspended_at = now() where person_id = $1", [PERSON.wjsContributor]);
    await refused(save(q, ORG.WJS, s.year, s.m.total, "all", 11, 1), /42501|not_allowed/, "suspended");
    assert.equal((await q("select * from enrollment_counts")).rows.length, 0);
    await sys("update memberships set suspended_at = null, ends_on = app.today() - 1 where person_id = $1", [PERSON.wjsContributor]);
    await refused(save(q, ORG.WJS, s.year, s.m.total, "all", 11, 1), /42501|not_allowed/, "ended");
  });
});

test("11. tables cannot be written directly", async () => {
  await as(db, "admin", async (q, sys) => {
    const s = await setup(sys);
    await save(q, ORG.WJS, s.year, s.m.total, "all", 10);
    await refused(q("update enrollment_counts set value = 1"), /42501|permission denied/, "update");
    await refused(q("delete from enrollment_counts"), /42501|permission denied/, "delete");
    await refused(q("delete from enrollment_count_history"), /42501|permission denied/, "delete history");
    await refused(q(`insert into enrollment_imports (organization_id, period_id, fingerprint, rows_counted, rows_skipped, created_by)
      values ($1, $2, $3, 1, 0, $4)`, [ORG.WJS, s.year, FP(9), PERSON.admin]), /42501|permission denied/, "insert import");
  });
});

// Typing ---------------------------------------------------------------------------------------
test("1, 2. calendar year only; categories are the form's choices; ZIPs are 5 digits", async () => {
  await as(db, "admin", async (q, sys) => {
    const s = await setup(sys);
    const fy = (await sys(`insert into reporting_periods (kind, name, starts_on, ends_on)
      values ('fiscal_year', 'FY 2026-2027', '2026-07-01', '2027-06-30') returning id`)).rows[0].id;
    await refused(save(q, ORG.WJS, fy, s.m.total, "all", 5), /enrollment_calendar_year/, "fiscal year");
    await save(q, ORG.WJS, s.year, s.m.total, "all", 20);
    await save(q, ORG.WJS, s.year, s.m.age_range, "13_17", 4);
    await save(q, ORG.WJS, s.year, s.m.role, "crew_tech", 2);
    await save(q, ORG.WJS, s.year, s.m.heard, "social_media", 3);
    await save(q, ORG.WJS, s.year, s.m.zip, "84084", 5);
    await save(q, ORG.WJS, s.year, s.m.zip, "not_valid", 1);
    await refused(save(q, ORG.WJS, s.year, s.m.zip, "8408", 1), /enrollment_category/, "short ZIP");
    await refused(save(q, ORG.WJS, s.year, s.m.age_range, "12_and_under", 1), /enrollment_category/, "unknown age range");
    await refused(save(q, ORG.WJS, s.year, s.m.total, "under_13", 1), /enrollment_category/, "total has one category");
    // CASWJ (General Volunteer/Participant, decision 4) can hold counts too.
    await save(q, ORG.CASWJ, s.year, s.m.total, "all", 6);
  });
});

test("3. a save that names an old version is refused", async () => {
  await as(db, "wjsLeader", async (q, sys) => {
    const s = await setup(sys);
    await save(q, ORG.WJS, s.year, s.m.total, "all", 20);
    await runAs(db, "wjsContributor", "select public.save_enrollment_count($1, $2, $3, 'all', 21, false, null, 1)", [ORG.WJS, s.year, s.m.total]);
    await refused(save(q, ORG.WJS, s.year, s.m.total, "all", 22, 1), /report_conflict/, "stale");
    await refused(save(q, ORG.WJS, s.year, s.m.role, "actor", 2, 3), /report_conflict/, "first save that expects a version");
  });
});

test("4, 5. missing is not zero; counts are whole numbers; the sum rules", async () => {
  await as(db, "admin", async (q, sys) => {
    const s = await setup(sys);
    const r = await save(q, ORG.WJS, s.year, s.m.age_range, "18_24", null);
    assert.equal(r.value, null);
    await save(q, ORG.WJS, s.year, s.m.age_range, "25_34", 0);
    assert.equal(Number(await value(sys, ORG.WJS, s.year, s.m.age_range, "25_34")), 0);
    await refused(save(q, ORG.WJS, s.year, s.m.age_range, "35_54", 1.5), /value_whole_number/, "decimal");
    await refused(save(q, ORG.WJS, s.year, s.m.age_range, "35_54", -1), /value_negative/, "negative");

    // Parts without a total are allowed; once the total is entered, the parts cannot exceed it.
    await save(q, ORG.WJS, s.year, s.m.age_range, "35_54", 30);
    await refused(save(q, ORG.WJS, s.year, s.m.total, "all", 20), /age_over_total/, "age ranges over total");
    await save(q, ORG.WJS, s.year, s.m.total, "all", 40);
    await save(q, ORG.WJS, s.year, s.m.zip, "84084", 25);
    await refused(save(q, ORG.WJS, s.year, s.m.zip, "84088", 20), /zip_over_total/, "ZIPs over total");
    await save(q, ORG.WJS, s.year, s.m.west_jordan, "all", 25);
    await refused(save(q, ORG.WJS, s.year, s.m.other_residents, "all", 16), /residency_over_total/, "residents over total");
    await save(q, ORG.WJS, s.year, s.m.other_residents, "all", 15);
    // Roles and sources may add up to more than the total (people pick several).
    await save(q, ORG.WJS, s.year, s.m.role, "musician", 40);
    await save(q, ORG.WJS, s.year, s.m.role, "volunteer", 40);
    await save(q, ORG.WJS, s.year, s.m.heard, "friend_family", 40);
    await save(q, ORG.WJS, s.year, s.m.heard, "school", 40);
  });
});

test("9. estimate, note, and history with who and when", async () => {
  await as(db, "wjsLeader", async (q, sys) => {
    const s = await setup(sys);
    await save(q, ORG.WJS, s.year, s.m.total, "all", 20, 0, { estimate: true, note: "Sample: count from the sign-in sheet" });
    await save(q, ORG.WJS, s.year, s.m.total, "all", 22, 1);
    await refused(save(q, ORG.WJS, s.year, s.m.total, "all", 22, 2, { note: "x".repeat(501) }), /note_too_long/, "long note");
    const h = (await q("select row_version, value, is_estimate, note, source, changed_by from enrollment_count_history order by row_version")).rows;
    assert.deepEqual(h.map((x) => [x.row_version, Number(x.value), x.is_estimate, x.source]), [[1, 20, true, "typed"], [2, 22, false, "typed"]]);
    assert.ok(h.every((x) => x.changed_by === PERSON.wjsLeader));
    const people = (await q("select display_name from public.report_people($1)", [ORG.WJS])).rows;
    assert.equal(people.length, 1);
  });
});

// CSV replace -----------------------------------------------------------------------------------
test("6, 7. replacing from a CSV sets the year's counts, zeroes counts not in the file, and keeps history", async () => {
  await as(db, "admin", async (q, sys) => {
    const s = await setup(sys);
    await save(q, ORG.WJS, s.year, s.m.total, "all", 9, 0, { estimate: true, note: "Sample typed" });
    await save(q, ORG.WJS, s.year, s.m.zip, "84081", 4);
    const id = await replace(q, ORG.WJS, s.year, FP(3), [
      { role: "total", category: "all", value: 3 },
      { role: "age_range", category: "under_13", value: 1 },
      { role: "age_range", category: "35_54", value: 2 },
      { role: "zip", category: "84084", value: 3 },
      { role: "role", category: "musician", value: 3 },
      { role: "role", category: "actor", value: 1 },
      { role: "west_jordan", category: "all", value: 2 },
      { role: "other_residents", category: "all", value: 1 },
    ], 3, 5);
    assert.equal(Number(await value(sys, ORG.WJS, s.year, s.m.total, "all")), 3);
    assert.equal(Number(await value(sys, ORG.WJS, s.year, s.m.zip, "84081")), 0, "ZIP not in the file is now 0");
    const t = (await sys("select row_version, is_estimate, note from enrollment_counts where metric_id = $1 and organization_id = $2", [s.m.total, ORG.WJS])).rows[0];
    assert.deepEqual([t.row_version, t.is_estimate, t.note], [2, false, null]);
    const h = (await sys(`select h.row_version, h.value, h.source, h.import_id from enrollment_count_history h
      join enrollment_counts c on c.id = h.count_id where c.metric_id = $1 and c.organization_id = $2 order by h.row_version`, [s.m.total, ORG.WJS])).rows;
    assert.deepEqual(h.map((x) => [x.row_version, Number(x.value), x.source]), [[1, 9, "typed"], [2, 3, "csv"]]);
    assert.equal(h[1].import_id, id);
    const imp = (await sys("select rows_counted, rows_skipped, created_by from enrollment_imports where id = $1", [id])).rows[0];
    assert.deepEqual([imp.rows_counted, imp.rows_skipped, imp.created_by], [3, 5, PERSON.admin]);

    // The same file is refused for the same organization and year; another organization is fine.
    await refused(replace(q, ORG.WJS, s.year, FP(3), [{ role: "total", category: "all", value: 3 }]), /enrollment_file_used/, "same file");
    await replace(q, ORG.WJYT, s.year, FP(3), [{ role: "total", category: "all", value: 2 }]);
    // A newer export (a different file) replaces again.
    await replace(q, ORG.WJS, s.year, FP(4), [{ role: "total", category: "all", value: 4 }, { role: "zip", category: "84084", value: 4 }]);
    assert.equal(Number(await value(sys, ORG.WJS, s.year, s.m.age_range, "under_13")), 0);
  });
});

test("5, 6. a CSV replace follows the same rules, all or nothing", async () => {
  await as(db, "admin", async (q, sys) => {
    const s = await setup(sys);
    await refused(replace(q, ORG.WJS, s.year, FP(5), [{ role: "total", category: "all", value: 2 }, { role: "zip", category: "84084", value: 3 }]),
      /zip_over_total/, "ZIPs over total");
    await refused(replace(q, ORG.WJS, s.year, FP(6), [{ role: "age_range", category: "unknown", value: 1 }]), /enrollment_counts_bad/, "bad category");
    await refused(replace(q, ORG.WJS, s.year, FP(7), [{ role: "total", category: "all", value: 1 }, { role: "total", category: "all", value: 2 }]),
      /enrollment_counts_bad/, "the same count twice");
    await refused(replace(q, ORG.WJS, s.year, "not-a-fingerprint", []), /enrollment_counts_bad/, "bad fingerprint");
    assert.equal((await sys("select count(*)::int n from enrollment_counts")).rows[0].n, 0, "nothing saved");
    assert.equal((await sys("select count(*)::int n from enrollment_imports")).rows[0].n, 0, "no import recorded");
    // A refused file can be used again once fixed.
    await replace(q, ORG.WJS, s.year, FP(5), [{ role: "total", category: "all", value: 3 }, { role: "zip", category: "84084", value: 3 }]);
  });
});

// Lock ---------------------------------------------------------------------------------------
test("10. the calendar-year submission locks counts; administrators reopen", async () => {
  await as(db, "wjsLeader", async (q, sys) => {
    const s = await setup(sys);
    await save(q, ORG.WJS, s.year, s.m.total, "all", 10);
    await q("select public.submit_report($1, $2)", [ORG.WJS, s.year]);
    for (const who of ["wjsLeader", "wjsContributor", "staff", "admin"]) {
      await refused(runAs(db, who, "select public.save_enrollment_count($1, $2, $3, 'all', 11, false, null, 1)", [ORG.WJS, s.year, s.m.total]),
        /report_locked/, who);
    }
    await refused(runAs(db, "admin", "select public.replace_enrollment_counts($1, $2, $3, 1, 0, '[]'::jsonb)", [ORG.WJS, s.year, FP(8)]),
      /report_locked/, "replace");
    await runAs(db, "admin", "select public.reopen_report($1, $2, 'Sample: fix a count')", [ORG.WJS, s.year]);
    await save(q, ORG.WJS, s.year, s.m.total, "all", 11, 1);
  });
});

// 12: privacy ----------------------------------------------------------------------------------
test("12. counts only: no column names or describes a person, and nothing crosses age and ZIP", async () => {
  const cols = (await db.query(`select table_name, column_name from information_schema.columns
    where table_schema = 'public' and table_name like 'enrollment%' order by 1, 2`)).rows;
  assert.ok(cols.length > 0);
  for (const c of cols) {
    assert.ok(!/name|birth|email|phone|guardian|address|accessib|person_id|token/.test(c.column_name), `${c.table_name}.${c.column_name}`);
  }
  // One category per count: a count is either an age range or a ZIP, never both.
  const ages = (await db.query("select app.enrollment_category_ok('age_range', '84084') a, app.enrollment_category_ok('zip', 'under_13') z")).rows[0];
  assert.deepEqual([ages.a, ages.z], [false, false]);
});
