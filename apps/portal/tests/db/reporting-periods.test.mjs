// Task 2.1 acceptance tests: reporting periods. Numbers match docs/tasks/task-2-1-criteria.md.
import { test, before } from "node:test";
import assert from "node:assert/strict";
import { createDb, as, runAs, ORG, PERSON } from "./harness.mjs";

let db;
before(async () => {
  db = await createDb();
});

const add = (q, row) =>
  q(
    `insert into reporting_periods (kind, organization_id, name, starts_on, ends_on, created_by)
     values ($1, $2, $3, $4, $5, $6) returning id`,
    [row.kind, row.org ?? null, row.name ?? "Sample period", row.start, row.end, row.by ?? PERSON.admin],
  );

async function refused(promise, pattern, label) {
  await assert.rejects(promise, (err) => {
    assert.match(`${err.code} ${err.message}`, pattern, `${label}: got ${err.code} ${err.message}`);
    return true;
  }, label);
}

// 1 and 2 -------------------------------------------------------------------
test("1. an administrator adds a period of each type", async () => {
  await as(db, "admin", async (q) => {
    await add(q, { kind: "calendar_year", name: "2026", start: "2026-01-01", end: "2026-12-31" });
    await add(q, { kind: "fiscal_year", name: "FY 2026-2027", start: "2026-07-01", end: "2027-06-30" });
    await add(q, { kind: "season", org: ORG.WJS, name: "2026-2027 Season", start: "2026-08-15", end: "2027-05-31" });
    await add(q, { kind: "grant", org: null, name: "Sample city grant", start: "2026-07-01", end: "2027-06-30" });
    await add(q, { kind: "custom", org: ORG.WJYT, name: "Sample summer program", start: "2026-06-01", end: "2026-08-31" });
    const { rows } = await q("select kind from reporting_periods order by kind");
    assert.deepEqual(rows.map((r) => r.kind), ["calendar_year", "custom", "fiscal_year", "grant", "season"]);
  });
});

test("2. the database refuses wrong dates, duplicate years, overlapping seasons, and inactive organizations", async () => {
  await as(db, "admin", async (q, sys) => {
    await refused(add(q, { kind: "custom", org: ORG.WJS, start: "2026-05-01", end: "2026-04-30" }), /reporting_periods_order/, "end before start");
    await refused(add(q, { kind: "calendar_year", start: "2026-02-01", end: "2027-01-31" }), /calendar_dates/, "calendar not Jan 1");
    await refused(add(q, { kind: "calendar_year", start: "2026-01-01", end: "2026-12-30" }), /calendar_dates/, "calendar short");
    await refused(add(q, { kind: "fiscal_year", start: "2026-01-01", end: "2026-12-31" }), /fiscal_dates/, "fiscal not Jul 1");
    await refused(add(q, { kind: "fiscal_year", org: ORG.WJS, start: "2026-07-01", end: "2027-06-30" }), /reporting_periods_owner/, "fiscal with org");
    await refused(add(q, { kind: "season", start: "2026-07-01", end: "2027-06-30" }), /reporting_periods_owner/, "season without org");

    await add(q, { kind: "calendar_year", name: "2025", start: "2025-01-01", end: "2025-12-31" });
    await refused(add(q, { kind: "calendar_year", name: "2025 again", start: "2025-01-01", end: "2025-12-31" }), /^23505/, "second calendar year");
    await add(q, { kind: "fiscal_year", name: "FY 2025-2026", start: "2025-07-01", end: "2026-06-30" });
    await refused(add(q, { kind: "fiscal_year", start: "2025-07-01", end: "2026-06-30" }), /^23505/, "second fiscal year");

    await add(q, { kind: "season", org: ORG.WJS, name: "Season A", start: "2025-09-01", end: "2026-05-31" });
    await refused(add(q, { kind: "season", org: ORG.WJS, start: "2026-05-31", end: "2026-08-31" }), /season_overlap/, "touching season");
    await refused(add(q, { kind: "season", org: ORG.WJS, start: "2025-01-01", end: "2027-01-01" }), /season_overlap/, "covering season");
    // Another organization's season, and grants, may overlap.
    await add(q, { kind: "season", org: ORG.WJYT, name: "WJYT season", start: "2025-09-01", end: "2026-05-31" });
    await add(q, { kind: "grant", org: ORG.WJS, name: "Grant one", start: "2025-07-01", end: "2026-06-30" });
    await add(q, { kind: "grant", org: ORG.WJS, name: "Grant two", start: "2025-07-01", end: "2026-06-30" });

    await sys("update organizations set active = false where id = $1", [ORG.WJYT]);
    await refused(add(q, { kind: "grant", org: ORG.WJYT, start: "2026-07-01", end: "2027-06-30" }), /inactive_org/, "inactive org");
  });
});

