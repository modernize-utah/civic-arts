"use server";

import { redirect } from "next/navigation";
import { callProcedure, currentActorId, ProcedureError } from "@/lib/data/client";
import { getDb } from "@mc/db";
import { errorCode } from "@mc/portal-core/admin/messages";
import { AREAS, ENTRIES, FREQUENCIES, PERIOD_TYPES, REPORTED_BY, STATUSES, UNITS, isKey } from "@mc/portal-core/admin/metrics-format";
import { UUID } from "@mc/portal-core/validation";

// Task 2.2 actions. The database checks every rule again; these only shape the request.

const DATE = /^\d{4}-\d{2}-\d{2}$/;
const str = (f: FormData, k: string) => String(f.get(k) ?? "").trim();

function asPgError(error: unknown): Parameters<typeof errorCode>[0] {
  if (error instanceof ProcedureError) return error;
  if (error instanceof Error) return { message: error.message };
  return { message: "failed" };
}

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
  try {
    const data = await callProcedure(await currentActorId(), "add_metric", {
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
    if (!data) toList("failed", "add-metric");
    toMetric(String(data), "metric-added");
  } catch (error) {
    toList(code(asPgError(error)), "add-metric");
  }
}

// Labels change in place, only if the metric is still at the version the page loaded.
export async function saveLabels(formData: FormData) {
  const id = str(formData, "id");
  if (!UUID.test(id)) redirect("/metrics");
  const l = labels(formData);
  if (!l) toMetric(id, "invalid", "labels");
  const expected = str(formData, "expected");
  const current = await getDb().orm.portal.Metric.where((row) => row.id.eq(id)).first();
  if (!current) toMetric(id, "not-allowed", "labels");
  if (new Date(current.updatedAt).getTime() !== new Date(expected).getTime()) toMetric(id, "conflict", "labels");
  try {
    const saved = await getDb().orm.portal.Metric.where((row) => row.id.eq(id)).update({
      name: l.name,
      area: l.area,
      reportedBy: l.reported_by,
      source: l.source || null,
      frequency: l.frequency,
      status: l.status,
      entry: l.entry,
    });
    if (!saved) toMetric(id, await conflictOrRefused(id, expected), "labels");
    toMetric(id, "metric-saved", "labels");
  } catch (error) {
    toMetric(id, code(asPgError(error)), "labels");
  }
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
  const metric = await getDb().orm.portal.Metric.where((row) => row.id.eq(id)).first();
  if (!metric) toMetric(id, "not-allowed", "new-version");
  const versions = await getDb().orm.portal.MetricVersion.where((row) => row.metricId.eq(id)).all();
  const next = Math.max(0, ...versions.map((v) => v.version), metric.currentVersion) + 1;
  try {
    await getDb().orm.portal.MetricVersion.create({
      metricId: id,
      version: next,
      definition: m.definition,
      unit: m.unit,
      calculated: m.calculated,
      formula: m.formula || null,
      periodType: m.period_type,
    });
    await getDb().orm.portal.Metric.where((row) => row.id.eq(id)).update({ currentVersion: next });
    toMetric(id, "metric-version-added", "versions");
  } catch (error) {
    toMetric(id, code(asPgError(error)), "new-version");
  }
}

export async function setRetired(formData: FormData) {
  const id = str(formData, "id");
  if (!UUID.test(id)) redirect("/metrics");
  const retire = str(formData, "retire") === "yes";
  const expected = str(formData, "expected");
  const current = await getDb().orm.portal.Metric.where((row) => row.id.eq(id)).first();
  if (!current) toMetric(id, "not-allowed");
  if (new Date(current.updatedAt).getTime() !== new Date(expected).getTime()) toMetric(id, "conflict");
  try {
    const saved = await getDb().orm.portal.Metric.where((row) => row.id.eq(id)).update({
      retiredAt: retire ? new Date() : null,
    });
    if (!saved) toMetric(id, await conflictOrRefused(id, expected));
    toMetric(id, retire ? "metric-retired" : "metric-restored");
  } catch (error) {
    toMetric(id, code(asPgError(error)));
  }
}

async function conflictOrRefused(id: string, expected: string) {
  const current = await getDb().orm.portal.Metric.where((row) => row.id.eq(id)).first();
  return current && new Date(current.updatedAt).getTime() !== new Date(expected).getTime() ? "conflict" : "not-allowed";
}
