"use server";

import { redirect } from "next/navigation";
import { createClient } from "@/lib/data/client";
import { errorCode } from "@/lib/admin/messages";
import { yearPeriod } from "@/lib/admin/periods-format";

// Task 2.1 actions. The database checks every rule again; these only shape the request.

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const DATE = /^\d{4}-\d{2}-\d{2}$/;
const str = (f: FormData, k: string) => String(f.get(k) ?? "").trim();

// A duplicate here is a second calendar or fiscal year for the same year.
const code = (error: Parameters<typeof errorCode>[0]) => {
  const c = errorCode(error);
  return c === "duplicate" ? "period-year-exists" : c;
};

function back(msg: string, anchor = "periods"): never {
  redirect(`/periods?msg=${msg}#${anchor}`);
}

export async function addYear(formData: FormData) {
  const kind = str(formData, "kind");
  const year = Number(str(formData, "year"));
  if ((kind !== "calendar_year" && kind !== "fiscal_year") || !Number.isInteger(year) || year < 2000 || year > 2100) {
    back("invalid", "add-year");
  }
  const db = await createClient();
  const { data: me } = await db.rpc("my_access");
  const { error } = await db
    .from("reporting_periods")
    .insert({ kind, ...yearPeriod(kind, year), created_by: me?.person_id });
  back(error ? code(error) : "period-added", error ? "add-year" : "periods");
}

export async function addPeriod(formData: FormData) {
  const kind = str(formData, "kind");
  const org = str(formData, "organization_id");
  const name = str(formData, "name");
  const startsOn = str(formData, "starts_on");
  const endsOn = str(formData, "ends_on");
  if (!["season", "grant", "custom"].includes(kind) || !UUID.test(org) || !name || !DATE.test(startsOn) || !DATE.test(endsOn)) {
    back("invalid", "add-period");
  }
  const db = await createClient();
  const { data: me } = await db.rpc("my_access");
  const { error } = await db.from("reporting_periods").insert({
    kind,
    organization_id: org,
    name,
    starts_on: startsOn,
    ends_on: endsOn,
    created_by: me?.person_id,
  });
  back(error ? code(error) : "period-added", error ? "add-period" : "periods");
}

// Updates one period only if it is still at the version the page loaded. Zero rows is a conflict
// (someone else saved first) or not allowed, never success.
async function guardedUpdate(id: string, expected: string, values: Record<string, unknown>): Promise<string> {
  const db = await createClient();
  const { data, error } = await db
    .from("reporting_periods")
    .update(values)
    .eq("id", id)
    .eq("updated_at", expected)
    .select("id");
  if (error) return code(error);
  if (data && data.length === 1) return "ok";
  const { data: current } = await db.from("reporting_periods").select("updated_at").eq("id", id).maybeSingle();
  if (current && new Date(current.updated_at).getTime() !== new Date(expected).getTime()) return "conflict";
  return "not-allowed";
}

export async function savePeriod(formData: FormData) {
  const id = str(formData, "id");
  if (!UUID.test(id)) back("invalid");
  const name = str(formData, "name");
  const values: Record<string, unknown> = { name };
  // Calendar and fiscal years keep their fixed dates; only the name can change.
  if (formData.has("starts_on")) {
    const startsOn = str(formData, "starts_on");
    const endsOn = str(formData, "ends_on");
    if (!DATE.test(startsOn) || !DATE.test(endsOn)) back("invalid", `p-${id}`);
    values.starts_on = startsOn;
    values.ends_on = endsOn;
  }
  if (!name) back("invalid", `p-${id}`);
  const r = await guardedUpdate(id, str(formData, "expected"), values);
  back(r === "ok" ? "period-saved" : r, `p-${id}`);
}

export async function setArchived(formData: FormData) {
  const id = str(formData, "id");
  if (!UUID.test(id)) back("invalid");
  const archive = str(formData, "archive") === "yes";
  const r = await guardedUpdate(id, str(formData, "expected"), { archived_at: archive ? new Date().toISOString() : null });
  back(r === "ok" ? (archive ? "period-archived" : "period-restored") : r, `p-${id}`);
}
