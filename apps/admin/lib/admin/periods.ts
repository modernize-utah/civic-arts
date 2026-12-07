import { createClient } from "@/lib/data/client";

// Task 2.1: reporting periods. The database decides who may change them (administrators only).

export * from "./periods-format";
import type { Period } from "./periods-format";

export async function listPeriods(): Promise<Period[]> {
  const db = await createClient();
  const { data } = await db
    .from("reporting_periods")
    .select("id, kind, organization_id, name, starts_on, ends_on, archived_at, updated_at")
    .order("starts_on", { ascending: false })
    .order("name");
  return (data ?? []) as Period[];
}
