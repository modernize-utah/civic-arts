// Fishbone tool: signed-out visitors use only the fishbone_* tables, and only while the board is unlocked.
import { test, before } from "node:test";
import assert from "node:assert/strict";
import { createDb, as } from "./harness.mjs";

let db;
before(async () => {
  db = await createDb();
});

const BLUE = "#2E86DE";
const GREEN = "#10AC84";

const board = (sys) => sys("select id from public.fishbone_boards where slug = 'main'").then((r) => r.rows[0].id);
const firstBone = (sys, b) => sys("select id from public.fishbone_bones where board_id = $1 order by sort_order limit 1", [b]).then((r) => r.rows[0].id);
const addNote = (q, b, bone, color = BLUE) =>
  q("insert into public.fishbone_notes (board_id, bone_id, body, author_name, color, client_id) values ($1, $2, 'Sample cause', 'Sam', $3, 'c1') returning id", [b, bone, color]);
const denied = (e) => e.code === "42501";

test("the migration seeds one main board with six empty bones", async () => {
  await as(db, "anon", async (q) => {
    const b = (await q("select id, seeded, locked from public.fishbone_boards where slug = 'main'")).rows;
    assert.equal(b.length, 1);
    assert.equal(b[0].seeded, true);
    assert.equal(b[0].locked, false);
    const bones = await q("select name from public.fishbone_bones where board_id = $1", [b[0].id]);
    assert.equal(bones.rows.length, 6);
  });
});

test("signed out: add, rename, and delete notes and bones while the board is open", async () => {
  await as(db, "anon", async (q, sys) => {
    const b = await board(sys);
    const bone = await firstBone(sys, b);
    const note = (await addNote(q, b, bone)).rows[0].id;
    await q("update public.fishbone_notes set body = 'Changed' where id = $1", [note]);
    await q("update public.fishbone_bones set name = 'PEOPLE' where id = $1", [bone]);
    await q("update public.fishbone_boards set title = 'Strategy', problem = 'Why?' where id = $1", [b]);
    await q("insert into public.fishbone_saved (board_id, title, payload, saved_by) values ($1, 'Copy', '{}'::jsonb, 'Sam')", [b]);
    await q("delete from public.fishbone_notes where id = $1", [note]);
    assert.equal((await q("select 1 from public.fishbone_notes where id = $1", [note])).rows.length, 0);
  });
});

test("two people cannot hold the same color on a board", async () => {
  await as(db, "anon", async (q, sys) => {
    const b = await board(sys);
    await q("insert into public.fishbone_color_claims (board_id, color, client_id, author_name) values ($1, $2, 'c1', 'Sam')", [b, BLUE]);
    await assert.rejects(
      q("insert into public.fishbone_color_claims (board_id, color, client_id, author_name) values ($1, $2, 'c2', 'Alex')", [b, BLUE]),
      (e) => e.code === "23505",
    );
    await q("insert into public.fishbone_color_claims (board_id, color, client_id, author_name) values ($1, $2, 'c2', 'Alex')", [b, GREEN]);
  });
});

test("a note cannot point at a bone on another board, on insert or update", async () => {
  await as(db, "anon", async (q, sys) => {
    const b = await board(sys);
    const other = (await sys("insert into public.fishbone_boards (slug) values ('other') returning id")).rows[0].id;
    const otherBone = (await sys("insert into public.fishbone_bones (board_id) values ($1) returning id", [other])).rows[0].id;
    await assert.rejects(addNote(q, b, otherBone), denied);
    const note = (await addNote(q, b, await firstBone(sys, b))).rows[0].id;
    await assert.rejects(q("update public.fishbone_notes set bone_id = $1 where id = $2", [otherBone, note]), denied);
  });
});

test("signed out: cannot create, delete, or lock boards, or empty a table", async () => {
  await as(db, "anon", async (q, sys) => {
    const b = await board(sys);
    await assert.rejects(q("insert into public.fishbone_boards (slug) values ('mine')"), denied);
    await assert.rejects(q("delete from public.fishbone_boards where id = $1", [b]), denied);
    await assert.rejects(q("update public.fishbone_boards set locked = true where id = $1", [b]), denied);
    await assert.rejects(q("truncate public.fishbone_notes"), denied);
  });
});

