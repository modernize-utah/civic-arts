// Task 6: sample contact import (docs/tasks/task-6-criteria.md, criteria 1 to 11).
import { test, before } from "node:test";
import assert from "node:assert/strict";
import { createDb, as, ORG, PERSON } from "./harness.mjs";

let db;
before(async () => {
  db = await createDb();
});

const HASH = (c) => c.repeat(64).slice(0, 64);
const refused = (e) => e.code === "42501" || /row-level security|not_allowed|permission denied/.test(e.message);

// Rows as the app sends them; row_number counts the heading row as row 1.
const rows = (...list) => JSON.stringify(list.map((r, i) => ({ row_number: i + 2, ...r })));

const preview = async (q, org, hash, list, name = "contacts.csv") =>
  (await q("select public.preview_contact_import($1, $2, $3, $4::jsonb) r", [org, name, hash, list])).rows[0].r;
const commit = async (q, id) => (await q("select public.commit_contact_import($1) r", [id])).rows[0].r;
const results = async (sys, id) =>
  (await sys("select row_number, status, field, message from import_rows where batch_id = $1 order by row_number", [id])).rows;

const good = rows(
  { name: "Sample Usher One", email: "usher.one@example.com", city_of_residence: "West Jordan", category: "volunteer" },
  { name: "Sample Usher Two", email: "Usher.Two@Example.com ", phone: "555-0100" },
);

test("1. only administrators can preview, commit, cancel, or see attempts", async () => {
  for (const who of ["wjsLeader", "wjytLeader", "wjsContributor", "staff", "board", "former"]) {
    await as(db, who, async (q, sys) => {
      await assert.rejects(preview(q, ORG.WJS, HASH("1"), good), refused, `${who} previewed`);
      const bid = (
        await sys(
          "insert into import_batches (organization_id, file_name, file_hash, created_by) values ($1, 'x.csv', $2, $3) returning id",
          [ORG.WJS, HASH("2"), PERSON.admin],
        )
      ).rows[0].id;
      await assert.rejects(commit(q, bid), refused, `${who} committed`);
      await assert.rejects(q("select public.cancel_contact_import($1)", [bid]), refused, `${who} cancelled`);
      assert.equal((await q("select * from import_batches")).rows.length, 0, `${who} sees attempts`);
      assert.equal((await q("select * from import_rows")).rows.length, 0, `${who} sees rows`);
    });
  }
});

test("1. the contacts.import key is gone, so no role can be given import rights", async () => {
  const { rows: r } = await db.query("select count(*)::int n from permissions where key = 'contacts.import'");
  assert.equal(r[0].n, 0);
});

test("1. contacts stay within the reader's organization, including the list with sources", async () => {
  await as(db, "admin", async (q) => {
    const p = await preview(q, ORG.WJYT, HASH("3"), rows({ name: "Sample WJYT Usher", email: "wjyt.usher@example.com" }));
    await commit(q, p.batch_id);
  });
  for (const [who, own] of [
    ["wjsContributor", ORG.WJS],
    ["wjsLeader", ORG.WJS],
    ["wjytLeader", ORG.WJYT],
  ]) {
    await as(db, who, async (q) => {
      const orgs = (await q("select distinct organization_id from public.list_contacts()")).rows.map((r) => r.organization_id);
      assert.deepEqual(orgs, [own]);
      const other = own === ORG.WJS ? ORG.WJYT : ORG.WJS;
      assert.equal((await q("select * from public.list_contacts($1)", [other])).rows.length, 0);
    });
  }
  await as(db, "board", async (q) => {
    assert.equal((await q("select * from public.list_contacts()")).rows.length, 0);
  });
});

test("2. the same file cannot be imported twice, whatever its name, and the refusal names the earlier import", async () => {
  await as(db, "admin", async (q) => {
    const first = await preview(q, ORG.WJS, HASH("4"), good, "first.csv");
    assert.equal(first.result, "previewed");
    await commit(q, first.batch_id);
    const again = await preview(q, ORG.WJS, HASH("4"), good, "renamed copy.csv");
    assert.equal(again.result, "duplicate");
    assert.equal(again.earlier_by, "Sample Admin");
    assert.ok(again.earlier_at);
    // A direct insert is refused too.
    await assert.rejects(
      q("insert into import_batches (organization_id, file_name, file_hash, created_by) values ($1, 'x.csv', $2, $3)", [
        ORG.WJS,
        HASH("4"),
        PERSON.admin,
      ]),
      (e) => e.code === "23505",
    );
    // The same file can go to another organization.
    assert.equal((await preview(q, ORG.WJYT, HASH("4"), good)).result, "previewed");
  });
});

