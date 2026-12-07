import { createClient } from "@/lib/data/client";
import type { Metric } from "./metrics-format";

// Task 2.2: the metric catalog. Everyone signed in reads it; the database lets only administrators change it.

const COLUMNS =
  "id, name, area, reported_by, source, frequency, status, entry, current_version, retired_at, updated_at, " +
  "versions:metric_versions(id, version, definition, unit, calculated, formula, period_type, effective_on, reason, created_at)";

export async function listMetrics(): Promise<Metric[]> {
  const db = await createClient();
  const { data } = await db.from("metrics").select(COLUMNS).order("name");
  return ((data ?? []) as unknown as Metric[]).map((m) => ({ ...m, versions: [...m.versions].sort((a, b) => b.version - a.version) }));
}

export async function getMetric(id: string): Promise<Metric | null> {
  const db = await createClient();
  const { data } = await db.from("metrics").select(COLUMNS).eq("id", id).maybeSingle();
  if (!data) return null;
  const m = data as unknown as Metric;
  return { ...m, versions: [...m.versions].sort((a, b) => b.version - a.version) };
}
