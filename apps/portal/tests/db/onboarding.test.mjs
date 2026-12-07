// Task 5b database tests. Numbers match docs/tasks/task-5b-criteria.md (acceptance criteria).
import { test, before } from "node:test";
import assert from "node:assert/strict";
import { createDb, as, ORG, PERSON } from "./harness.mjs";

let db;
before(async () => {
  db = await createDb();
});

const ITEM = {
  voluntime: "00000000-0000-4000-8600-000000000001",
  email: "00000000-0000-4000-8600-000000000002",
  conduct: "00000000-0000-4000-8600-000000000007",
  conflict: "00000000-0000-4000-8600-000000000008",
  committeeForm: "00000000-0000-4000-8600-000000000011",
  portal: "00000000-0000-4000-8600-000000000012",
};
const GROUP = {
  admin: "00000000-0000-4000-8700-000000000001",
  board: "00000000-0000-4000-8700-000000000003",
  committee: "00000000-0000-4000-8700-000000000004",
  keyVolunteer: "00000000-0000-4000-8700-000000000005",
  volunteer: "00000000-0000-4000-8700-000000000006",
};
const POSITION = { chair: "00000000-0000-4000-8500-000000000001", treasurer: "00000000-0000-4000-8500-000000000004" };

const overview = async (q, person = null) => (await q("select * from onboarding_overview($1)", [person])).rows;
const item = (row, id) => row.items.find((i) => i.item_id === id);

// 1 ------------------------------------------------------------------------
test("1. only administrators can change checklists, items, groups, or positions", async () => {
  for (const who of ["wjsLeader", "wjsContributor", "staff", "board"]) {
    await as(db, who, async (q) => {
      const refused = (e) => e.code === "42501";
      await assert.rejects(q("select assign_onboarding_group($1, $2, $3)", [PERSON.board, GROUP.volunteer, ORG.WJS]), refused, who);
      await assert.rejects(q("select mark_onboarding_done($1, $2, null)", [PERSON.wjsContributor, ITEM.voluntime]), refused, who);
      await assert.rejects(
        q("select save_onboarding_group(null, 'X', false, true, '{}', null)"),
        refused,
        who,
      );
      await assert.rejects(
        q("insert into onboarding_completions (person_id, item_id, done_on, recorded_by) values ($1, $2, '2026-01-02', $3)", [
          PERSON.wjsContributor,
          ITEM.voluntime,
          PERSON[who],
        ]),
        refused,
        who,
      );
      await assert.rejects(
        q("insert into person_positions (person_id, organization_id, position_id) values ($1, $2, $3)", [PERSON[who], ORG.WJS, POSITION.chair]),
        refused,
        who,
      );
      await assert.rejects(q("insert into onboarding_items (name) values ('X')"), refused, who);
      // Blocked updates change nothing.
      const r = await q("update onboarding_completions set undone_at = now(), undone_by = $1", [PERSON[who]]);
      assert.equal(r.affectedRows ?? 0, 0, who);
    });
  }
});

test("1. signed-out visitors get nothing", async () => {
  await as(db, "anon", async (q) => {
    await assert.rejects(q("select * from onboarding_overview(null)"), (e) => e.code === "42501");
    await assert.rejects(q("select * from onboarding_items"), (e) => e.code === "42501");
    await assert.rejects(q("select * from positions"), (e) => e.code === "42501");
  });
});

test("1. administrators see every checklist", async () => {
  await as(db, "admin", async (q) => {
    const ids = (await overview(q)).map((r) => r.person_id).sort();
    assert.deepEqual(
      ids,
      [PERSON.admin, PERSON.staff, PERSON.wjsLeader, PERSON.wjsContributor, PERSON.wjytLeader, PERSON.board].sort(),
    );
  });
});

// 2 ------------------------------------------------------------------------
test("2. an AO Chair sees only their own AO's committee members and volunteers, read-only", async () => {
  await as(db, "wjsLeader", async (q) => {
    const ids = (await overview(q)).map((r) => r.person_id).sort();
    assert.deepEqual(ids, [PERSON.wjsLeader, PERSON.wjsContributor].sort());
    const rows = (await q("select person_id from person_onboarding_items")).rows;
    assert.ok(rows.every((r) => [PERSON.wjsLeader, PERSON.wjsContributor].includes(r.person_id)));
    const access = (await q("select my_access() a")).rows[0].a;
    assert.equal(access.sees_onboarding, true);
    await assert.rejects(q("select mark_onboarding_done($1, $2, null)", [PERSON.wjsContributor, ITEM.email]), (e) => e.code === "42501");
  });
  await as(db, "wjytLeader", async (q) => {
    const ids = (await overview(q)).map((r) => r.person_id);
    assert.deepEqual(ids, [PERSON.wjytLeader]);
    assert.equal((await overview(q, PERSON.wjsContributor)).length, 0);
  });
});

