// Query helpers for the old portal database tests. The SQL migration chain those tests applied is gone.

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
  throw new Error("Portal SQL migrations were removed. The shared schema lives in packages/db.");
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
