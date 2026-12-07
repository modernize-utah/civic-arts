import { createClient } from "@/lib/data/client";
import type { Item, Production, Venue } from "./items-format";
import type { SavedValue } from "./reporting-format";

// Task 2.4: reading events, rehearsals, productions, and venues. The database decides who sees what.

export * from "./items-format";

const ITEM_COLUMNS =
  "id, organization_id, kind, item_date, name, activity_type, rehearsal_kind, venue_id, venue_other, setup_id, production_id, is_free, residency_method, cancelled_at, removed_at, removed_reason, row_version, updated_by, updated_at";

export type ItemValue = Omit<SavedValue, "month"> & { item_id: string };

// An organization's items dated inside a period (removed items left out), newest first, with their counts.
export async function listItems(orgId: string, from: string, to: string) {
  const db = await createClient();
  const { data, error } = await db
    .from("program_items")
    .select(ITEM_COLUMNS)
    .eq("organization_id", orgId)
    .is("removed_at", null)
    .gte("item_date", from)
    .lte("item_date", to)
    .order("item_date", { ascending: false })
    .order("name");
  const items = (data ?? []) as Item[];
  const ids = items.map((i) => i.id);
  const values = ids.length
    ? await db.from("item_values").select("item_id, metric_id, value").in("item_id", ids)
    : { data: [], error: null };
  return {
    items,
    values: (values.data ?? []) as { item_id: string; metric_id: string; value: string | number | null }[],
    failed: Boolean(error || values.error),
  };
}

export async function listVenues(): Promise<Venue[]> {
  const db = await createClient();
  const { data } = await db
    .from("venues")
    .select("id, name, street, city, zip, county, capacity, retired_at, updated_at, setups:venue_setups(id, venue_id, name, capacity, notes, is_usual, retired_at, updated_at)")
    .order("name");
  return (data ?? []) as Venue[];
}

export async function listProductions(orgId: string): Promise<Production[]> {
  const db = await createClient();
  const { data } = await db
    .from("productions")
    .select("id, organization_id, name, removed_at")
    .eq("organization_id", orgId)
    .order("name");
  return (data ?? []) as Production[];
}

export type ItemHistory = {
  row_version: number;
  action: "added" | "changed" | "cancelled" | "restored" | "removed";
  details: Record<string, unknown>;
  reason: string | null;
  changed_by: string;
  changed_at: string;
};

export async function loadItem(id: string) {
  const db = await createClient();
  const { data: item } = await db.from("program_items").select(ITEM_COLUMNS).eq("id", id).maybeSingle();
  if (!item) return null;
  const i = item as Item;
  const [values, history, valueHistory, locked, people, org] = await Promise.all([
    db
      .from("item_values")
      .select("id, item_id, metric_id, metric_version_id, value, is_estimate, note, row_version, updated_by, updated_at")
      .eq("item_id", id),
    db
      .from("program_item_history")
      .select("row_version, action, details, reason, changed_by, changed_at")
      .eq("item_id", id)
      .order("row_version", { ascending: false }),
    db
      .from("item_value_history")
      .select("value_id, row_version, value, is_estimate, note, changed_by, changed_at, item_values!inner(item_id)")
      .eq("item_values.item_id", id)
      .order("row_version", { ascending: false }),
    db.rpc("program_item_locked", { p_item: id }),
    db.rpc("report_people", { p_org: i.organization_id }),
    db.from("organizations").select("id, name, short_name, kind").eq("id", i.organization_id).maybeSingle(),
  ]);
  const names: Record<string, string> = {};
  for (const p of (people.data ?? []) as { id: string; display_name: string }[]) names[p.id] = p.display_name;
  return {
    item: i,
    org: org.data as { id: string; name: string; short_name: string; kind: string } | null,
    values: (values.data ?? []) as ItemValue[],
    history: (history.data ?? []) as ItemHistory[],
    valueHistory: ((valueHistory.data ?? []) as {
      value_id: string; row_version: number; value: string | number | null; is_estimate: boolean; note: string | null; changed_by: string; changed_at: string;
    }[]),
    locked: Boolean(locked.data),
    names,
    failed: Boolean(values.error || history.error || valueHistory.error || locked.error),
  };
}