test("2. people who are not a Chair or Vice Chair see no checklists", async () => {
  for (const who of ["wjsContributor", "staff", "board"]) {
    await as(db, who, async (q) => {
      assert.equal((await overview(q)).length, 0, who);
      assert.equal((await q("select my_access() a")).rows[0].a.sees_onboarding, false, who);
    });
  }
});

test("2. admin, staff, and board checklists stay hidden from a Chair unless the person is in their AO", async () => {
  await as(db, "wjsLeader", async (q, sys) => {
    assert.equal((await overview(q, PERSON.board)).length, 0);
    // A board member who is also a WJS volunteer becomes visible to the WJS Chair.
    await sys("insert into person_onboarding_groups (person_id, group_id, organization_id) values ($1, $2, $3)", [
      PERSON.board,
      GROUP.volunteer,
      ORG.WJS,
    ]);
    assert.equal((await overview(q, PERSON.board)).length, 1);
  });
});

test("2. a Chair position in CASWJ (not an AO) does not show onboarding", async () => {
  await as(db, "board", async (q, sys) => {
    await sys("insert into person_positions (person_id, organization_id, position_id) values ($1, $2, $3)", [
      PERSON.board,
      ORG.CASWJ,
      POSITION.chair,
    ]);
    assert.equal((await overview(q)).length, 0);
  });
});

test("2. an ended Chair position loses the view on the next request", async () => {
  await as(db, "wjsLeader", async (q, sys) => {
    await sys("update person_positions set starts_on = '2025-01-01', ends_on = '2025-12-31' where person_id = $1", [PERSON.wjsLeader]);
    assert.equal((await overview(q)).length, 0);
    assert.equal((await q("select my_access() a")).rows[0].a.sees_onboarding, false);
  });
});

test("2. a revoked Chair sees nothing", async () => {
  await as(db, "wjsLeader", async (q, sys) => {
    await sys("update allowed_emails set revoked_at = now() where person_id = $1", [PERSON.wjsLeader]);
    assert.equal((await overview(q)).length, 0);
  });
});

// 3 ------------------------------------------------------------------------
test("3. giving a group copies its items; later group changes leave existing checklists alone", async () => {
  await as(db, "admin", async (q) => {
    await q("select assign_onboarding_group($1, $2, $3)", [PERSON.former, GROUP.volunteer, ORG.WJS]);
    let row = (await overview(q, PERSON.former))[0];
    assert.deepEqual(
      row.items.map((i) => i.name),
      ["VolunTime access", "Added to internal newsletter", "Participant enrollment form"],
    );
    const g = (await q("select updated_at from onboarding_groups where id = $1", [GROUP.volunteer])).rows[0];
    await q("select save_onboarding_group($1, 'Volunteer', true, true, $2, $3)", [GROUP.volunteer, [ITEM.email], g.updated_at]);
    row = (await overview(q, PERSON.former))[0];
    assert.equal(row.items.length, 3);
    assert.ok(!item(row, ITEM.email));
  });
});

test("3. a person in two groups gets every item once, in group order", async () => {
  await as(db, "admin", async (q) => {
    await q("select assign_onboarding_group($1, $2, $3)", [PERSON.wjsContributor, GROUP.committee, ORG.WJS]);
    const row = (await overview(q, PERSON.wjsContributor))[0];
    assert.equal(row.groups.length, 2);
    const ids = row.items.map((i) => i.item_id);
    assert.equal(new Set(ids).size, ids.length);
    assert.ok(item(row, ITEM.committeeForm));
    assert.equal(row.items[0].name, "VolunTime access");
  });
});

test("3. the same group twice for the same organization is refused", async () => {
  await as(db, "admin", async (q) => {
    await assert.rejects(
      q("select assign_onboarding_group($1, $2, $3)", [PERSON.wjsLeader, GROUP.committee, ORG.WJS]),
      (e) => e.code === "23505",
    );
  });
});

