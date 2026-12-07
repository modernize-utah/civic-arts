"use server";

import { redirect } from "next/navigation";
import { createClient } from "@/lib/data/client";
import { errorCode } from "@/lib/admin/messages";
import { saveProblem } from "@/lib/reporting/reporting-format";
import { ACTIVITY_TYPES, itemProblem, REHEARSAL_KINDS, RESIDENCY_METHODS } from "@/lib/reporting/items-format";
import type { SaveResult } from "./actions";

// Task 2.4 actions: events, rehearsals, their counts, and productions. The database checks every rule
// again (who, lock, version, count rules); these only shape the request.

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const DATE = /^\d{4}-\d{2}-\d{2}$/;
const str = (f: FormData, k: string) => String(f.get(k) ?? "").trim();
const uuidOrNull = (v: string) => (UUID.test(v) ? v : null);

// A refusal as a message code for the banner.
const code = (error: Parameters<typeof errorCode>[0]) => {
  const p = itemProblem(error?.message);
  return p ? `program-${p}` : errorCode(error);
};

function toReport(org: string, period: string, msg: string, extra = "", anchor = "items"): never {
  const q = UUID.test(org) && UUID.test(period) ? `org=${org}&period=${period}&` : UUID.test(org) ? `org=${org}&` : "";
  redirect(`/reporting?${q}msg=${msg}${extra}#${anchor}`);
}

