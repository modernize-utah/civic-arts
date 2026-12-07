// Task 2.2 acceptance tests: the metric catalog. Numbers match docs/tasks/task-2-2-criteria.md.
import { test, before } from "node:test";
import assert from "node:assert/strict";
import { createDb, as, runAs, PERSON } from "./harness.mjs";

let db;
before(async () => {
  db = await createDb();
});

const addMetric = (q, over = {}) => {
  const m = {
    name: "Sample metric",
    area: "attendance",
    reported_by: "each_ao",
    source: "Sample source",
    frequency: "per_event",
    status: "confirmed",
    definition: "A sample definition.",
    unit: "count",
    calculated: false,
    formula: null,
    period_type: "calendar_year",
    entry: "events",
    ...over,
  };
  return q("select public.add_metric($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12) as id", [
    m.name, m.area, m.reported_by, m.source, m.frequency, m.status, m.definition, m.unit, m.calculated, m.formula, m.period_type, m.entry,
  ]);
};

async function refused(promise, pattern, label) {
  await assert.rejects(promise, (err) => {
    assert.match(`${err.code} ${err.message}`, pattern, `${label}: got ${err.code} ${err.message}`);
    return true;
  }, label);
}

// 1 -------------------------------------------------------------------------
// The starting list (36) plus the Task 2.4 catalog changes (5 new metrics; 4 rehearsal metrics confirmed
// with a version 2 from 2026-01-01; tests/db/events-rehearsals.test.mjs checks those in detail).
test("1. the starting list is in the catalog, each metric at version 1 with its status", async () => {
  const { rows } = await db.query(`
    select m.name, m.status, m.current_version, count(v.id)::int versions,
      bool_and(v.effective_on is null) filter (where v.version = 1) from_start
    from metrics m join metric_versions v on v.metric_id = m.id group by m.id order by m.name`);
  assert.equal(rows.length, 59); // plus 7 enrollment metrics (Task 2.4b) and 11 totals and yearly website figures (Task 2.5)
  assert.ok(rows.every((r) => r.from_start), "every version 1 applies from the start");
  const revised = rows.filter((r) => r.current_version !== 1).map((r) => r.name).sort();
  assert.deepEqual(revised, [
    "Participants called to a rehearsal",
    "Participants present at a rehearsal",
    "Rehearsal participation rate",
    "Rehearsals held",
  ]);
  assert.ok(rows.every((r) => r.versions === r.current_version));
  const open = rows.filter((r) => r.status === "open").map((r) => r.name).sort();
  assert.deepEqual(open, [
    "Contributed revenue",
    "In-kind value of volunteer time",
    "Self-generated revenue",
    "Uses of each named venue",
  ]);
  const caswj = (await db.query("select name from metrics where reported_by = 'caswj' order by name")).rows.map((r) => r.name);
  assert.deepEqual(caswj, ["Website site visits", "Website site visits, yearly", "Website unique visitors", "Website unique visitors, yearly"]);
});

// 3 and 4 -------------------------------------------------------------------
test("3 and 4. an administrator adds, revises, relabels, retires, and restores a metric; versions keep the old meaning", async () => {
  await as(db, "admin", async (q) => {
    const id = (await addMetric(q)).rows[0].id;
    assert.equal((await q("select current_version from metrics where id = $1", [id])).rows[0].current_version, 1);
    await q(
      `insert into metric_versions (metric_id, definition, unit, calculated, formula, period_type, effective_on, reason, created_by)
       values ($1, 'A clearer definition.', 'count', false, null, 'calendar_year', '2027-01-01', 'Clarified with Dillon', $2)`,
      [id, PERSON.admin],
    );
    const versions = (await q("select version, definition from metric_versions where metric_id = $1 order by version", [id])).rows;
    assert.deepEqual(versions.map((v) => v.version), [1, 2]);
    assert.equal(versions[0].definition, "A sample definition.");
    assert.equal((await q("select current_version from metrics where id = $1", [id])).rows[0].current_version, 2);

    const relabel = await q("update metrics set name = 'Sample metric renamed', source = 'Another source' where id = $1", [id]);
    assert.equal(relabel.affectedRows, 1);
    assert.equal((await q("select current_version from metrics where id = $1", [id])).rows[0].current_version, 2);
    await q("update metrics set retired_at = now() where id = $1", [id]);
    await q("update metrics set retired_at = null where id = $1", [id]);

    // Versions are never changed or deleted; metrics are never deleted.
    await refused(q("update metric_versions set definition = 'Changed' where metric_id = $1", [id]), /permission denied/, "edit version");
    await refused(q("delete from metric_versions where metric_id = $1", [id]), /permission denied/, "delete version");
    await refused(q("delete from metrics where id = $1", [id]), /permission denied/, "delete metric");
  });
});

