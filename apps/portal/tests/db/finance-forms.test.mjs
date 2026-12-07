// Step 15 acceptance tests (docs/tasks/task-15-finance-sidebar-criteria.md, Part B): the icon on each finance
// form, who sees the Finance forms page, and saving. Made-up samples only.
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
const asWho = (who) => (sql, p) => runAs(db, who, sql, p);
const URL_A = "https://docs.google.com/forms/d/e/sample-a/viewform";
const URL_B = "https://docs.google.com/forms/d/e/sample-b/viewform";

test("B.1, B.3: administrators keep the forms and pick icons; unknown icons and other people are refused", async () => {
  await as(db, "admin", async (q) => {
    const add = (name, url, pos, icon, who = q) =>
      who("select public.save_finance_form(null, $1, $2, $3, true, 0, $4) as id", [name, url, pos, icon]).then((r) => r.rows[0].id);
    await refused(add("Sample", "https://example.com/forms/abc", 1, null), /bad_form/, "not Google Forms");
    await refused(add("Sample", URL_A, 1, "rocket"), /bad_icon/, "icon not on the list");
    for (const who of ["staff", "wjsLeader", "wjsContributor", "board"]) {
      await refused(add("Sample", URL_A, 1, "receipt", asWho(who)), /42501/, `${who} adds`);
    }
    const a = await add("Sample check request", URL_A, 2, null);
    const b = await add("Sample income form", URL_B, 1, "trending-up");
    const icon = async (id) => (await q("select icon from finance_form_links where id = $1", [id])).rows[0].icon;
    assert.equal(await icon(a), "receipt", "default icon");
    assert.equal(await icon(b), "trending-up");
    await q("select public.save_finance_form($1, 'Sample check request', $2, 2, true, 1, 'file-check')", [a, URL_A]);
    assert.equal(await icon(a), "file-check", "icon changed");
    await q("select public.save_finance_form($1, 'Sample check request', $2, 3, true, 2, null)", [a, URL_A]);
    assert.equal(await icon(a), "file-check", "null keeps the icon");
    await refused(q("select public.save_finance_form($1, 'Stale', $2, 1, true, 1, 'receipt')", [a, URL_A]), /form_conflict/, "stale");
    await refused(q("select public.save_finance_form($1, 'Sample', $2, 1, true, 3, 'nope')", [a, URL_A]), /bad_icon/, "bad icon on change");
    // The database itself refuses a key that is not on the list.
    await db.exec("savepoint raw");
    await refused(db.query("update finance_form_links set icon = 'rocket' where id = $1", [a]), /finance_form_links_icon_check/, "column check");
    await db.exec("rollback to savepoint raw");
    const hist = await q(`select count(*)::int n from audit_events
      where table_name = 'finance_form_links' and after ->> 'icon' = 'file-check'`);
    assert.ok(hist.rows[0].n >= 2, "icon changes are in history");
  });
});

test("B.2, C.1: AO members, CASWJ staff, finance positions and administrators see the active forms; nobody else", async () => {
  await as(db, "admin", async (q) => {
    await q("select public.save_finance_form(null, 'Sample income', $1, 1, true, 0, 'trending-up')", [URL_B]);
    await q("select public.save_finance_form(null, 'Sample off', $1, 2, false, 0, 'receipt')", [URL_A]);
    const shown = async (who) => (await asWho(who)("select name, icon from public.my_finance_forms()")).rows;
    const sees = async (who) => (await asWho(who)("select public.sees_finance_forms() as ok")).rows[0].ok;
    for (const who of ["admin", "staff", "wjsLeader", "wjsContributor", "wjytLeader"]) {
      assert.deepEqual(await shown(who), [{ name: "Sample income", icon: "trending-up" }], `${who} sees the active form`);
      assert.equal(await sees(who), true, `${who} sees the page`);
    }
    // Board reviewer with no AO role and not CASWJ staff (Dillon, 2026-11-18), and a person whose membership ended.
    for (const who of ["board", "former"]) {
      assert.equal(await sees(who), false, `${who} has no page`);
      assert.deepEqual(await shown(who), [], `${who} sees none`);
    }
    await refused(asWho("anon")("select * from public.my_finance_forms()"), /42501|permission denied/, "signed out");
    // A Treasurer in CASWJ (a finance position) sees them without any AO role.
    await db.query(`insert into person_positions (person_id, organization_id, position_id, starts_on)
      values ($1, $2, '00000000-0000-4000-8500-000000000004', '2026-01-01')`, [PERSON.board, ORG.CASWJ]);
    assert.equal(await sees("board"), true, "CASWJ Treasurer");
    // The table stays administrators only.
    for (const who of ["staff", "wjsLeader", "wjsContributor", "board"]) {
      assert.equal((await asWho(who)("select count(*)::int n from finance_form_links")).rows[0].n, 0, `${who} reads the table`);
    }
  });
});

test("B.4: the report's forms function is gone", async () => {
  const r = await db.query("select count(*)::int n from pg_proc where proname = 'report_finance_forms'");
  assert.equal(r.rows[0].n, 0);
  const s = await db.query("select count(*)::int n from pg_proc where proname = 'save_finance_form'");
  assert.equal(s.rows[0].n, 1, "one save_finance_form, no old overload");
});
