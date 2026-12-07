// Task 2.7 acceptance tests: volunteer hours. Numbers match docs/tasks/task-2-7-criteria.md.
// All names and emails are made-up example.com samples.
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

const FP = (n) => String(n).padStart(64, "c");

async function setup(sys) {
  const year = (await sys(`insert into reporting_periods (kind, name, starts_on, ends_on)
    values ('calendar_year', '2025', '2025-01-01', '2025-12-31') returning id`)).rows[0].id;
  const fy = (await sys(`insert into reporting_periods (kind, name, starts_on, ends_on)
    values ('fiscal_year', 'FY 2025-2026', '2025-07-01', '2026-06-30') returning id`)).rows[0].id;
  return { year, fy };
}

const E = (org, date, hours, who, extra = {}) => ({
  org, date, hours, category: "Front of House", project: "General - WJS", entered_by: "Sample Coordinator", row: 2, ...who, ...extra,
});
const sample = () => [
  E(ORG.WJS, "2025-03-01", 2, { name: "Sample Adult One", email: "One@example.com" }, { row: 2 }),
  E(ORG.WJS, "2025-03-08", 3.5, { name: "Sample Adult One", email: "one@example.com" }, { row: 3 }),
  E(ORG.WJS, "2025-04-01", 1, { name: "Sample Adult Two" }, { row: 4, category: "Event Setup" }),
  E(ORG.WJYT, "2025-05-01", 4, { youth: "Youth 1" }, { row: 5 }),
  E(ORG.WJYT, "2025-05-02", 2, { youth: "Youth 2" }, { row: 6 }),
];
const imp = (q, period, fp, entries, kind = "log", problems = []) =>
  q("select public.import_volunteer_hours($1, $2, $3, $4, $5::jsonb, $6::jsonb) as id",
    [period, kind, fp, "volunteer-log.csv", JSON.stringify(entries), JSON.stringify(problems)]).then((r) => r.rows[0].id);
const totals = (q, org, from = "2025-01-01", to = "2025-12-31") =>
  q("select public.volunteer_totals($1, $2, $3) as t", [org, from, to]).then((r) => r.rows[0].t);

test("thirteen task categories from the template", async () => {
  const n = (await db.query("select count(*)::int as n from volunteer_task_categories")).rows[0].n;
  assert.equal(n, 13);
});

test("only administrators import; one file covers several organizations; the same file is refused twice", async () => {
  await as(db, "admin", async (q, sys) => {
    const s = await setup(sys);
    const id = await imp(q, s.year, FP(1), sample(), "log", [{ row: 7, reason: "No organization" }]);
    const r = (await sys("select organizations, rows_ready, rows_problem from volunteer_imports where id = $1", [id])).rows[0];
    assert.equal(r.organizations.length, 2);
    assert.equal(r.rows_ready, 5);
    assert.equal(r.rows_problem, 1);
    await refused(imp(q, s.year, FP(1), sample()), /volunteer_file_used/, "same file");
  });
  for (const who of ["wjsLeader", "wjsContributor", "staff", "board"]) {
    await as(db, who, async (q, sys) => {
      const s = await setup(sys);
      await refused(imp(q, s.year, FP(2), sample()), /not_allowed|42501/, who);
    });
  }
});

test("row rules: calendar year only, dates inside the year, known category, hours above 0 and at most 24", async () => {
  await as(db, "admin", async (q, sys) => {
    const s = await setup(sys);
    await refused(imp(q, s.fy, FP(3), sample()), /volunteer_calendar_year/, "fiscal year");
    for (const [label, change] of [
      ["date outside the year", { date: "2024-12-31" }],
      ["unknown category", { category: "Juggling" }],
      ["zero hours", { hours: 0 }],
      ["over 24 hours", { hours: 25 }],
    ]) {
      const bad = sample();
      Object.assign(bad[0], change);
      await refused(imp(q, s.year, FP(4), bad), /volunteer_entries_bad/, label);
    }
    const n = (await sys("select count(*)::int as n from volunteer_imports")).rows[0].n;
    assert.equal(n, 0, "nothing kept from refused files");
  });
});