test("3. removing a group takes off only its items that were never done", async () => {
  await as(db, "admin", async (q, sys) => {
    const a = (await sys("select id from person_onboarding_groups where person_id = $1", [PERSON.wjsLeader])).rows[0].id;
    await q("select remove_onboarding_group($1)", [a]);
    const left = (await sys("select item_id from person_onboarding_items where person_id = $1", [PERSON.wjsLeader])).rows.map(
      (r) => r.item_id,
    );
    assert.deepEqual(left.sort(), [ITEM.voluntime, ITEM.conduct, ITEM.conflict].sort());
    const done = (await sys("select count(*)::int n from onboarding_completions where person_id = $1", [PERSON.wjsLeader])).rows[0].n;
    assert.equal(done, 3);
  });
});

// 4 ------------------------------------------------------------------------
test("4. marking done records today in Utah by default and who marked it", async () => {
  await as(db, "admin", async (q, sys) => {
    await q("select mark_onboarding_done($1, $2, null)", [PERSON.wjsContributor, "00000000-0000-4000-8600-000000000005"]);
    const c = (await sys("select done_on, recorded_by, app.today() today from onboarding_completions where person_id = $1 and item_id = $2", [
      PERSON.wjsContributor,
      "00000000-0000-4000-8600-000000000005",
    ])).rows[0];
    assert.equal(c.done_on.getTime(), c.today.getTime());
    assert.equal(c.recorded_by, PERSON.admin);
  });
});

test("4. an earlier date is allowed; a future date is refused", async () => {
  await as(db, "admin", async (q) => {
    await q("select mark_onboarding_done($1, $2, '2026-03-04')", [PERSON.wjsContributor, ITEM.conduct]);
    await assert.rejects(
      q("select mark_onboarding_done($1, $2, app.today() + 1)", [PERSON.wjsContributor, ITEM.conflict]),
      /future_date/,
    );
  });
});

test("4. items not on the person's checklist, and the automatic item, cannot be checked by hand", async () => {
  await as(db, "admin", async (q) => {
    await assert.rejects(q("select mark_onboarding_done($1, $2, null)", [PERSON.wjsContributor, ITEM.committeeForm]), /not_on_checklist/);
    await assert.rejects(q("select mark_onboarding_done($1, $2, null)", [PERSON.wjsContributor, ITEM.portal]), /automatic_item/);
  });
});

test("4. undo keeps the original in the record; completions cannot be deleted or rewritten", async () => {
  await as(db, "admin", async (q, sys) => {
    const cid = (await sys("select id from onboarding_completions where person_id = $1 and item_id = $2", [PERSON.wjsContributor, ITEM.voluntime]))
      .rows[0].id;
    await q("select undo_onboarding($1)", [cid]);
    const row = (await overview(q, PERSON.wjsContributor))[0];
    assert.equal(item(row, ITEM.voluntime).status, "not_done");
    const kept = (await sys("select undone_at, undone_by from onboarding_completions where id = $1", [cid])).rows[0];
    assert.ok(kept.undone_at);
    assert.equal(kept.undone_by, PERSON.admin);
    await assert.rejects(q("select undo_onboarding($1)", [cid]), /conflict/);
    await assert.rejects(q("delete from onboarding_completions where id = $1", [cid]), (e) => e.code === "42501");
    await assert.rejects(q("update onboarding_completions set done_on = '2026-01-01' where id = $1", [cid]), /completion_locked/);
  });
});

// 5 ------------------------------------------------------------------------
test("5. every-year items count for the calendar year they were signed in", async () => {
  await as(db, "admin", async (q) => {
    const state = async (every, last, today) =>
      (await q("select app.onboarding_state($1, $2::date, $3::date) s", [every, last, today])).rows[0].s;
    assert.equal(await state(true, null, "2026-11-05"), "not_done");
    assert.equal(await state(true, "2026-01-15", "2026-11-05"), "done");
    assert.equal(await state(true, "2026-12-20", "2027-01-01"), "due");
    assert.equal(await state(true, "2026-12-20", "2027-02-28"), "due");
    assert.equal(await state(true, "2026-12-20", "2027-03-01"), "late");
    assert.equal(await state(true, "2027-02-10", "2027-03-01"), "done");
    assert.equal(await state(false, "2020-05-05", "2027-03-01"), "done");
  });
});

