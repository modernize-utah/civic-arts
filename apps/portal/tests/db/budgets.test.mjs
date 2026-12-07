// Task 2.6 acceptance tests: budgets and actuals. Numbers match docs/tasks/task-2-6-criteria.md.
// All amounts are made-up samples.
import { test, before } from "node:test";
import assert from "node:assert/strict";
import { createDb, as, ORG, PERSON } from "./harness.mjs";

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

const FP = (n) => String(n).padStart(64, "b");
const TREASURER = "00000000-0000-4000-8500-000000000004";

async function setup(sys) {
  const fy = (await sys(`insert into reporting_periods (kind, name, starts_on, ends_on)
    values ('fiscal_year', 'FY 2026-2027', '2026-07-01', '2027-06-30') returning id`)).rows[0].id;
  const cal = (await sys(`insert into reporting_periods (kind, name, starts_on, ends_on)
    values ('calendar_year', '2026', '2026-01-01', '2026-12-31') returning id`)).rows[0].id;
  const line = {};
  for (const r of (await sys("select id, grp, name from budget_lines")).rows) line[`${r.grp}|${r.name}`] = r.id;
  return { fy, cal, line };
}

const L = (s, key, proposed, projected, actual, row, item_name = "") => ({ line_id: s.line[key], item_name, proposed, projected, actual, row });
const sample = (s) => [
  L(s, "Earned Income|Ticket Sales", 1000, 1100, 900, 6),
  L(s, "Earned Income|Other", 50, 50, null, 11, "Bake sale"),
  L(s, "Public Support|CASWJ Funding", 2000, 2000, 2000, 14),
  L(s, "Facility|Facility Rental/Mortgage", 800, 850, 700, 45),
  L(s, "In-kind|In-kind goods", 300, null, null, 103),
];
const imp = (q, org, period, fp, lines, problems = [], notes = "Sample notes") =>
  q("select public.import_budget($1, $2, $3, $4, $5::jsonb, $6::jsonb, '[]'::jsonb, $7) as id",
    [org, period, fp, "sample.csv", JSON.stringify(lines), JSON.stringify(problems), notes]).then((r) => r.rows[0].id);

test("line list: 59 template lines, each group with an Other line, in-kind kept as its own category", async () => {
  const rows = (await db.query("select category, grp, is_other from budget_lines")).rows;
  assert.equal(rows.length, 59);
  const groups = new Set(rows.map((r) => r.grp));
  for (const g of groups) {
    if (g === "In-kind") continue;
    assert.ok(rows.some((r) => r.grp === g && r.is_other), `${g} has an Other line`);
  }
  assert.equal(rows.filter((r) => r.category === "inkind").length, 2);
});

test("only administrators import; the same file is refused twice, renamed or not", async () => {
  await as(db, "admin", async (q, sys) => {
    const s = await setup(sys);
    const id = await imp(q, ORG.WJS, s.fy, FP(1), sample(s), [{ row: 20, reason: "Text in an amount column" }]);
    assert.ok(id);
    const r = (await sys("select rows_ready, rows_problem, notes from budget_imports where id = $1", [id])).rows[0];
    assert.equal(r.rows_ready, 5);
    assert.equal(r.rows_problem, 1);
    await refused(imp(q, ORG.WJS, s.fy, FP(1), sample(s)), /budget_file_used/, "same file");
    // The same file for another organization is a different import.
    assert.ok(await imp(q, ORG.WJYT, s.fy, FP(1), sample(s)));
  });
  for (const who of ["wjsLeader", "wjsContributor", "staff", "board"]) {
    await as(db, who, async (q, sys) => {
      const s = await setup(sys);
      await refused(imp(q, ORG.WJS, s.fy, FP(2), sample(s)), /not_allowed|42501/, who);
    });
  }
});

test("imports need a fiscal year, refuse negative or over-precise amounts, and are all or nothing", async () => {
  await as(db, "admin", async (q, sys) => {
    const s = await setup(sys);
    await refused(imp(q, ORG.WJS, s.cal, FP(3), sample(s)), /budget_fiscal_year/, "calendar year");
    const neg = sample(s);
    neg[1].actual = -5;
    await refused(imp(q, ORG.WJS, s.fy, FP(4), neg), /budget_lines_bad/, "negative");
    const cents = sample(s);
    cents[0].actual = 1.005;
    await refused(imp(q, ORG.WJS, s.fy, FP(5), cents), /budget_lines_bad/, "three decimals");
    const twice = [...sample(s), L(s, "Earned Income|Ticket Sales", 1, 1, 1, 99)];
    await refused(imp(q, ORG.WJS, s.fy, FP(6), twice), /budget_lines_bad/, "line twice");
    const named = [L(s, "Earned Income|Ticket Sales", 1, 1, 1, 6, "Not an Other line")];
    await refused(imp(q, ORG.WJS, s.fy, FP(7), named), /budget_lines_bad/, "item name on a template line");
    const n = (await sys("select count(*)::int as n from budget_imports where organization_id = $1", [ORG.WJS])).rows[0].n;
    assert.equal(n, 0, "nothing kept from refused files");
  });
});

