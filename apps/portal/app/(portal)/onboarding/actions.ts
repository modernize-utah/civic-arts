"use server";

import { redirect } from "next/navigation";
import { createClient } from "@/lib/data/client";
import { errorCode } from "@/lib/admin/messages";
import { adminPath } from "@/lib/origins";

// Task 5b actions. Every one is checked again by the database; the screens only hide what will be refused.

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const DATE = /^\d{4}-\d{2}-\d{2}$/;

const str = (f: FormData, k: string) => String(f.get(k) ?? "").trim();
const uuid = (f: FormData, k: string) => {
  const v = str(f, k);
  return UUID.test(v) ? v : null;
};
const day = (f: FormData, k: string) => {
  const v = str(f, k);
  return DATE.test(v) ? v : null;
};
const on = (f: FormData, k: string) => f.get(k) === "on";

// A duplicate here means "already on the list", not a duplicate email.
const code = (error: Parameters<typeof errorCode>[0]) => {
  const c = errorCode(error);
  return c === "duplicate" ? "already-there" : c;
};

function toPerson(personId: string, msg: string, section = "onboarding"): never {
  redirect(adminPath(`/people/${personId}?msg=${msg}#${section}`));
}
function toSetup(msg: string, section: string): never {
  redirect(`/onboarding/setup?msg=${msg}#${section}`);
}

// Updates one row only if it is still at the version the editor loaded. Zero rows is a conflict
// (someone else saved first) or not allowed, never success.
async function guardedUpdate(
  table: "person_positions" | "onboarding_items" | "positions",
  id: string,
  expected: string,
  values: Record<string, unknown>,
): Promise<string> {
  const db = await createClient();
  const { data, error } = await db.from(table).update(values).eq("id", id).eq("updated_at", expected).select("id");
  if (error) return code(error);
  if (data && data.length === 1) return "ok";
  const { data: current } = await db.from(table).select("updated_at").eq("id", id).maybeSingle();
  if (current && new Date(current.updated_at).getTime() !== new Date(expected).getTime()) return "conflict";
  return "not-allowed";
}

// Positions on the Person page ------------------------------------------------

export async function addPosition(formData: FormData) {
  const personId = uuid(formData, "person_id");
  const org = uuid(formData, "organization_id");
  const position = uuid(formData, "position_id");
  if (!personId) redirect(adminPath("/people"));
  if (!org || !position) toPerson(personId, "invalid", "positions");
  const db = await createClient();
  const { data: me } = await db.rpc("my_access");
  const { error } = await db.from("person_positions").insert({
    person_id: personId,
    organization_id: org,
    position_id: position,
    starts_on: day(formData, "starts_on") ?? undefined,
    created_by: me?.person_id,
  });
  toPerson(personId, error ? code(error) : "position-added", "positions");
}

export async function endPosition(formData: FormData) {
  const personId = uuid(formData, "person_id");
  const id = uuid(formData, "id");
  const endsOn = day(formData, "ends_on");
  if (!personId || !id) redirect(adminPath("/people"));
  if (!endsOn) toPerson(personId, "invalid", "positions");
  const r = await guardedUpdate("person_positions", id, str(formData, "expected"), { ends_on: endsOn });
  toPerson(personId, r === "ok" ? "position-ended" : r, "positions");
}

// A person's checklist -----------------------------------------------------------

export async function addGroup(formData: FormData) {
  const personId = uuid(formData, "person_id");
  const group = uuid(formData, "group_id");
  const org = uuid(formData, "organization_id");
  if (!personId) redirect(adminPath("/people"));
  if (!group || !org) toPerson(personId, "invalid");
  const db = await createClient();
  const { error } = await db.rpc("assign_onboarding_group", { p_person: personId, p_group: group, p_organization: org });
  toPerson(personId, error ? code(error) : "group-added");
}

