// Dates follow Utah time (America/Denver), not the database clock (UTC). Migration 20261104000007.
import { test, before } from "node:test";
import assert from "node:assert/strict";
import { createDb, as, ORG, PERSON } from "./harness.mjs";

let db;
before(async () => {
  db = await createDb();
});

const CONTRIBUTOR = "00000000-0000-4000-8100-000000000004";

const localDate = async (ts) =>
  (await db.query("select app.local_date($1::timestamptz)::text d", [ts])).rows[0].d;

test("the Utah date changes at local midnight, not at UTC midnight", async () => {
  // 5:30 PM and 11:59 PM on Nov 4 in Utah (winter, UTC-7) are still Nov 4.
  assert.equal(await localDate("2026-11-05T00:30:00Z"), "2026-11-04");
  assert.equal(await localDate("2026-11-05T06:59:00Z"), "2026-11-04");
  assert.equal(await localDate("2026-11-05T07:00:00Z"), "2026-11-05");
  // Summer (daylight time, UTC-6): 11:30 PM on Jul 4 in Utah is still Jul 4.
  assert.equal(await localDate("2026-07-05T05:30:00Z"), "2026-07-04");
  assert.equal(await localDate("2026-07-05T06:00:00Z"), "2026-07-05");
});

test("today() is the Utah date right now", async () => {
  const { rows } = await db.query(
    "select app.today() = (now() at time zone 'America/Denver')::date ok, app.today() = app.local_date(now()) same",
  );
  assert.equal(rows[0].ok, true);
  assert.equal(rows[0].same, true);
});

test("a blank start date means today in Utah (register, bulk assign, add membership)", async () => {
  await as(db, "admin", async (q, sys) => {
    const today = (await sys("select app.today()::text d")).rows[0].d;
    const start = async (pid) =>
      (await sys("select starts_on::text d from memberships where person_id = $1 order by created_at desc limit 1", [pid])).rows[0].d;

    const id = (
      await q("select public.register_person('Dated Sample', 'dated.sample@example.com', null, false, $1, $2, null, true) id", [
        ORG.WJS,
        CONTRIBUTOR,
      ])
    ).rows[0].id;
    assert.equal(await start(id), today, "register");

    await q("select public.bulk_assign($1, $2, $3, null)", [[PERSON.board], ORG.WJS, CONTRIBUTOR]);
    assert.equal(await start(PERSON.board), today, "bulk assign");

    await q("insert into memberships (person_id, organization_id, role_id) values ($1, $2, $3)", [PERSON.staff, ORG.WJYT, CONTRIBUTOR]);
    assert.equal(await start(PERSON.staff), today, "add membership");
  });
});

test("a membership ending today in Utah still works until the end of the day", async () => {
  await as(db, "admin", async (q, sys) => {
    const m = (await sys("select id from memberships where person_id = $1", [PERSON.wjsContributor])).rows[0].id;
    await q("update memberships set ends_on = app.today() where id = $1", [m]);
    const status = async () =>
      (await q("select memberships from people_overview where id = $1", [PERSON.wjsContributor])).rows[0].memberships.find(
        (x) => x.membership_id === m,
      ).status;
    assert.equal(await status(), "active");
    await q("update memberships set ends_on = app.today() - 1 where id = $1", [m]);
    assert.equal(await status(), "ended");
  });
});

test("no database rule still uses the UTC date", async () => {
  const funcs = await db.query(`
    select n.nspname || '.' || p.proname f from pg_proc p join pg_namespace n on n.oid = p.pronamespace
    where n.nspname in ('app', 'public') and p.prosrc ~* 'current_date'`);
  assert.deepEqual(funcs.rows, [], "functions");
  const policies = await db.query(`
    select tablename || '.' || policyname p from pg_policies
    where schemaname = 'public' and (coalesce(qual, '') ~* 'current_date' or coalesce(with_check, '') ~* 'current_date')`);
  assert.deepEqual(policies.rows, [], "policies");
  const views = await db.query(`select viewname v from pg_views where schemaname = 'public' and definition ~* 'CURRENT_DATE'`);
  assert.deepEqual(views.rows, [], "views");
  const defaults = await db.query(`
    select table_name || '.' || column_name c from information_schema.columns
    where table_schema = 'public' and column_default ~* 'current_date'`);
  assert.deepEqual(defaults.rows, [], "column defaults");
});