// 3 and 4 -------------------------------------------------------------------
test("3 and 4. edit, archive, and restore follow the same rules and are in the history; nothing is deleted", async () => {
  await as(db, "admin", async (q) => {
    const a = (await add(q, { kind: "season", org: ORG.WJS, name: "Season A", start: "2025-09-01", end: "2026-05-31" })).rows[0].id;
    const b = (await add(q, { kind: "season", org: ORG.WJS, name: "Season B", start: "2026-09-01", end: "2027-05-31" })).rows[0].id;
    await refused(q("update reporting_periods set starts_on = '2026-05-01' where id = $1", [b]), /season_overlap/, "edit into overlap");
    const edit = await q("update reporting_periods set name = 'Season B renamed', ends_on = '2027-06-15' where id = $1", [b]);
    assert.equal(edit.affectedRows, 1);
    await q("update reporting_periods set archived_at = now() where id = $1", [a]);
    await q("update reporting_periods set archived_at = null where id = $1", [a]);
    const del = await q("delete from reporting_periods where id = $1", [a]).catch((e) => e);
    assert.ok(del instanceof Error ? /permission denied/.test(del.message) : del.affectedRows === 0, "delete must fail");
    const history = await q(
      "select action, actor_person_id from audit_events where table_name = 'reporting_periods' and record_id in ($1, $2) order by id",
      [a, b],
    );
    assert.deepEqual(history.rows.map((r) => r.action), ["insert", "insert", "update", "update", "update"]);
    assert.ok(history.rows.every((r) => r.actor_person_id === PERSON.admin));
  });
});

// 5 -------------------------------------------------------------------------
test("5. only administrators change periods; everyone signed in reads them; signed-out visitors see nothing", async () => {
  await db.exec("begin");
  try {
    const id = (
      await db.query(
        "insert into reporting_periods (kind, name, starts_on, ends_on) values ('calendar_year', '2030', '2030-01-01', '2030-12-31') returning id",
      )
    ).rows[0].id;
    for (const who of ["wjsLeader", "wjsContributor", "staff", "board", "wjytLeader"]) {
      const read = await runAs(db, who, "select id from reporting_periods where id = $1", [id]);
      assert.equal(read.rows.length, 1, `${who} reads`);
      await assert.rejects(
        runAs(
          db,
          who,
          "insert into reporting_periods (kind, organization_id, name, starts_on, ends_on, created_by) values ('season', $1, 'X', '2031-01-01', '2031-06-30', $2)",
          [ORG.WJS, PERSON[who]],
        ),
        /row-level security/,
        `${who} insert`,
      );
      const upd = await runAs(db, who, "update reporting_periods set name = 'Changed' where id = $1", [id]);
      assert.equal(upd.affectedRows, 0, `${who} update`);
      const arch = await runAs(db, who, "update reporting_periods set archived_at = now() where id = $1", [id]);
      assert.equal(arch.affectedRows, 0, `${who} archive`);
    }
    await assert.rejects(runAs(db, "anon", "select * from reporting_periods"), /permission denied/, "anon");
    // An administrator cannot add a period in someone else's name.
    await assert.rejects(
      runAs(
        db,
        "admin",
        "insert into reporting_periods (kind, name, starts_on, ends_on, created_by) values ('custom', 'X', '2031-01-01', '2031-02-01', $1)",
        [PERSON.wjsLeader],
      ),
      /row-level security/,
    );
  } finally {
    await db.exec("rollback");
  }
});
