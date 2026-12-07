"use server";

import { redirect } from "next/navigation";
import { createClient } from "@/lib/data/client";
import { errorCode } from "@/lib/admin/messages";
import { AREAS, ENTRIES, FREQUENCIES, PERIOD_TYPES, REPORTED_BY, STATUSES, UNITS, isKey } from "@/lib/admin/metrics-format";

// Task 2.2 actions. The database checks every rule again; these only shape the request.

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const DATE = /^\d{4}-\d{2}-\d{2}$/;
const str = (f: FormData, k: string) => String(f.get(k) ?? "").trim();

// A duplicate here is a metric name already in the catalog.
const code = (error: Parameters<typeof errorCode>[0]) => {
  const c = errorCode(error);
  return c === "duplicate" ? "metric-name-exists" : c;
};

function toList(msg: string, anchor = "metrics"): never {
  redirect(`/metrics?msg=${msg}#${anchor}`);
}
function toMetric(id: string, msg: string, anchor = "details"): never {
  redirect(`/metrics/${id}?msg=${msg}#${anchor}`);
}

function labels(f: FormData) {
  const v = {
    name: str(f, "name"),
    area: str(f, "area"),
    reported_by: str(f, "reported_by"),
    source: str(f, "source"),
    frequency: str(f, "frequency"),
    status: str(f, "status"),
    entry: str(f, "entry"),
  };
  const ok =
    v.name &&
    isKey(AREAS, v.area) &&
    isKey(REPORTED_BY, v.reported_by) &&
    isKey(FREQUENCIES, v.frequency) &&
    isKey(STATUSES, v.status) &&
    isKey(ENTRIES, v.entry);
  return ok ? v : null;
}

function meaning(f: FormData) {
  const v = {
    definition: str(f, "definition"),
    unit: str(f, "unit"),
    calculated: str(f, "calculated") === "yes",
    formula: str(f, "formula"),
    period_type: str(f, "period_type"),
  };
  const ok = v.definition && isKey(UNITS, v.unit) && isKey(PERIOD_TYPES, v.period_type);
  return ok ? v : null;
}

export async function addMetric(formData: FormData) {
  const l = labels(formData);
  const m = meaning(formData);
  if (!l || !m) toList("invalid", "add-metric");
  const db = await createClient();
  const { data, error } = await db.rpc("add_metric", {
    p_name: l.name,
    p_area: l.area,
    p_reported_by: l.reported_by,
    p_source: l.source,
    p_frequency: l.frequency,
    p_status: l.status,
    p_definition: m.definition,
    p_unit: m.unit,
    p_calculated: m.calculated,
    p_formula: m.formula,
    p_period_type: m.period_type,
    p_entry: l.entry,
  });
  if (error || !data) toList(code(error), "add-metric");
  toMetric(String(data), "metric-added");
}

// Labels change in place, only if the metric is still at the version the page loaded.
export async function saveLabels(formData: FormData) {
  const id = str(formData, "id");
  if (!UUID.test(id)) redirect("/metrics");
  const l = labels(formData);
  if (!l) toMetric(id, "invalid", "labels");
  const db = await createClient();
  const expected = str(formData, "expected");
  const { data, error } = await db
    .from("metrics")
    .update({ ...l, source: l.source || null })
    .eq("id", id)
    .eq("updated_at", expected)
    .select("id");
  if (error) toMetric(id, code(error), "labels");
  if (!data || data.length !== 1) toMetric(id, await conflictOrRefused(id, expected), "labels");
  toMetric(id, "metric-saved", "labels");
}

// A meaning change is a new version with a reason and the date it takes effect.
export async function addVersion(formData: FormData) {
  const id = str(formData, "id");
  if (!UUID.test(id)) redirect("/metrics");
  const m = meaning(formData);
  const reason = str(formData, "reason");
  const effectiveOn = str(formData, "effective_on");
  if (!m) toMetric(id, "invalid", "new-version");
  if (!reason) toMetric(id, "metric-reason-required", "new-version");
  if (!DATE.test(effectiveOn)) toMetric(id, "metric-effective-required", "new-version");
  const db = await createClient();
  const { data: me } = await db.rpc("my_access");
  const { error } = await db.from("metric_versions").insert({
    metric_id: id,
    definition: m.definition,
    unit: m.unit,
    calculated: m.calculated,
    formula: m.formula || null,
    period_type: m.period_type,
    effective_on: effectiveOn,
    reason,
    created_by: me?.person_id,
  });
  toMetric(id, error ? code(error) : "metric-version-added", error ? "new-version" : "versions");
}

export async function setRetired(formData: FormData) {
  const id = str(formData, "id");
  if (!UUID.test(id)) redirect("/metrics");
  const retire = str(formData, "retire") === "yes";
  const expected = str(formData, "expected");
  const db = await createClient();
  const { data, error } = await db
    .from("metrics")
    .update({ retired_at: retire ? new Date().toISOString() : null })
    .eq("id", id)
    .eq("updated_at", expected)
    .select("id");
  if (error) toMetric(id, code(error));
  if (!data || data.length !== 1) toMetric(id, await conflictOrRefused(id, expected));
  toMetric(id, retire ? "metric-retired" : "metric-restored");
}

async function conflictOrRefused(id: string, expected: string) {
  const db = await createClient();
  const { data: current } = await db.from("metrics").select("updated_at").eq("id", id).maybeSingle();
  return current && new Date(current.updated_at).getTime() !== new Date(expected).getTime() ? "conflict" : "not-allowed";
}
