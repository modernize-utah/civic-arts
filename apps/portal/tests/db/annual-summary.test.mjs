// Task 2.8 acceptance tests: the combined CASWJ view and its access. docs/tasks/task-2-8-criteria.md.
// All values are made-up samples.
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

async function setup(sys) {
  const year = (await sys(`insert into reporting_periods (kind, name, starts_on, ends_on)
    values ('calendar_year', '2025', '2025-01-01', '2025-12-31') returning id`)).rows[0].id;
  const fy = (await sys(`insert into reporting_periods (kind, name, starts_on, ends_on)
    values ('fiscal_year', 'FY 2024-2025', '2024-07-01', '2025-06-30') returning id`)).rows[0].id;
  const nfy = (await sys(`insert into reporting_periods (kind, name, starts_on, ends_on)
    values ('fiscal_year', 'FY 2025-2026', '2025-07-01', '2026-06-30') returning id`)).rows[0].id;
  const ticket = (await sys("select id from budget_lines where name = 'Ticket Sales'")).rows[0].id;
  const funding = (await sys("select id from budget_lines where name = 'CASWJ Funding'")).rows[0].id;
  const imp = (await sys(`insert into budget_imports (organization_id, period_id, fingerprint, file_name, rows_ready, rows_problem, created_by)
    values ($1, $2, $3, 'b.csv', 2, 0, $4) returning id`, [ORG.WJS, fy, "d".repeat(64), PERSON.admin])).rows[0].id;
  await sys(`insert into budget_import_lines (import_id, organization_id, line_id, proposed, projected, actual, row_number)
    values ($1, $2, $3, 1000, 1000, 800, 6), ($1, $2, $4, 500, 500, 500, 14)`, [imp, ORG.WJS, ticket, funding]);
  return { year, fy, nfy };
}

const combined = (q, year) => q("select public.combined_summary($1) as s", [year]).then((r) => r.rows[0].s);

test("the combined view: administrators, CASWJ staff, and board reviewers; not AO leaders or contributors", async () => {
  for (const who of ["admin", "staff", "board"]) {
    await as(db, who, async (q, sys) => {
      const s = await setup(sys);
      const c = await combined(q, s.year);
      assert.equal(c.year.name, "2025", who);
      assert.equal(c.fiscal_year.name, "FY 2024-2025", `${who}: the fiscal year ending in that year`);
      assert.equal(c.next_fiscal_year.name, "FY 2025-2026", who);
      const wjs = c.orgs.find((o) => o.id === ORG.WJS);
      assert.equal(wjs.finance.actual.earned, 800, who);
      assert.equal(wjs.finance.caswj_funding.actual, 500, `${who}: allocation given on its own`);
      assert.equal(wjs.next_proposed, false, who);
      assert.equal(JSON.stringify(c).includes("@"), false, `${who}: no emails`);
    });
  }
  for (const who of ["wjsLeader", "wjsContributor", "former"]) {
    await as(db, who, async (q, sys) => {
      const s = await setup(sys);
      await refused(combined(q, s.year), /not_allowed|42501/, who);
    });
  }
});

test("board reviewers still see no organization's own numbers, budgets, or summaries", async () => {
  await as(db, "board", async (q, sys) => {
    const s = await setup(sys);
    await refused(q("select public.item_totals($1, '2025-01-01', '2025-12-31')", [ORG.WJS]), /not_allowed|42501/, "item totals");
    await refused(q("select public.org_budget_summary($1, $2)", [ORG.WJS, s.fy]), /not_allowed|42501/, "budget summary");
    const n = (await q("select count(*)::int as n from budget_imports")).rows[0].n;
    assert.equal(n, 0, "budget tables");
  });
});

test("combined view only for calendar years; item_totals still works for report readers", async () => {
  await as(db, "admin", async (q, sys) => {
    const s = await setup(sys);
    await refused(combined(q, s.fy), /summary_calendar_year/, "fiscal year");
  });
  await as(db, "wjsContributor", async (q, sys) => {
    await setup(sys);
    const t = (await q("select public.item_totals($1, '2025-01-01', '2025-12-31') as t", [ORG.WJS])).rows[0].t;
    assert.equal(t.activities, 0);
  });
});

test("my_access says who sees finance and the combined view", async () => {
  const access = async (who) => as(db, who, async (q) => (await q("select public.my_access() as a")).rows[0].a);
  const a = await access("board");
  assert.equal(a.sees_combined, true);
  assert.equal(a.sees_finance, false);
  assert.equal(a.sees_reports, false);
  const c = await access("wjsContributor");
  assert.equal(c.sees_combined, false);
  assert.equal(c.sees_finance, false);
  const l = await access("wjsLeader");
  assert.equal(l.sees_finance, true);
  assert.equal(l.sees_combined, false);
});