function toItem(id: string, period: string, msg: string, anchor = ""): never {
  const p = UUID.test(period) ? `period=${period}&` : "";
  redirect(`/reporting/items/${id}?${p}msg=${msg}${anchor ? `#${anchor}` : ""}`);
}

// Criterion 2: an explicit Add step once the date, name, and type are filled in.
export async function addItem(formData: FormData) {
  const org = str(formData, "org");
  const period = str(formData, "period");
  const kind = str(formData, "kind");
  const date = str(formData, "item_date");
  const name = str(formData, "name");
  const type = str(formData, "type");
  const venue = str(formData, "venue");
  const venueOther = str(formData, "venue_other");
  const setup = str(formData, "setup");
  const production = str(formData, "production");
  const types = kind === "event" ? ACTIVITY_TYPES : REHEARSAL_KINDS;
  if (!UUID.test(org) || (kind !== "event" && kind !== "rehearsal") || !DATE.test(date) || !name || name.length > 200 || !(type in types)) {
    toReport(org, period, "program-missing", "", `add-${kind === "rehearsal" ? "rehearsal" : "event"}`);
  }
  const db = await createClient();
  const { data, error } = await db.rpc("add_program_item", {
    p_org: org,
    p_kind: kind,
    p_date: date,
    p_name: name,
    p_type: type,
    p_venue: uuidOrNull(venue),
    p_venue_other: venue === "other" ? venueOther : null,
    p_production: uuidOrNull(production),
    // Task 2.4c: a setup only goes with a listed venue on an event; the database checks it belongs to that venue.
    p_setup: kind === "event" && UUID.test(venue) ? uuidOrNull(setup) : null,
  });
  if (!error && data) toItem(data as string, period, "program-added");
  if (error && /item_duplicate/.test(error.message)) {
    const { data: existing } = await db.rpc("find_program_item", { p_org: org, p_date: date, p_name: name });
    toReport(org, period, "program-item_duplicate", existing ? `&dup=${existing}` : "", `add-${kind}`);
  }
  toReport(org, period, code(error), "", `add-${kind}`);
}

export type ItemSaveInput = {
  item: string;
  metric: string;
  value: number | null;
  is_estimate: boolean;
  note: string;
  expected: number;
};

// Autosave of one count (same result shape as Task 2.3, so the entry screen is shared).
export async function saveItemValue(input: ItemSaveInput): Promise<SaveResult> {
  if (
    !UUID.test(input.item) || !UUID.test(input.metric) ||
    !Number.isInteger(input.expected) || input.expected < 0 ||
    (input.value !== null && (typeof input.value !== "number" || !Number.isFinite(input.value))) ||
    typeof input.note !== "string" || input.note.length > 2000
  ) {
    return { status: "problem", problem: "failed" };
  }
  const db = await createClient();
  const { data, error } = await db.rpc("save_item_value", {
    p_item: input.item,
    p_metric: input.metric,
    p_value: input.value,
    p_estimate: Boolean(input.is_estimate),
    p_note: input.note,
    p_expected: input.expected,
  });
  if (!error && data) {
    return {
      status: "saved",
      row_version: data.row_version,
      updated_at: data.updated_at,
      value: data.value === null ? null : Number(data.value),
      is_estimate: data.is_estimate,
      note: data.note,
    };
  }
  if (error && /report_conflict/.test(error.message)) {
    const { data: cur } = await db
      .from("item_values")
      .select("organization_id, row_version, value, is_estimate, note, updated_by, updated_at")
      .eq("item_id", input.item)
      .eq("metric_id", input.metric)
      .maybeSingle();
    let by = "someone else";
    if (cur) {
      const { data: people } = await db.rpc("report_people", { p_org: cur.organization_id });
      by = ((people ?? []) as { id: string; display_name: string }[]).find((p) => p.id === cur.updated_by)?.display_name ?? by;
    }
    return {
      status: "conflict",
      theirs: cur
        ? { row_version: cur.row_version, value: cur.value === null ? null : Number(cur.value), is_estimate: cur.is_estimate, note: cur.note, by, at: cur.updated_at }
        : null,
    };
  }
  const p = itemProblem(error?.message);
  return { status: "problem", problem: p ?? saveProblem(error?.message) };
}

export type ItemDetails = {
  item_date: string;
  name: string;
  type: string;
  venue: string; // a venue id, "other", or ""
  venue_other: string;
  setup: string; // a setup id or "" (Task 2.4c)
  production: string;
  is_free: "" | "free" | "paid";
  residency_method: string;
};

export type DetailsResult =
  | { status: "saved"; row_version: number; updated_at: string }
  | { status: "conflict"; theirs: { row_version: number; details: ItemDetails; by: string; at: string } | null }
  | { status: "problem"; problem: string };

// Autosave of an item's details, naming the version it changes.
export async function saveItemDetails(item: string, expected: number, d: ItemDetails): Promise<DetailsResult> {
  if (
    !UUID.test(item) || !Number.isInteger(expected) || !DATE.test(d.item_date) || !d.name.trim() || d.name.length > 200 ||
    (d.residency_method !== "" && !(d.residency_method in RESIDENCY_METHODS)) || d.venue_other.length > 160
  ) {
    return { status: "problem", problem: d.name.trim() ? "failed" : "name_required" };
  }
  const db = await createClient();
  const { data, error } = await db.rpc("update_program_item", {
    p_item: item,
    p_expected: expected,
    p_date: d.item_date,
    p_name: d.name,
    p_type: d.type,
    p_venue: uuidOrNull(d.venue),
    p_venue_other: d.venue === "other" ? d.venue_other : null,
    p_production: uuidOrNull(d.production),
    p_is_free: d.is_free === "" ? null : d.is_free === "free",
    p_residency_method: d.residency_method || null,
    p_setup: UUID.test(d.venue) ? uuidOrNull(d.setup) : null,
  });
  if (!error && data) return { status: "saved", row_version: data.row_version, updated_at: data.updated_at };
  if (error && /item_conflict/.test(error.message)) {
    const { data: cur } = await db.from("program_items").select("*").eq("id", item).maybeSingle();
    if (!cur) return { status: "conflict", theirs: null };
    const { data: people } = await db.rpc("report_people", { p_org: cur.organization_id });
    const by = ((people ?? []) as { id: string; display_name: string }[]).find((p) => p.id === cur.updated_by)?.display_name ?? "someone else";
    return { status: "conflict", theirs: { row_version: cur.row_version, details: detailsOf(cur), by, at: cur.updated_at } };
  }
  return { status: "problem", problem: itemProblem(error?.message) ?? saveProblem(error?.message) };
}

function detailsOf(i: {
  item_date: string; name: string; kind: string; activity_type: string | null; rehearsal_kind: string | null;
  venue_id: string | null; venue_other: string | null; setup_id?: string | null; production_id: string | null; is_free: boolean | null; residency_method: string | null;
}): ItemDetails {
  return {
    item_date: i.item_date,
    name: i.name,
    type: (i.kind === "event" ? i.activity_type : i.rehearsal_kind) ?? "",
    venue: i.venue_id ?? (i.venue_other ? "other" : ""),
    venue_other: i.venue_other ?? "",
    setup: i.setup_id ?? "",
    production: i.production_id ?? "",
    is_free: i.is_free === null ? "" : i.is_free ? "free" : "paid",
    residency_method: i.residency_method ?? "",
  };
}

export async function setItemCancelled(formData: FormData) {
  const id = str(formData, "item");
  const period = str(formData, "period");
  const cancelled = str(formData, "cancelled") === "true";
  const expected = Number(str(formData, "expected"));
  if (!UUID.test(id) || !Number.isInteger(expected)) redirect("/reporting?msg=invalid");
  const db = await createClient();
  const { error } = await db.rpc("set_program_item_cancelled", { p_item: id, p_cancelled: cancelled, p_expected: expected });
  toItem(id, period, error ? code(error) : cancelled ? "program-cancelled" : "program-restored", "status");
}

export async function removeItem(formData: FormData) {
  const id = str(formData, "item");
  const period = str(formData, "period");
  const reason = str(formData, "reason");
  const expected = Number(str(formData, "expected"));
  if (!UUID.test(id) || !Number.isInteger(expected)) redirect("/reporting?msg=invalid");
  if (!reason) toItem(id, period, "program-reason_required", "status");
  const db = await createClient();
  const { error } = await db.rpc("remove_program_item", { p_item: id, p_reason: reason, p_expected: expected });
  toItem(id, period, error ? code(error) : "program-removed", "status");
}

export async function addProduction(formData: FormData) {
  const org = str(formData, "org");
  const period = str(formData, "period");
  const name = str(formData, "name");
  if (!UUID.test(org) || !name) toReport(org, period, "program-name_required", "", "productions");
  const db = await createClient();
  const { error } = await db.rpc("add_production", { p_org: org, p_name: name });
  toReport(org, period, error ? code(error) : "production-added", "", "productions");
}

export async function renameProduction(formData: FormData) {
  const org = str(formData, "org");
  const period = str(formData, "period");
  const id = str(formData, "id");
  const name = str(formData, "name");
  if (!UUID.test(id) || !name) toReport(org, period, "program-name_required", "", "productions");
  const db = await createClient();
  const { error } = await db.rpc("rename_production", { p_id: id, p_name: name });
  toReport(org, period, error ? code(error) : "production-renamed", "", "productions");
}

export async function removeProduction(formData: FormData) {
  const org = str(formData, "org");
  const period = str(formData, "period");
  const id = str(formData, "id");
  const reason = str(formData, "reason");
  if (!UUID.test(id)) toReport(org, period, "invalid", "", "productions");
  if (!reason) toReport(org, period, "program-reason_required", "", "productions");
  const db = await createClient();
  const { error } = await db.rpc("remove_production", { p_id: id, p_reason: reason });
  toReport(org, period, error ? code(error) : "production-removed", "", "productions");
}
