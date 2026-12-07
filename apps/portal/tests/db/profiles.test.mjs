// Profiles (docs/tasks/task-leader-import-criteria.md, Part D): who sees and changes them, and photo approval.
import { test, before } from "node:test";
import assert from "node:assert/strict";
import { createDb, as, runAs, authId, PERSON } from "./harness.mjs";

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

const C = PERSON.wjsContributor;
const putFile = (sys, who, path, type = "image/jpeg", size = 2048) =>
  sys(`insert into storage.objects (bucket_id, name, owner_id, metadata) values ('profile-photos', $1, $2, $3)`,
    [path, authId(PERSON[who]), JSON.stringify({ mimetype: type, size })]);
const card = async (who, pid) => (await runAs(db, who, "select * from public.profile_cards($1)", [pid])).rows[0];
const canRead = async (who, path) =>
  (await runAs(db, who, "select 1 from storage.objects where bucket_id = 'profile-photos' and name = $1", [path])).rows.length;

test("the person writes their answers; everyone signed in sees them; others cannot change them", async () => {
  await as(db, "wjsContributor", async (q) => {
    const { rows: [{ s }] } = await q("select public.set_profile($1, $2, $3, $4, $5, null) s",
      [C, "I play viola.", "Teacher", "Music made my childhood.", "I have six cats."]);
    await q("select public.set_profile($1, $2, $3, $4, $5, $6)", [C, "I play viola.", "", "Music.", "Six cats.", s]);
    await assert.rejects(q("select public.set_profile($1, 'x', null, null, null, $2)", [C, s]), /conflict/);
    for (const who of ["wjytLeader", "board", "staff", "wjsLeader"]) {
      const c = await card(who, C);
      assert.equal(c.bio, "I play viola.", who);
      assert.equal(c.day_job, null, `${who}: blank clears`);
      assert.equal(c.pending_status, null, `${who}: no photo status for others`);
      await refused(runAs(db, who, "select public.set_profile($1, 'x', null, null, null, null)", [C]), `${who} edits`);
    }
    assert.equal((await runAs(db, "wjytLeader", "select * from public.person_profiles where person_id = $1", [C])).rows.length, 0,
      "the table itself is the person's and administrators' only");
    await refused(runAs(db, "anon", "select * from public.profile_cards(null)"), "signed out");
  });
});

test("a photo waits for approval: only the person and administrators see it until approved", async () => {
  await as(db, "wjsContributor", async (q, sys) => {
    const path = `${C}/a.jpg`;
    await putFile(sys, "wjsContributor", path);
    await q("select public.set_profile_photo($1, $2)", [C, path]);
    assert.equal((await card("wjsContributor", C)).pending_status, "waiting");
    assert.equal((await card("wjytLeader", C)).photo_path, null);
    assert.equal(await canRead("wjytLeader", path), 0, "others cannot open a waiting photo");
    assert.equal(await canRead("wjsContributor", path), 1);
    assert.equal(await canRead("admin", path), 1);
    await refused(runAs(db, "wjsLeader", "select public.review_profile_photo($1, true)", [C]), "leader approves");

    const waiting = (await runAs(db, "admin", "select person_id from public.profile_photos_waiting()")).rows;
    assert.deepEqual(waiting.map((r) => r.person_id), [C]);
    await runAs(db, "admin", "select public.review_profile_photo($1, true)", [C]);
    assert.equal((await card("wjytLeader", C)).photo_path, path);
    assert.equal(await canRead("wjytLeader", path), 1, "approved photo opens for everyone signed in");

    // A replacement waits; the approved one stays shown until then. Declined shows the reason to the person.
    const path2 = `${C}/b.png`;
    await putFile(sys, "wjsContributor", path2, "image/png");
    await q("select public.set_profile_photo($1, $2)", [C, path2]);
    assert.equal((await card("board", C)).photo_path, path);
    await runAs(db, "admin", "select public.review_profile_photo($1, false, 'Please use a photo of just you.')", [C]);
    const mine = await card("wjsContributor", C);
    assert.equal(mine.pending_status, "declined");
    assert.equal(mine.decline_reason, "Please use a photo of just you.");
    assert.equal((await card("board", C)).decline_reason, null);
    assert.equal(await canRead("board", path2), 0);

    // Removing clears both, for everyone at once, and returns the files to delete.
    const { rows: [{ r }] } = await q("select public.remove_profile_photo($1) r", [C]);
    assert.deepEqual([...r].sort(), [path, path2].sort());
    assert.equal(await canRead("board", path), 0);
  });
});

test("photo rules: own folder, right type and size, someone else's photo refused; administrators approve at once", async () => {
  await as(db, "wjsContributor", async (q, sys) => {
    await refused(q(`insert into storage.objects (bucket_id, name, owner_id, metadata) values ('profile-photos', $1, $2, '{}')`,
      [`${PERSON.wjsLeader}/x.jpg`, authId(C)]), "upload into another person's folder");
    await putFile(sys, "wjsContributor", `${C}/big.jpg`, "image/jpeg", 6 * 1024 * 1024);
    await assert.rejects(q("select public.set_profile_photo($1, $2)", [C, `${C}/big.jpg`]), /photo_size/);
    await putFile(sys, "wjsContributor", `${C}/doc.gif`, "image/gif");
    await assert.rejects(q("select public.set_profile_photo($1, $2)", [C, `${C}/doc.gif`]), /photo_type/);
    await putFile(sys, "wjsLeader", `${C}/theirs.jpg`);
    await assert.rejects(q("select public.set_profile_photo($1, $2)", [C, `${C}/theirs.jpg`]), /photo_missing_file/);
    await refused(q("select public.set_profile_photo($1, $2)", [PERSON.wjsLeader, `${PERSON.wjsLeader}/y.jpg`]), "someone else's");

    await putFile(sys, "admin", `${C}/byadmin.jpg`);
    await runAs(db, "admin", "select public.set_profile_photo($1, $2)", [C, `${C}/byadmin.jpg`]);
    assert.equal((await card("board", C)).photo_path, `${C}/byadmin.jpg`);
  });
});

test("people who left are hidden at once and cleared 30 days after their last membership ends", async () => {
  await as(db, "admin", async (q, sys) => {
    const F = PERSON.former; // WJS membership ended 2026-06-30
    await q("select public.set_profile($1, 'Former bio', null, null, null, null)", [F]);
    assert.equal(await card("wjsLeader", F), undefined, "hidden from others");
    assert.equal((await q("select bio from public.profile_cards($1)", [F])).rows[0].bio, "Former bio", "administrators still see it");
    await q("select public.set_profile($1, 'Still here', null, null, null, null)", [C]);
    await refused(runAs(db, "wjsLeader", "select public.remove_departed_profiles()"), "only administrators");
    await q("select public.remove_departed_profiles()");
    assert.equal((await sys("select bio from public.person_profiles where person_id = $1", [F])).rows[0].bio, null);
    assert.equal((await sys("select bio from public.person_profiles where person_id = $1", [C])).rows[0].bio, "Still here");
  });
});