test("youth are stored only as Youth N, never with a name or email", async () => {
  await as(db, "admin", async (q, sys) => {
    const s = await setup(sys);
    const mixed = sample();
    mixed[3].name = "Should Not Be Kept";
    mixed[3].email = "kid@example.com";
    await imp(q, s.year, FP(5), mixed);
    const youth = (await sys("select volunteer_name, volunteer_email, youth_label from volunteer_entries where youth_label is not null order by youth_label")).rows;
    assert.deepEqual(youth.map((r) => [r.volunteer_name, r.volunteer_email, r.youth_label]), [[null, null, "Youth 1"], [null, null, "Youth 2"]]);
    const bad = sample();
    bad[3].youth = "Sample Kid";
    await refused(imp(q, s.year, FP(6), bad), /volunteer_entries_bad/, "a name in the youth label");
  });
});

test("totals: hours, entries, unique volunteers by email then name, by month and category; missing is not zero", async () => {
  await as(db, "admin", async (q, sys) => {
    const s = await setup(sys);
    let t = await totals(q, ORG.WJS);
    assert.equal(t.imported, false);
    assert.equal(t.hours, null);
    await imp(q, s.year, FP(7), sample());
    t = await totals(q, ORG.WJS);
    assert.equal(t.imported, true);
    assert.equal(t.hours, 6.5);
    assert.equal(t.entries, 3);
    assert.equal(t.unique_volunteers, 2, "same email in two cases counts once");
    assert.deepEqual(t.by_month.map((m) => [m.month, m.hours]), [["2025-03", 5.5], ["2025-04", 1]]);
    assert.deepEqual(t.by_category.map((c) => c.name), ["Event Setup", "Front of House"]);
    const y = await totals(q, ORG.WJYT);
    assert.equal(y.unique_volunteers, 2);
    assert.equal(y.youth_entries, 2);
  });
});

test("a newer file replaces the year for the organizations in it and never double counts", async () => {
  await as(db, "admin", async (q, sys) => {
    const s = await setup(sys);
    await imp(q, s.year, FP(8), sample());
    const later = sample().filter((e) => e.org === ORG.WJS);
    later.push(E(ORG.WJS, "2025-06-01", 1.5, { name: "Sample Adult Three" }, { row: 9 }));
    await imp(q, s.year, FP(9), later);
    const t = await totals(q, ORG.WJS);
    assert.equal(t.hours, 8, "6.5 + 1.5, the first file not added again");
    const y = await totals(q, ORG.WJYT);
    assert.equal(y.hours, 6, "WJYT untouched: it was not in the newer file");
    const kept = (await sys("select count(*)::int as n from volunteer_entries")).rows[0].n;
    assert.equal(kept, 9, "earlier entries kept as history");
  });
});

test("names: administrators, CASWJ staff, and the AO's leaders; others see totals only", async () => {
  const look = (who, org) =>
    as(db, who, async (q, sys) => {
      const s = await setup(sys);
      await sys("select set_config('request.jwt.claim.sub', $1, true)", ["00000000-0000-4000-8900-000000000001"]);
      await sys("set local role authenticated");
      await sys("select public.import_volunteer_hours($1, 'log', $2, 'f.csv', $3::jsonb, '[]'::jsonb)", [s.year, FP(10), JSON.stringify(sample())]);
      await sys("reset role");
      const names = (await q("select count(*)::int as n from volunteer_entries where organization_id = $1", [org])).rows[0].n;
      let tot = null;
      try {
        tot = (await totals(q, org)).hours;
      } catch {
        tot = "refused";
      }
      return { names, tot };
    });
  assert.deepEqual(await look("admin", ORG.WJS), { names: 3, tot: 6.5 });
  assert.deepEqual(await look("staff", ORG.WJS), { names: 3, tot: 6.5 });
  assert.deepEqual(await look("wjsLeader", ORG.WJS), { names: 3, tot: 6.5 });
  assert.deepEqual(await look("wjsContributor", ORG.WJS), { names: 0, tot: 6.5 });
  assert.deepEqual(await look("wjsLeader", ORG.WJYT), { names: 0, tot: "refused" });
  assert.deepEqual(await look("board", ORG.WJS), { names: 0, tot: "refused" });
  assert.deepEqual(await look("former", ORG.WJS), { names: 0, tot: "refused" });
});

test("a locked calendar-year report refuses a file for that organization", async () => {
  await as(db, "admin", async (q, sys) => {
    const s = await setup(sys);
    await sys(`insert into report_submissions (organization_id, period_id, locked, submitted_by, submitted_at)
      values ($1, $2, true, $3, now())`, [ORG.WJYT, s.year, PERSON.admin]);
    await refused(imp(q, s.year, FP(11), sample()), /report_locked/, "locked");
  });
});