test("a locked board is read-only for everyone in the browser", async () => {
  await as(db, "anon", async (q, sys) => {
    const b = await board(sys);
    const bone = await firstBone(sys, b);
    await sys("update public.fishbone_boards set locked = true where id = $1", [b]);
    assert.equal((await q("select 1 from public.fishbone_bones where board_id = $1", [b])).rows.length, 6, "still readable");
    await assert.rejects(addNote(q, b, bone), denied);
    await assert.rejects(q("insert into public.fishbone_bones (board_id) values ($1)", [b]), denied);
    // Updates and deletes silently match nothing under row-level security.
    await q("update public.fishbone_bones set name = 'X' where id = $1", [bone]);
    await q("delete from public.fishbone_bones where id = $1", [bone]);
    await q("update public.fishbone_boards set title = 'X' where id = $1", [b]);
    const after = await sys("select (select name from public.fishbone_bones where id = $1) as name, (select title from public.fishbone_boards where id = $2) as title", [bone, b]);
    assert.equal(after.rows[0].name, "");
    assert.equal(after.rows[0].title, "");
  });
});

test("signed out: still no access to any portal table", async () => {
  await as(db, "anon", async (q) => {
    for (const t of ["people", "organizations", "memberships", "feedback"]) {
      await assert.rejects(q(`select 1 from public.${t} limit 1`), denied, t);
    }
  });
});

test("signed-out changes land in the history with before and after, and no actor", async () => {
  await as(db, "anon", async (q, sys) => {
    const b = await board(sys);
    const note = (await addNote(q, b, await firstBone(sys, b))).rows[0].id;
    await q("delete from public.fishbone_notes where id = $1", [note]);
    const r = await sys("select action, actor_person_id, before, after from public.audit_events where table_name = 'fishbone_notes' and record_id = $1 order by occurred_at, action desc", [note]);
    assert.deepEqual(r.rows.map((x) => x.action).sort(), ["delete", "insert"]);
    for (const x of r.rows) assert.equal(x.actor_person_id, null);
    assert.equal(r.rows.find((x) => x.action === "delete").before.body, "Sample cause");
  });
});

test("signed out: start a new board at its own address, with no bones", async () => {
  await as(db, "anon", async (q) => {
    const slug = (await q("select public.fishbone_new_board() as s")).rows[0].s;
    assert.match(slug, /^[a-z2-9]{8}$/);
    const b = (await q("select id, seeded, locked from public.fishbone_boards where slug = $1", [slug])).rows[0];
    assert.equal(b.seeded, true);
    assert.equal(b.locked, false);
    assert.equal((await q("select 1 from public.fishbone_bones where board_id = $1", [b.id])).rows.length, 0);
    await assert.rejects(q("insert into public.fishbone_boards (slug) values ('direct')"), denied, "still no direct inserts");
  });
});

test("at most 20 new boards a day across everyone", async () => {
  await as(db, "anon", async (q, sys) => {
    const already = Number((await sys("select count(*) from public.fishbone_boards where created_at > now() - interval '1 day'")).rows[0].count);
    for (let i = already; i < 20; i++) await q("select public.fishbone_new_board()");
    await assert.rejects(q("select public.fishbone_new_board()"), (e) => /fishbone_daily_limit/.test(e.message));
    // Older boards don't count.
    await sys("update public.fishbone_boards set created_at = now() - interval '2 days'");
    await q("select public.fishbone_new_board()");
  });
});

test("all five tables are published for Realtime", async () => {
  const r = await db.query("select tablename from pg_publication_tables where pubname = 'app_realtime' and tablename like 'fishbone_%' order by 1");
  assert.deepEqual(r.rows.map((x) => x.tablename), ["fishbone_boards", "fishbone_bones", "fishbone_color_claims", "fishbone_notes", "fishbone_saved"]);
});