test("2. decision 7: the same file while its preview is unfinished reopens it; a cancelled one can be retried", async () => {
  await as(db, "admin", async (q) => {
    const first = await preview(q, ORG.WJS, HASH("5"), good);
    const again = await preview(q, ORG.WJS, HASH("5"), good);
    assert.deepEqual(again, { result: "reopened", batch_id: first.batch_id });
    await q("select public.cancel_contact_import($1)", [first.batch_id]);
    await assert.rejects(commit(q, first.batch_id), /not_previewed/);
    await assert.rejects(q("select public.cancel_contact_import($1)", [first.batch_id]), /not_previewed/);
    const retry = await preview(q, ORG.WJS, HASH("5"), good);
    assert.equal(retry.result, "previewed");
    assert.notEqual(retry.batch_id, first.batch_id);
  });
});

test("3. preview saves no contacts; commit saves the ready rows and records who and when", async () => {
  await as(db, "admin", async (q, sys) => {
    const before = (await sys("select count(*)::int n from contacts")).rows[0].n;
    const p = await preview(q, ORG.WJS, HASH("6"), good);
    assert.equal((await sys("select count(*)::int n from contacts")).rows[0].n, before);
    assert.deepEqual(await commit(q, p.batch_id), { result: "committed", added: 2, skipped: 0 });
    const saved = (
      await sys("select name, email, phone, source_import_id, created_by, is_sample from contacts where source_import_id = $1 order by name", [
        p.batch_id,
      ])
    ).rows;
    assert.deepEqual(
      saved.map((c) => [c.name, c.email, c.phone, c.created_by, c.is_sample]),
      [
        ["Sample Usher One", "usher.one@example.com", null, PERSON.admin, true],
        ["Sample Usher Two", "usher.two@example.com", "555-0100", PERSON.admin, true],
      ],
    );
    const b = (await sys("select status, added_count, skipped_count, finished_by, finished_at from import_batches where id = $1", [p.batch_id]))
      .rows[0];
    assert.equal(b.status, "committed");
    assert.equal(b.finished_by, PERSON.admin);
    assert.ok(b.finished_at);
    // Committing twice does nothing more.
    await assert.rejects(commit(q, p.batch_id), /not_previewed/);
  });
});

test("3. if the save fails partway, nothing from the file is kept and the attempt shows as failed", async () => {
  await as(db, "admin", async (q, sys) => {
    const p = await preview(
      q,
      ORG.WJS,
      HASH("7"),
      rows({ name: "Sample Fine Row", email: "fine@example.com" }, { name: "Sample Breaks Here", email: "breaks@example.com" }),
    );
    // Make the second row fail when it is saved.
    await sys("alter table contacts add constraint test_break check (name <> 'Sample Breaks Here')");
    const r = await commit(q, p.batch_id);
    assert.equal(r.result, "failed");
    assert.match(r.reason, /test_break/);
    assert.equal((await sys("select count(*)::int n from contacts where source_import_id = $1", [p.batch_id])).rows[0].n, 0);
    const b = (await sys("select status, error_summary from import_batches where id = $1", [p.batch_id])).rows[0];
    assert.equal(b.status, "failed");
    assert.match(b.error_summary, /test_break/);
    // A failed attempt can be retried with the same file.
    await sys("alter table contacts drop constraint test_break");
    assert.equal((await preview(q, ORG.WJS, HASH("7"), rows({ name: "Sample Fine Row" }))).result, "previewed");
  });
});

