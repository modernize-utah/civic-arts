// Style batch 5, Part C (docs/tasks/task-style-batch-5-criteria.md): each person's saved theme.
import { test, before } from "node:test";
import assert from "node:assert/strict";
import { createDb, as, runAs, PERSON } from "./harness.mjs";

let db;
before(async () => {
  db = await createDb();
});

const mine = async (who) => (await runAs(db, who, "select person_id, theme from public.person_preferences")).rows;
const setTheme = (who, t) => runAs(db, who, "select public.set_my_theme($1) t", [t]);

test("no row reads as Match my device; a person saves their own theme", async () => {
  await as(db, "wjsContributor", async () => {
    assert.deepEqual(await mine("wjsContributor"), [], "no row yet: the page treats it as Match my device");
    for (const t of ["dark", "light", "device"]) {
      assert.equal((await setTheme("wjsContributor", t)).rows[0].t, t);
      assert.deepEqual(await mine("wjsContributor"), [{ person_id: PERSON.wjsContributor, theme: t }]);
    }
  });
});

test("only the three values are accepted", async () => {
  await as(db, "wjsContributor", async () => {
    for (const bad of ["Dark", "auto", "", null, "dark; drop table people"]) {
      await assert.rejects(setTheme("wjsContributor", bad), /bad_theme/, String(bad));
    }
    await assert.rejects(
      runAs(db, "wjsContributor", "insert into public.person_preferences (person_id, theme) values ($1, 'dark')", [PERSON.wjsContributor]),
      /permission denied/, "no direct writes");
  });
});

test("each person reads and changes only their own row; administrators too", async () => {
  await as(db, "admin", async (q, sys) => {
    await setTheme("wjsContributor", "dark");
    await setTheme("admin", "light");
    assert.deepEqual((await mine("admin")).map((r) => r.person_id), [PERSON.admin], "admin sees only their own");
    assert.deepEqual((await mine("wjsLeader")).length, 0, "a leader sees nobody else's");
    await assert.rejects(
      q("update public.person_preferences set theme = 'light' where person_id = $1", [PERSON.wjsContributor]),
      /permission denied/, "admin cannot change another's");
    assert.equal((await sys("select theme from public.person_preferences where person_id = $1", [PERSON.wjsContributor])).rows[0].theme, "dark");
    await assert.rejects(runAs(db, "anon", "select public.set_my_theme('dark')"), /permission denied|not_allowed/, "signed out");
    await assert.rejects(runAs(db, "anon", "select * from public.person_preferences"), /permission denied/, "signed out reads");
  });
});

test("refused during View as; the administrator's own row stays theirs", async () => {
  await as(db, "admin", async (q) => {
    await setTheme("admin", "dark");
    await q("select public.start_view_as_person($1)", [PERSON.wjsContributor]);
    await assert.rejects(setTheme("admin", "light"), /view_as_read_only/);
    assert.deepEqual((await mine("admin")).map((r) => r.theme), ["dark"], "still reads own theme while viewing");
  });
});

test("the change history records each change against the person", async () => {
  await as(db, "wjsLeader", async (q, sys) => {
    await setTheme("wjsLeader", "dark");
    await setTheme("wjsLeader", "dark"); // same value: no new history line
    await setTheme("wjsLeader", "light");
    const { rows } = await sys(
      "select action, actor_person_id, organization_id, after ->> 'theme' t from public.audit_events where table_name = 'person_preferences' and record_id = $1 order by id",
      [PERSON.wjsLeader]);
    assert.deepEqual(rows.map((r) => [r.action, r.t]), [["insert", "dark"], ["update", "light"]]);
    assert.ok(rows.every((r) => r.actor_person_id === PERSON.wjsLeader && r.organization_id === null));
  });
});

