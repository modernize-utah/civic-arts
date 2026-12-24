import "dotenv/config";
import citext from "@prisma/orm-postgres-contrib/citext/runtime";
import postgres from "@prisma/orm-postgres/runtime";
import { contractFromJson } from "@prisma/orm-postgres/static";
import type { Contract } from "./generated/contract.js";
import contractJson from "./generated/contract.json" with { type: "json" };

const contract = contractFromJson<Contract>(contractJson);

export type Database = ReturnType<typeof createDb>;
export type Orm = Database["orm"];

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

/**
 * The ORM viewed through a caller-supplied shape, for table-driven code that picks models by name at runtime.
 * Prefer `getDb().orm.<namespace>.<Model>`, which is fully typed, whenever the model is known.
 */
export function ormByName<Shape>(): Shape {
  return getDb().orm as unknown as Shape;
}

export { contract };
export { ensureSuperAdmin, isDesignatedSuperAdmin } from "./superadmin";
export { findOrgByRoute, orgRouteKey, slugifyOrganizationName } from "./org-slug";
export { findPeriodByRoute, nextPeriodSlug, periodRouteKey, slugifyPeriodName } from "./period-slug";
