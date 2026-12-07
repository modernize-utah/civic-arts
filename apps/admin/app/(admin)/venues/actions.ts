"use server";

import { redirect } from "next/navigation";
import { createClient } from "@/lib/data/client";
import { errorCode } from "@/lib/admin/messages";
import { checkSetup } from "@/lib/reporting/items-format";

// Task 2.4: the venue list. Administrators only; row-level security refuses everyone else as well.

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const str = (f: FormData, k: string) => String(f.get(k) ?? "").trim();
const opt = (f: FormData, k: string) => str(f, k) || null;

function back(msg: string, anchor = "venues"): never {
  redirect(`/venues?msg=${msg}#${anchor}`);
}

const code = (error: Parameters<typeof errorCode>[0]) => {
  const c = errorCode(error);
  return c === "duplicate" ? "venue-name-exists" : c;
};

function fields(f: FormData) {
  const cap = str(f, "capacity");
  const capacity = cap === "" ? null : Number(cap);
  const zip = opt(f, "zip");
  if (!str(f, "name") || (capacity !== null && (!Number.isInteger(capacity) || capacity < 0)) || (zip && !/^\d{5}(-\d{4})?$/.test(zip))) {
    return null;
  }
  return { name: str(f, "name"), street: opt(f, "street"), city: opt(f, "city"), zip, county: opt(f, "county"), capacity };
}

export async function addVenue(formData: FormData) {
  const v = fields(formData);
  if (!v) back("invalid", "add-venue");
  const db = await createClient();
  const { data: me } = await db.rpc("my_access");
  const { error } = await db.from("venues").insert({ ...v, created_by: me?.person_id });
  back(error ? code(error) : "venue-added", error ? "add-venue" : "venues");
}

// Saves only if the venue is still as the page loaded it; otherwise it is a conflict, never a silent overwrite.
export async function saveVenue(formData: FormData) {
  const id = str(formData, "id");
  const expected = str(formData, "updated_at");
  const v = fields(formData);
  if (!UUID.test(id) || !v) back("invalid");
  const db = await createClient();
  const { data, error } = await db.from("venues").update(v).eq("id", id).eq("updated_at", expected).select("id");
  if (error) back(code(error));
  back(data && data.length === 1 ? "venue-saved" : "conflict");
}

export async function setVenueRetired(formData: FormData) {
  const id = str(formData, "id");
  const retire = str(formData, "retire") === "true";
  if (!UUID.test(id)) back("invalid");
  const db = await createClient();
  const { data, error } = await db
    .from("venues")
    .update({ retired_at: retire ? new Date().toISOString() : null })
    .eq("id", id)
    .select("id");
  if (error) back(code(error));
  back(data && data.length === 1 ? (retire ? "venue-retired" : "venue-restored") : "not-allowed");
}

// Task 2.4c (docs/tasks/task-2-4c-criteria.md): setups at a venue. Administrators only, enforced by row-level security.

const setupCode = (error: Parameters<typeof errorCode>[0]) => {
  const c = errorCode(error);
  return c === "duplicate" ? "setup-name-exists" : c;
};

// Criterion 3: at most one usual setup per venue. Clear the others first, then mark this one.
async function makeUsual(db: Awaited<ReturnType<typeof createClient>>, venue: string, setup: string) {
  const cleared = await db.from("venue_setups").update({ is_usual: false }).eq("venue_id", venue).neq("id", setup).eq("is_usual", true);
  if (cleared.error) return cleared.error;
  const { error } = await db.from("venue_setups").update({ is_usual: true }).eq("id", setup).is("retired_at", null);
  return error;
}

export async function addSetup(formData: FormData) {
  const venue = str(formData, "venue_id");
  const check = checkSetup(formData.get("name"), formData.get("capacity"), formData.get("notes"));
  const anchor = UUID.test(venue) ? `venue-${venue}` : "venues";
  if (!UUID.test(venue)) back("invalid");
  if (!check.ok) back(check.msg, anchor);
  const db = await createClient();
  const { data: me } = await db.rpc("my_access");
  const { data, error } = await db
    .from("venue_setups")
    .insert({ venue_id: venue, name: check.name, capacity: check.capacity, notes: check.notes, created_by: me?.person_id })
    .select("id")
    .single();
  if (error || !data) back(setupCode(error), anchor);
  if (str(formData, "is_usual") === "on") {
    const e = await makeUsual(db, venue, data.id);
    if (e) back(setupCode(e), anchor);
  }
  back("setup-added", anchor);
}

// Saves only if the setup is still as the page loaded it (no silent overwrite). Changing the capacity does not
// change events that already have one (criterion 6): their capacity is their own number.
export async function saveSetup(formData: FormData) {
  const id = str(formData, "id");
  const venue = str(formData, "venue_id");
  const expected = str(formData, "updated_at");
  const check = checkSetup(formData.get("name"), formData.get("capacity"), formData.get("notes"));
  if (!UUID.test(id) || !UUID.test(venue)) back("invalid");
  const anchor = `venue-${venue}`;
  if (!check.ok) back(check.msg, anchor);
  const db = await createClient();
  const usual = str(formData, "is_usual") === "on";
  const { data, error } = await db
    .from("venue_setups")
    .update({ name: check.name, capacity: check.capacity, notes: check.notes, ...(usual ? {} : { is_usual: false }) })
    .eq("id", id)
    .eq("updated_at", expected)
    .select("id, retired_at");
  if (error) back(setupCode(error), anchor);
  if (!data || data.length !== 1) back("conflict", anchor);
  if (usual && !data[0].retired_at) {
    const e = await makeUsual(db, venue, id);
    if (e) back(setupCode(e), anchor);
  }
  back("setup-saved", anchor);
}

// Criterion 2: retired, never deleted. A retired setup is not the usual one.
export async function setSetupRetired(formData: FormData) {
  const id = str(formData, "id");
  const venue = str(formData, "venue_id");
  const retire = str(formData, "retire") === "true";
  if (!UUID.test(id) || !UUID.test(venue)) back("invalid");
  const db = await createClient();
  const { data, error } = await db
    .from("venue_setups")
    .update(retire ? { retired_at: new Date().toISOString(), is_usual: false } : { retired_at: null })
    .eq("id", id)
    .select("id");
  if (error) back(setupCode(error), `venue-${venue}`);
  back(data && data.length === 1 ? (retire ? "setup-retired" : "setup-restored") : "not-allowed", `venue-${venue}`);
}