test("5. a signing from a past year shows as due or late, never done", async () => {
  await as(db, "admin", async (q) => {
    const row = (await overview(q, PERSON.wjsLeader))[0];
    assert.ok(["due", "late"].includes(item(row, ITEM.conflict).status));
    assert.equal(item(row, ITEM.conduct).status, "done");
  });
});

// 6 ------------------------------------------------------------------------
test("6. portal access granted follows real portal access", async () => {
  await as(db, "admin", async (q, sys) => {
    let row = (await overview(q, PERSON.wjsLeader))[0];
    assert.equal(item(row, ITEM.portal).status, "done");
    assert.ok(item(row, ITEM.portal).done_on);
    await sys("update allowed_emails set revoked_at = now() where person_id = $1", [PERSON.wjsLeader]);
    row = (await overview(q, PERSON.wjsLeader))[0];
    assert.equal(item(row, ITEM.portal).status, "not_done");
  });
});

// 7 ------------------------------------------------------------------------
test("7. finishing every item grants nothing", async () => {
  await as(db, "admin", async (q, sys) => {
    await sys("delete from allowed_emails where person_id = $1", [PERSON.former]);
    await q("select assign_onboarding_group($1, $2, $3)", [PERSON.former, GROUP.volunteer, ORG.WJS]);
    for (const i of (await overview(q, PERSON.former))[0].items) await q("select mark_onboarding_done($1, $2, null)", [PERSON.former, i.item_id]);
    assert.ok((await overview(q, PERSON.former))[0].items.every((i) => i.status === "done"));
    assert.equal((await sys("select count(*)::int n from allowed_emails where person_id = $1", [PERSON.former])).rows[0].n, 0);
  });
});

// 8 ------------------------------------------------------------------------
test("8. every change writes the person's history with who did it", async () => {
  await as(db, "admin", async (q) => {
    await q("select assign_onboarding_group($1, $2, $3)", [PERSON.former, GROUP.volunteer, ORG.WJS]);
    await q("select mark_onboarding_done($1, $2, null)", [PERSON.former, ITEM.voluntime]);
    await q("insert into person_positions (person_id, organization_id, position_id, created_by) values ($1, $2, $3, $4)", [
      PERSON.former,
      ORG.CASWJ,
      POSITION.treasurer,
      PERSON.admin,
    ]);
    const tables = (await q("select table_name, actor_name from person_history($1)", [PERSON.former])).rows;
    for (const t of ["person_onboarding_groups", "person_onboarding_items", "onboarding_completions", "person_positions"]) {
      const e = tables.find((r) => r.table_name === t);
      assert.ok(e, t);
      assert.equal(e.actor_name, "Sample Admin");
    }
  });
});

// 9 and 10 -----------------------------------------------------------------
test("9. saving a group's order keeps exactly the list given, in order", async () => {
  await as(db, "admin", async (q) => {
    const g = (await q("select updated_at from onboarding_groups where id = $1", [GROUP.volunteer])).rows[0];
    const order = ["00000000-0000-4000-8600-000000000010", ITEM.voluntime, "00000000-0000-4000-8600-000000000005"];
    await q("select save_onboarding_group($1, 'Volunteer', true, true, $2, $3)", [GROUP.volunteer, order, g.updated_at]);
    const rows = (await q("select item_id from onboarding_group_items where group_id = $1 order by position", [GROUP.volunteer])).rows;
    assert.deepEqual(rows.map((r) => r.item_id), order);
    await assert.rejects(
      q("select save_onboarding_group($1, 'Volunteer', true, true, $2, $3)", [GROUP.volunteer, [ITEM.voluntime, ITEM.voluntime], g.updated_at]),
      /duplicate_item/,
    );
  });
});

test("10. a stale group save is refused as a conflict", async () => {
  await as(db, "admin", async (q) => {
    const g = (await q("select updated_at from onboarding_groups where id = $1", [GROUP.board])).rows[0];
    await q("select save_onboarding_group($1, 'Board member', false, true, $2, $3)", [GROUP.board, [ITEM.voluntime], g.updated_at]);
    await assert.rejects(
      q("select save_onboarding_group($1, 'Board member', false, true, $2, $3)", [GROUP.board, [ITEM.email], g.updated_at]),
      /conflict/,
    );
  });
});