export async function removeGroup(formData: FormData) {
  const personId = uuid(formData, "person_id");
  const id = uuid(formData, "id");
  if (!personId || !id) redirect(adminPath("/people"));
  const db = await createClient();
  const { error } = await db.rpc("remove_onboarding_group", { p_assignment: id });
  toPerson(personId, error ? code(error) : "group-removed");
}

export async function markDone(formData: FormData) {
  const personId = uuid(formData, "person_id");
  const item = uuid(formData, "item_id");
  if (!personId) redirect(adminPath("/people"));
  if (!item) toPerson(personId, "invalid");
  const raw = str(formData, "done_on");
  if (raw && !DATE.test(raw)) toPerson(personId, "invalid");
  const db = await createClient();
  const { error } = await db.rpc("mark_onboarding_done", { p_person: personId, p_item: item, p_done_on: raw || null });
  toPerson(personId, error ? code(error) : "item-done");
}

export async function undoDone(formData: FormData) {
  const personId = uuid(formData, "person_id");
  const id = uuid(formData, "completion_id");
  if (!personId || !id) redirect(adminPath("/people"));
  const db = await createClient();
  const { error } = await db.rpc("undo_onboarding", { p_completion: id });
  toPerson(personId, error ? code(error) : "item-undone");
}

export async function addItem(formData: FormData) {
  const personId = uuid(formData, "person_id");
  const item = uuid(formData, "item_id");
  if (!personId) redirect(adminPath("/people"));
  if (!item) toPerson(personId, "invalid");
  const db = await createClient();
  const { data: me } = await db.rpc("my_access");
  const { error } = await db.from("person_onboarding_items").insert({ person_id: personId, item_id: item, added_by: me?.person_id });
  toPerson(personId, error ? code(error) : "item-added");
}

export async function removeItem(formData: FormData) {
  const personId = uuid(formData, "person_id");
  const item = uuid(formData, "item_id");
  if (!personId || !item) redirect(adminPath("/people"));
  const db = await createClient();
  const { data, error } = await db
    .from("person_onboarding_items")
    .delete()
    .eq("person_id", personId)
    .eq("item_id", item)
    .select("id");
  if (error) toPerson(personId, code(error));
  toPerson(personId, data && data.length === 1 ? "item-removed" : "not-allowed");
}

// Items, groups, and positions (setup page) -----------------------------------------

export async function saveItem(formData: FormData) {
  const id = uuid(formData, "id");
  const name = str(formData, "name");
  if (!name) toSetup("invalid", "items");
  const values = { name, every_year: on(formData, "every_year"), active: id ? on(formData, "active") : true };
  if (id) {
    const r = await guardedUpdate("onboarding_items", id, str(formData, "expected"), values);
    toSetup(r === "ok" ? "items-saved" : r, "items");
  }
  const db = await createClient();
  const { error } = await db.from("onboarding_items").insert(values);
  toSetup(error ? code(error) : "items-saved", "items");
}

export async function saveGroup(formData: FormData) {
  const id = uuid(formData, "id");
  const name = str(formData, "name");
  const items = formData.getAll("item").map(String).filter((v) => UUID.test(v));
  if (!name) toSetup("invalid", "groups");
  const db = await createClient();
  const { error } = await db.rpc("save_onboarding_group", {
    p_group: id,
    p_name: name,
    p_chair_visible: on(formData, "chair_visible"),
    p_active: id ? on(formData, "active") : true,
    p_items: items,
    p_expected: str(formData, "expected") || null,
  });
  toSetup(error ? code(error) : "group-saved", "groups");
}

export async function savePosition(formData: FormData) {
  const id = uuid(formData, "id");
  const name = str(formData, "name");
  if (!name) toSetup("invalid", "positions");
  const values = { name, active: id ? on(formData, "active") : true };
  if (id) {
    const r = await guardedUpdate("positions", id, str(formData, "expected"), values);
    toSetup(r === "ok" ? "positions-saved" : r, "positions");
  }
  const db = await createClient();
  const { error } = await db.from("positions").insert(values);
  toSetup(error ? code(error) : "positions-saved", "positions");
}