// 5 -------------------------------------------------------------------------
test("5. only administrators change the catalog; everyone signed in reads it; signed-out visitors see nothing", async () => {
  await db.exec("begin");
  try {
    const any = (await db.query("select id from metrics limit 1")).rows[0].id;
    for (const who of ["wjsLeader", "wjsContributor", "staff", "board", "wjytLeader"]) {
      assert.equal((await runAs(db, who, "select count(*)::int n from metrics")).rows[0].n, 59, `${who} reads metrics`);
      assert.ok((await runAs(db, who, "select count(*)::int n from metric_versions")).rows[0].n >= 36, `${who} reads versions`);
      await refused(addMetric((sql, p) => runAs(db, who, sql, p), { name: `X ${who}` }), /row-level security/, `${who} add`);
      const upd = await runAs(db, who, "update metrics set name = name || '!' where id = $1", [any]);
      assert.equal(upd.affectedRows, 0, `${who} relabel`);
      await refused(
        runAs(
          db,
          who,
          `insert into metric_versions (metric_id, definition, unit, calculated, period_type, effective_on, reason, created_by)
           values ($1, 'X', 'count', false, 'any', '2027-01-01', 'X', $2)`,
          [any, PERSON[who]],
        ),
        /row-level security/,
        `${who} revise`,
      );
    }
    await refused(runAs(db, "anon", "select * from metrics"), /permission denied/, "anon metrics");
    await refused(runAs(db, "anon", "select * from metric_versions"), /permission denied/, "anon versions");
  } finally {
    await db.exec("rollback");
  }
});

// 6 -------------------------------------------------------------------------
test("6. the database refuses empty, duplicate, unlisted, formula-less, and reason-less entries", async () => {
  await as(db, "admin", async (q) => {
    await refused(addMetric(q, { name: "  " }), /metrics_name_check/, "empty name");
    await refused(addMetric(q, { name: "New one", definition: " " }), /metric_versions_definition_check/, "empty definition");
    await refused(addMetric(q, { name: "attendance per event" }), /^23505/, "duplicate name, any case");
    await refused(addMetric(q, { name: "New two", unit: "euros" }), /metric_versions_unit_check/, "unit");
    await refused(addMetric(q, { name: "New three", area: "weather" }), /metrics_area_check/, "area");
    await refused(addMetric(q, { name: "New four", calculated: true, formula: "" }), /metric_versions_formula/, "no formula");
    const id = (await addMetric(q, { name: "New five" })).rows[0].id;
    await refused(
      q(
        `insert into metric_versions (metric_id, definition, unit, calculated, period_type, effective_on, created_by)
         values ($1, 'Changed', 'count', false, 'any', '2027-01-01', $2)`,
        [id, PERSON.admin],
      ),
      /reason_required/,
      "no reason",
    );
    await refused(
      q(
        `insert into metric_versions (metric_id, definition, unit, calculated, period_type, reason, created_by)
         values ($1, 'Changed', 'count', false, 'any', 'Why', $2)`,
        [id, PERSON.admin],
      ),
      /effective_required/,
      "no effective date",
    );
  });
});

// 8 -------------------------------------------------------------------------
test("8. every change is in the history with who", async () => {
  await as(db, "admin", async (q) => {
    const id = (await addMetric(q, { name: "History sample" })).rows[0].id;
    await q("update metrics set status = 'open' where id = $1", [id]);
    const rows = (
      await q(
        `select table_name, action, actor_person_id from audit_events
         where (table_name = 'metrics' and record_id = $1) or (table_name = 'metric_versions' and after ->> 'metric_id' = $1)
         order by id`,
        [id],
      )
    ).rows;
    assert.deepEqual(
      rows.map((r) => `${r.table_name}:${r.action}`),
      ["metrics:insert", "metric_versions:insert", "metrics:update", "metrics:update"],
    );
    assert.ok(rows.every((r) => r.actor_person_id === PERSON.admin));
  });
});
