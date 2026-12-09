// The one-time production start script (sql/production/start.sql) on an empty database:
// every migration, no seed, then the script. Checks what it creates and that it refuses a second run.
import { test } from "node:test";
import assert from "node:assert/strict";
import { PGlite } from "@electric-sql/pglite";
import { readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

const root = fileURLToPath(new URL("../../", import.meta.url));
const read = (p) => readFileSync(join(root, p), "utf8");

async function productionDb() {
  throw new Error("Portal SQL migrations were removed. The shared schema lives in packages/db.");
  const db = new PGlite();
  await db.exec(read("tests/db/database-stub.sql"));
  const dir = join(root, "sql/migrations");
  for (const f of readdirSync(dir).filter((f) => f.endsWith(".sql")).sort()) {
    await db.exec(read(`sql/migrations/${f}`));
  }
  await db.exec(read("sql/production/start.sql"));
  return db;
}

const rows = async (db, sql) => (await db.query(sql)).rows;

test("production start creates only the approved records", async () => {
  const db = await productionDb();

  const orgs = await rows(db, "select short_name, kind from public.organizations order by short_name");
  assert.equal(orgs.length, 10);
  assert.equal(orgs.filter((o) => o.kind === "society").length, 1);
  assert.equal(orgs.filter((o) => o.kind === "ao").length, 9);

  const people = await rows(db, "select email, is_sample from public.people");
  assert.deepEqual(people, [{ email: "executivedirector@wjarts.org", is_sample: false }]);

  const mem = await rows(db, `select o.short_name, r.name from public.memberships m
    join public.organizations o on o.id = m.organization_id join public.roles r on r.id = m.role_id`);
  assert.deepEqual(mem, [{ short_name: "CASWJ", name: "System administrator" }]);

  const allowed = await rows(db, "select email from public.allowed_emails");
  assert.deepEqual(allowed.map((a) => a.email), ["executivedirector@wjarts.org"]);

  const keys = await rows(db, `select r.name, string_agg(p.permission_key, ',' order by p.permission_key) k
    from public.roles r join public.role_permissions p on p.role_id = r.id group by r.name order by r.name`);
  assert.deepEqual(Object.fromEntries(keys.map((r) => [r.name, r.k])), {
    "AO leader": "audit.read,contacts.read,finance.read,people.read,reports.enter,reports.submit,volunteers.names",
    "Board reviewer": "reports.board_read,summary.combined",
    "CASWJ staff": "finance.read,orgs.read_all,reports.enter,volunteers.names",
    Contributor: "contacts.read,people.read,reports.enter",
    "System administrator": "system.admin",
  });
  const proposed = await rows(db, "select name from public.roles where description ilike '%proposed%'");
  assert.equal(proposed.length, 0);

  const periods = await rows(db, "select name from public.reporting_periods order by kind, starts_on");
  assert.deepEqual(periods.map((p) => p.name), ["2025", "2026", "FY 2024-2025", "FY 2025-2026", "FY 2026-2027"]);

  const [year] = await rows(db, `select (opens_at at time zone 'America/Denver')::text opens,
    (deadline_at at time zone 'America/Denver')::text deadline, board_review_starts_on::text brs,
    board_review_ends_on::text bre, board_meeting_on::text meet, finalized_on::text fin
    from public.report_years where year = 2026`);
  assert.deepEqual(year, {
    opens: "2026-11-16 00:00:00", deadline: "2027-01-31 23:59:00",
    brs: "2027-02-06", bre: "2027-02-27", meet: "2027-02-13", fin: "2027-02-28",
  });

  const [q] = await rows(db, "select count(*)::int n from public.report_questions where year = 2026");
  assert.ok(q.n > 0, "2026 questions come from the migrations");
  const [rc] = await rows(db, "select count(*)::int n from public.rubric_criteria where year = 2026");
  assert.equal(rc.n, 18, "9 Wellness and 9 Impact criteria");

  const sample = await rows(db, `select (select count(*) from public.contacts)::int c,
    (select count(*) from public.import_batches)::int i, (select count(*) from public.annual_reports)::int a`);
  assert.deepEqual(sample, [{ c: 0, i: 0, a: 0 }]);

  await assert.rejects(db.exec(read("sql/production/start.sql")), /production_start_already_ran/);
});

// Production is the former CASWJ Web Software Tools database (Dillon 2026-11-10): its two clashing
// tables move to "legacy", the portal goes in, and the agenda tables keep their public-key access.
test("production sequence on the tools database keeps the agenda builder's access", async () => {
  throw new Error("Portal SQL migrations were removed. The shared schema lives in packages/db.");
  const db = new PGlite();
  await db.exec(read("tests/db/database-stub.sql"));
  const tools = ["agenda_items", "agenda_sections", "agendas", "event_tasks", "events", "goals", "performances",
    "settings", "template_items", "template_sections", "template_tasks", "templates", "organizations", "people"];
  for (const t of tools) {
    await db.exec(`create table public.${t} (id uuid primary key default gen_random_uuid(), name text);
      grant all on public.${t} to anon, authenticated;`);
  }
  await db.exec("insert into public.agendas (name) values ('Board meeting')");
  await db.exec(read("sql/production/legacy-move.sql"));
  const dir = join(root, "sql/migrations");
  for (const f of readdirSync(dir).filter((f) => f.endsWith(".sql")).sort()) {
    await db.exec(read(`sql/migrations/${f}`));
  }
  await db.exec(read("sql/production/tools-access.sql"));
  await db.exec(read("sql/production/start.sql"));

  const [a] = await rows(db, `select has_table_privilege('anon', 'public.agendas', 'select,insert,update,delete') ok,
    has_table_privilege('anon', 'public.organizations', 'select') org_read,
    has_table_privilege('anon', 'legacy.people', 'select') legacy_read,
    (select count(*)::int from public.agendas) agendas,
    (select count(*)::int from public.organizations) orgs`);
  assert.deepEqual(a, { ok: true, org_read: false, legacy_read: false, agendas: 1, orgs: 10 });
});
