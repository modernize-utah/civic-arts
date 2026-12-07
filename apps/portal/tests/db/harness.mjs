// Builds a throwaway in-memory Postgres with the Phase 1 migrations and seed, and runs queries as sample users.
import { PGlite } from "@electric-sql/pglite";
import { readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

const root = fileURLToPath(new URL("../../", import.meta.url));
const read = (p) => readFileSync(join(root, p), "utf8");

export const ORG = {
  CASWJ: "00000000-0000-4000-8000-000000000001",
  WJS: "00000000-0000-4000-8000-000000000002",
  WJYT: "00000000-0000-4000-8000-000000000003",
};

export const PERSON = {
  admin: "00000000-0000-4000-8200-000000000001",
  staff: "00000000-0000-4000-8200-000000000002",
  wjsLeader: "00000000-0000-4000-8200-000000000003",
  wjsContributor: "00000000-0000-4000-8200-000000000004",
  wjytLeader: "00000000-0000-4000-8200-000000000005",
  former: "00000000-0000-4000-8200-000000000006",
  board: "00000000-0000-4000-8200-000000000007",
};

// Sign-in user id for each person: same digits, different prefix.
export const authId = (personId) => personId.replace("8200", "8900");

export async function createDb() {
  const db = new PGlite();
  await db.exec(read("tests/db/database-stub.sql"));
  const dir = join(root, "sql/migrations");
  for (const f of readdirSync(dir).filter((f) => f.endsWith(".sql")).sort()) {
    await db.exec(read(`sql/migrations/${f}`));
  }
  await db.exec(read("sql/seed.sql"));
  // Link every sample person to a sign-in account, as Task 4 will do on first login.
  for (const id of Object.values(PERSON)) {
    await db.query("insert into auth.users (id) values ($1)", [authId(id)]);
    await db.query("update public.people set auth_user_id = $1 where id = $2", [authId(id), id]);
  }
  return db;
}

async function become(db, who) {
  if (who === "anon") {
    await db.exec("set local role anon");
    await db.query("select set_config('request.jwt.claim.sub', '', true)");
  } else if (who === "service_role") {
    await db.exec("set local role service_role");
  } else {
    await db.exec("set local role authenticated");
    await db.query("select set_config('request.jwt.claim.sub', $1, true)", [authId(PERSON[who])]);
  }
}

// Runs one query as `who` inside the current transaction, in a savepoint so a refusal
// does not abort the rest of the test.
export async function runAs(db, who, sql, params = []) {
  await db.exec("savepoint q");
  try {
    await become(db, who);
    const result = await db.query(sql, params);
    await db.exec("reset role");
    await db.exec("release savepoint q");
    return result;
  } catch (err) {
    await db.exec("rollback to savepoint q");
    await db.exec("reset role");
    throw err;
  }
}

// Runs fn inside a transaction, then rolls everything back.
// Inside fn, q(sql, params) runs as `who` and sys(sql, params) runs as the database owner.
export async function as(db, who, fn) {
  await db.exec("begin");
  try {
    const q = (sql, params = []) => runAs(db, who, sql, params);
    const sys = (sql, params = []) => db.query(sql, params);
    return await fn(q, sys);
  } finally {
    await db.exec("rollback");
  }
}
