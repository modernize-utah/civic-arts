// Contact details (docs/tasks/task-leader-import-criteria.md, Part A): who sees and who changes a person's phone,
// mailing address, and other email. Enforced in the database.
import { test, before } from "node:test";
import assert from "node:assert/strict";
import { createDb, as, runAs, PERSON } from "./harness.mjs";

let db;
before(async () => {
  db = await createDb();
});

async function refused(promise, label) {
  await assert.rejects(promise, (err) => {
    assert.ok(
      ["42501", "P0001"].includes(err.code) || /row-level security|permission denied|not_allowed/i.test(err.message),
      `${label}: expected a refusal, got ${err.code}: ${err.message}`,
    );
    return true;
  }, label);
}

const SET = "select public.set_contact_details($1, $2, $3, $4, $5) as stamp";
const READ = "select phone, mailing_address, other_email from public.person_contact_details where person_id = $1";

test("a person sets their own details; blanks clear and the other email is lowercased", async () => {
  await as(db, "wjsContributor", async (q) => {
    const c = PERSON.wjsContributor;
    const { rows: [{ stamp }] } = await q(SET, [c, " 801-555-0100 ", "1 Main St\nWest Jordan, UT", "Me@Example.com", null]);
    assert.deepEqual((await q(READ, [c])).rows, [
      { phone: "801-555-0100", mailing_address: "1 Main St\nWest Jordan, UT", other_email: "me@example.com" },
    ]);
    await q(SET, [c, "", "1 Main St", "", stamp]);
    assert.deepEqual((await q(READ, [c])).rows, [{ phone: null, mailing_address: "1 Main St", other_email: null }]);
  });
});

test("a stale save is refused as a conflict", async () => {
  await as(db, "wjsContributor", async (q) => {
    const c = PERSON.wjsContributor;
    const { rows: [{ stamp }] } = await q(SET, [c, "1", null, null, null]);
    await q(SET, [c, "2", null, null, stamp]);
    await assert.rejects(q(SET, [c, "3", null, null, stamp]), /conflict/);
    await assert.rejects(q(SET, [c, "3", null, null, null]), /conflict/);
  });
});

test("administrators change anyone's details; others cannot change someone else's", async () => {
  await as(db, "admin", async (q) => {
    await q(SET, [PERSON.wjsLeader, "801-555-0101", null, null, null]);
    assert.equal((await q(READ, [PERSON.wjsLeader])).rows[0].phone, "801-555-0101");
  });
  for (const who of ["wjsLeader", "staff", "wjytLeader", "board"]) {
    await as(db, who, async (q) => {
      await refused(q(SET, [PERSON.wjsContributor, "1", null, null, null]), `${who} sets another's details`);
    });
  }
  await as(db, "wjsLeader", async (q) => {
    await refused(
      q("insert into public.person_contact_details (person_id, phone) values ($1, '1')", [PERSON.wjsLeader]),
      "direct insert",
    );
  });
});

test("seen by administrators, the person, CASWJ staff, and leaders of the person's AO only", async () => {
  // Inside one transaction (rolled back): the administrator saves details, then each reader looks.
  const seen = async (who, pid) => {
    let n = -1;
    await as(db, "admin", async (q) => {
      await q(SET, [PERSON.wjsContributor, "801-555-0102", "2 Main St", "c@example.com", null]);
      await q(SET, [PERSON.wjsLeader, "801-555-0103", null, null, null]);
      try {
        n = (await runAs(db, who, READ, [pid])).rows.length;
      } catch {
        n = 0;
      }
    });
    return n;
  };
  assert.equal(await seen("admin", PERSON.wjsContributor), 1, "administrator");
  assert.equal(await seen("wjsContributor", PERSON.wjsContributor), 1, "the person");
  assert.equal(await seen("staff", PERSON.wjsContributor), 1, "CASWJ staff");
  assert.equal(await seen("wjsLeader", PERSON.wjsContributor), 1, "WJS leader");
  assert.equal(await seen("wjytLeader", PERSON.wjsContributor), 0, "WJYT leader");
  assert.equal(await seen("wjsContributor", PERSON.wjsLeader), 0, "contributor reading the leader");
  assert.equal(await seen("board", PERSON.wjsContributor), 0, "board reviewer");
  assert.equal(await seen("anon", PERSON.wjsContributor), 0, "signed out");
});

test("changes show in the person's history for administrators only", async () => {
  await as(db, "admin", async (q) => {
    await q(SET, [PERSON.wjsContributor, "801-555-0104", null, null, null]);
    const { rows } = await q("select table_name from public.person_history($1) where table_name = 'person_contact_details'", [
      PERSON.wjsContributor,
    ]);
    assert.equal(rows.length, 1);
  });
  await as(db, "admin", async (qa) => {
    await qa(SET, [PERSON.wjsContributor, "801-555-0104", null, null, null]);
    const r = await runAs(db, "wjsLeader", "select 1 from public.person_history($1) where table_name = 'person_contact_details'", [
      PERSON.wjsContributor,
    ]);
    assert.equal(r.rows.length, 0);
  });
});