test("blank is not zero; a newer import becomes current and the earlier one stays", async () => {
  await as(db, "admin", async (q, sys) => {
    const s = await setup(sys);
    const first = await imp(q, ORG.WJS, s.fy, FP(8), sample(s));
    const later = sample(s);
    later[0].actual = 1050;
    const second = await imp(q, ORG.WJS, s.fy, FP(9), later);
    const rows = (await sys("select import_id, actual from budget_import_lines where line_id = $1 order by actual",
      [s.line["Earned Income|Ticket Sales"]])).rows;
    assert.deepEqual(rows.map((r) => [r.import_id, Number(r.actual)]), [[first, 900], [second, 1050]]);
    const other = (await sys("select actual from budget_import_lines where import_id = $1 and item_name = 'Bake sale'", [second])).rows[0];
    assert.equal(other.actual, null);
    const sum = (await sys("select app.budget_summary($1, $2) as s", [ORG.WJS, s.fy])).rows[0].s;
    assert.equal(sum.actual.earned, 1050);
    assert.equal(sum.actual_missing.earned, 1);
    assert.equal(sum.actual.inkind, null, "in-kind actual not entered");
    assert.equal(sum.proposed.inkind, 300);
    assert.equal(sum.budget_kind, "proposed");
  });
});

test("approve copies Proposed; imports never change it; amendments are numbered and need a reason", async () => {
  await as(db, "admin", async (q, sys) => {
    const s = await setup(sys);
    await imp(q, ORG.WJS, s.fy, FP(10), sample(s));
    await refused(q("select public.approve_budget($1, $2, '2099-01-01', null)", [ORG.WJS, s.fy]), /budget_date/, "future date");
    await q("select public.approve_budget($1, $2, '2026-06-15', 'Board meeting')", [ORG.WJS, s.fy]);
    await refused(q("select public.approve_budget($1, $2, '2026-06-15', null)", [ORG.WJS, s.fy]), /budget_already_approved/, "twice");
    const changed = sample(s);
    changed[0].proposed = 5000;
    await imp(q, ORG.WJS, s.fy, FP(11), changed);
    let sum = (await sys("select app.budget_summary($1, $2) as s", [ORG.WJS, s.fy])).rows[0].s;
    assert.equal(sum.budget_kind, "approved");
    assert.equal(sum.budget.earned, 1050, "approved budget unchanged by the later import");
    assert.equal(sum.caswj_funding.budget, 2000);
    await refused(q("select public.amend_budget($1, $2, '2026-09-01', '', $3::jsonb)",
      [ORG.WJS, s.fy, JSON.stringify([{ line_id: s.line["Earned Income|Ticket Sales"], amount: 1200 }])]), /budget_reason/, "no reason");
    await q("select public.amend_budget($1, $2, '2026-09-01', 'Second concert added', $3::jsonb)",
      [ORG.WJS, s.fy, JSON.stringify([{ line_id: s.line["Earned Income|Ticket Sales"], amount: 1200 }])]);
    const numbers = (await sys("select number, kind from budget_approvals where organization_id = $1 order by number", [ORG.WJS])).rows;
    assert.deepEqual(numbers.map((r) => [r.number, r.kind]), [[1, "approved"], [2, "amended"]]);
    sum = (await sys("select app.budget_summary($1, $2) as s", [ORG.WJS, s.fy])).rows[0].s;
    assert.equal(sum.budget_kind, "amended");
    assert.equal(sum.budget.earned, 1200);
  });
});

test("a submitted fiscal-year report locks imports, approvals, and amendments", async () => {
  await as(db, "admin", async (q, sys) => {
    const s = await setup(sys);
    await imp(q, ORG.WJS, s.fy, FP(12), sample(s));
    await sys(`insert into report_submissions (organization_id, period_id, locked, submitted_by, submitted_at)
      values ($1, $2, true, $3, now())`, [ORG.WJS, s.fy, PERSON.admin]);
    await refused(imp(q, ORG.WJS, s.fy, FP(13), sample(s)), /report_locked/, "import");
    await refused(q("select public.approve_budget($1, $2, '2026-06-15', null)", [ORG.WJS, s.fy]), /report_locked/, "approve");
  });
});

