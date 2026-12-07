import "dotenv/config";
import citext from "@prisma/orm-postgres-contrib/citext/runtime";
import postgres from "@prisma/orm-postgres/runtime";
import { contractFromJson } from "@prisma/orm-postgres/static";
import type { Contract } from "./generated/contract.js";
import contractJson from "./generated/contract.json" with { type: "json" };

const contract = contractFromJson<Contract>(contractJson);

type Database = ReturnType<typeof createDb>;

const globalForDb = globalThis as unknown as { db?: Database };

function createDb() {
  const url = process.env.DATABASE_URL;
  if (!url) {
    throw new Error("DATABASE_URL is not set");
  }
  return postgres({
    contract,
    url,
    extensions: [citext],
  });
}

export function getDb() {
  globalForDb.db ??= createDb();
  return globalForDb.db;
}

export { contract };
