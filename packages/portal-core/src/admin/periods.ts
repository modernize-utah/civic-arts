import { getDb } from "@mc/db";

// Task 2.1: reporting periods. The database decides who may change them (administrators only).

export * from "./periods-format";
import type { Period } from "./periods-format";

function asIso(value: Date | string) {
  return value instanceof Date ? value.toISOString() : String(value);
}

function asDay(value: Date | string) {
  return asIso(value).slice(0, 10);
}

export async function listPeriods(): Promise<Period[]> {
  const rows = await getDb().orm.platform.ReportingPeriod.all();
  return rows
    .map((row) => ({
      id: row.id,
      kind: row.kind as Period["kind"],
      organization_id: row.organizationId,
      name: row.name,
      slug: String(row.slug),
      starts_on: asDay(row.startsOn),
      ends_on: asDay(row.endsOn),
      archived_at: row.archivedAt ? asIso(row.archivedAt) : null,
      updated_at: asIso(row.updatedAt),
    }))
    .sort((left, right) => right.starts_on.localeCompare(left.starts_on) || left.name.localeCompare(right.name));
}