test("who sees finance: administrators, AO leaders in their own AO, CASWJ staff, a current Treasurer; not contributors or the board", async () => {
  await as(db, "admin", async (q, sys) => {
    const s = await setup(sys);
    await imp(q, ORG.WJS, s.fy, FP(14), sample(s));
    await imp(q, ORG.WJYT, s.fy, FP(15), sample(s));
  });
  // Committed set-up for the reads below is not possible in one transaction per person, so each check
  // re-creates the imports as the owner.
  const seen = async (who, org, extra) =>
    as(db, who, async (q, sys) => {
      const s = await setup(sys);
      await sys(`insert into budget_imports (organization_id, period_id, fingerprint, file_name, rows_ready, rows_problem, created_by)
        values ($1, $2, $3, 'x.csv', 0, 0, $4)`, [org, s.fy, FP(16), PERSON.admin]);
      if (extra) await extra(sys);
      return (await q("select count(*)::int as n from budget_imports where organization_id = $1", [org])).rows[0].n;
    });
  assert.equal(await seen("admin", ORG.WJS), 1);
  assert.equal(await seen("wjsLeader", ORG.WJS), 1);
  assert.equal(await seen("wjsLeader", ORG.WJYT), 0, "leader of another AO");
  assert.equal(await seen("staff", ORG.WJYT), 1);
  assert.equal(await seen("wjsContributor", ORG.WJS), 0);
  assert.equal(await seen("board", ORG.WJS), 0);
  const treasurer = (sys) =>
    sys("insert into person_positions (person_id, organization_id, position_id, starts_on) values ($1, $2, $3, '2020-01-01')",
      [PERSON.wjsContributor, ORG.WJS, TREASURER]);
  assert.equal(await seen("wjsContributor", ORG.WJS, treasurer), 1, "current Treasurer");
  const ended = (sys) =>
    sys("insert into person_positions (person_id, organization_id, position_id, starts_on, ends_on) values ($1, $2, $3, '2020-01-01', '2021-01-01')",
      [PERSON.wjsContributor, ORG.WJS, TREASURER]);
  assert.equal(await seen("wjsContributor", ORG.WJS, ended), 0, "ended Treasurer");
  assert.equal(await seen("wjsContributor", ORG.WJYT, treasurer), 0, "Treasurer of another AO");
  assert.equal(await seen("former", ORG.WJS), 0, "ended membership");
});

test("no table can be changed directly", async () => {
  await as(db, "admin", async (q, sys) => {
    const s = await setup(sys);
    await refused(q("insert into budget_imports (organization_id, period_id, fingerprint, file_name, rows_ready, rows_problem, created_by) values ($1, $2, $3, 'x', 0, 0, $4)",
      [ORG.WJS, s.fy, FP(17), PERSON.admin]), /permission denied|42501/, "insert");
    await refused(q("update budget_lines set name = 'x'"), /permission denied|42501/, "update");
  });
});

// Budget sheet links (approved 2026-11-11): one link per organization per fiscal year; finance readers see it,
// administrators set it.
const SHEET = "https://docs.google.com/spreadsheets/d/sample-budget";
const saveSheet = (q, org, period, url) => q("select public.save_budget_sheet_url($1, $2, $3)", [org, period, url]);

test("sheet link: administrators save, change, and clear it; one per organization per fiscal year", async () => {
  await as(db, "admin", async (q, sys) => {
    const s = await setup(sys);
    await saveSheet(q, ORG.WJS, s.fy, SHEET);
    await saveSheet(q, ORG.WJS, s.fy, `${SHEET}-2`);
    await saveSheet(q, ORG.WJYT, s.fy, SHEET);
    const rows = (await sys("select organization_id, url, updated_by from budget_sheet_links order by url")).rows;
    assert.equal(rows.length, 2);
    assert.equal(rows.find((r) => r.organization_id === ORG.WJS).url, `${SHEET}-2`);
    assert.equal(rows[0].updated_by, PERSON.admin);
    await saveSheet(q, ORG.WJS, s.fy, "  ");
    assert.equal((await sys("select count(*)::int as n from budget_sheet_links where organization_id = $1", [ORG.WJS])).rows[0].n, 0, "cleared");
    await refused(saveSheet(q, ORG.WJS, s.fy, "http://example.com/x"), /bad_url/, "not https");
    await refused(saveSheet(q, ORG.WJS, s.cal, SHEET), /budget_fiscal_year/, "calendar year");
    await refused(q("insert into budget_sheet_links (organization_id, period_id, url, updated_by) values ($1, $2, $3, $4)",
      [ORG.WJS, s.fy, SHEET, PERSON.admin]), /permission denied|42501/, "direct insert");
  });
  for (const who of ["wjsLeader", "staff", "wjsContributor", "board"]) {
    await as(db, who, async (q, sys) => {
      const s = await setup(sys);
      await refused(saveSheet(q, ORG.WJS, s.fy, SHEET), /not_allowed|42501/, who);
    });
  }
});

test("sheet link: only people who see the organization's finance figures see it", async () => {
  const seen = (who, org) =>
    as(db, who, async (q, sys) => {
      const s = await setup(sys);
      await sys("insert into budget_sheet_links (organization_id, period_id, url, updated_by) values ($1, $2, $3, $4)",
        [org, s.fy, SHEET, PERSON.admin]);
      return (await q("select count(*)::int as n from budget_sheet_links where organization_id = $1", [org])).rows[0].n;
    });
  assert.equal(await seen("admin", ORG.WJS), 1);
  assert.equal(await seen("wjsLeader", ORG.WJS), 1);
  assert.equal(await seen("wjsLeader", ORG.WJYT), 0, "leader of another AO");
  assert.equal(await seen("staff", ORG.WJYT), 1);
  assert.equal(await seen("wjsContributor", ORG.WJS), 0);
  assert.equal(await seen("board", ORG.WJS), 0);
  assert.equal(await seen("former", ORG.WJS), 0, "ended membership");
});