test("4 and 5. row checks name the row and field, and problem rows are kept with their reason, never saved", async () => {
  await as(db, "admin", async (q, sys) => {
    const p = await preview(
      q,
      ORG.WJS,
      HASH("8"),
      rows(
        { name: "Sample Good", email: "good@example.com" }, // row 2
        { name: "  ", email: "noname@example.com" }, // row 3
        { name: "Sample Bad Email", email: "not-an-email" }, // row 4
        { name: "Sample Repeat", email: "GOOD@example.com" }, // row 5
        { name: "Sample Existing", email: "venue@example.com" }, // row 6, already a WJS contact (seed)
        { name: "Sample No Email" }, // row 7
        { name: "x".repeat(201) }, // row 8
      ),
    );
    assert.deepEqual(await results(sys, p.batch_id), [
      { row_number: 2, status: "ok", field: null, message: null },
      { row_number: 3, status: "error", field: "name", message: "Name is missing." },
      { row_number: 4, status: "error", field: "email", message: "Email does not look like an email address." },
      { row_number: 5, status: "error", field: "email", message: "Email repeats row 2." },
      { row_number: 6, status: "skipped", field: "email", message: "Already a contact in this organization. Not changed." },
      { row_number: 7, status: "ok", field: null, message: null },
      { row_number: 8, status: "error", field: "name", message: "A value is longer than 200 characters." },
    ]);
    const venueBefore = (await sys("select name from contacts where email = 'venue@example.com'")).rows[0].name;
    assert.deepEqual(await commit(q, p.batch_id), { result: "committed", added: 2, skipped: 5 });
    assert.deepEqual(
      (await results(sys, p.batch_id)).map((r) => r.status),
      ["added", "error", "error", "error", "skipped", "added", "error"],
    );
    assert.equal((await sys("select name from contacts where email = 'venue@example.com'")).rows[0].name, venueBefore);
  });
});

test("4. a contact added between preview and commit is skipped, not duplicated", async () => {
  await as(db, "admin", async (q, sys) => {
    const p = await preview(q, ORG.WJS, HASH("9"), rows({ name: "Sample Late", email: "late@example.com" }));
    await sys("insert into contacts (organization_id, name, email) values ($1, 'Sample Late Elsewhere', 'late@example.com')", [ORG.WJS]);
    assert.deepEqual(await commit(q, p.batch_id), { result: "committed", added: 0, skipped: 1 });
    assert.equal((await sys("select count(*)::int n from contacts where email = 'late@example.com'")).rows[0].n, 1);
    assert.match((await results(sys, p.batch_id))[0].message, /added after the preview/);
  });
});

test("7. rows can hold only the five allowed fields; anything else is refused", async () => {
  await as(db, "admin", async (q, sys) => {
    await assert.rejects(preview(q, ORG.WJS, HASH("a1"), rows({ name: "Sample", birth_date: "2015-01-01" })), /invalid_rows/);
    await assert.rejects(
      sys("insert into import_rows (batch_id, row_number, status, data) values ('00000000-0000-4000-8400-000000000001', 99, 'ok', $1)", [
        JSON.stringify({ name: "Sample", grade: "4" }),
      ]),
      (e) => e.code === "23514",
    );
  });
});

test("8. previews, commits, cancels, and contacts all write the history with who did it", async () => {
  await as(db, "admin", async (q, sys) => {
    const p = await preview(q, ORG.WJS, HASH("b1"), rows({ name: "Sample Historied", email: "hist@example.com" }));
    await commit(q, p.batch_id);
    const c = await preview(q, ORG.WJS, HASH("b2"), rows({ name: "Sample Cancelled" }));
    await q("select public.cancel_contact_import($1)", [c.batch_id]);
    const audit = (
      await sys(
        "select table_name, action, count(*)::int n from audit_events where actor_person_id = $1 and (record_id in ($2, $3) or table_name in ('contacts', 'import_rows')) group by 1, 2 order by 1, 2",
        [PERSON.admin, p.batch_id, c.batch_id],
      )
    ).rows;
    assert.deepEqual(audit, [
      { table_name: "contacts", action: "insert", n: 1 },
      { table_name: "import_batches", action: "insert", n: 2 },
      { table_name: "import_batches", action: "update", n: 2 },
      { table_name: "import_rows", action: "insert", n: 2 },
      { table_name: "import_rows", action: "update", n: 1 },
    ]);
  });
});

test("10. empty files, over 2,000 rows, and inactive or unknown organizations are refused", async () => {
  await as(db, "admin", async (q) => {
    await assert.rejects(preview(q, ORG.WJS, HASH("c1"), "[]"), /empty_file/);
    const many = rows(...Array.from({ length: 2001 }, (_, i) => ({ name: `Sample ${i}` })));
    await assert.rejects(preview(q, ORG.WJS, HASH("c2"), many), /too_many_rows/);
    await assert.rejects(preview(q, "00000000-0000-4000-8000-000000000099", HASH("c3"), good), /invalid_org/);
  });
});

test("one contact per email in an organization, enforced by the database", async () => {
  await as(db, "admin", async (q) => {
    await assert.rejects(
      q("insert into contacts (organization_id, name, email, created_by) values ($1, 'Sample Copy', 'venue@example.com', $2)", [
        ORG.WJS,
        PERSON.admin,
      ]),
      (e) => e.code === "23505",
    );
  });
});
