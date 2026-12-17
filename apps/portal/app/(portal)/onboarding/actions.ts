"use server";

import { redirect } from "next/navigation";
import { callProcedure, currentActorId, getAccess, ProcedureError } from "@/lib/data/client";
import { getDb } from "@mc/db";
import { and } from "@prisma/orm-postgres/orm-client";
import { errorCode } from "@mc/portal-core/admin/messages";
import { adminPath } from "@/lib/origins";
import { UUID } from "@mc/portal-core/validation";

// Task 5b actions. Every one is checked again by the database; the screens only hide what will be refused.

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

function asPgError(error: unknown): Parameters<typeof errorCode>[0] {
  if (error instanceof ProcedureError) return error;
  if (error instanceof Error) return { message: error.message };
  return { message: "failed" };
}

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

async function actorTenantId() {
  const access = await getAccess();
  if (!access?.person_id) return null;
  const membership = await getDb()
    .orm.platform.TenantMembership.where((row) => and(row.userId.eq(access.person_id), row.isActive.eq(true)))
    .first();
  return membership?.tenantId ?? null;
}

type GuardTable = "person_positions" | "onboarding_items" | "positions";

// Updates one row only if it is still at the version the editor loaded. Zero rows is a conflict
// (someone else saved first) or not allowed, never success.
async function guardedUpdate(
  table: GuardTable,
  id: string,
  expected: string,
  values: Record<string, unknown>,
): Promise<string> {
  const db = getDb();
  try {
    if (table === "person_positions") {
      const current = await db.orm.portal.PersonPosition.where((row) => row.id.eq(id)).first();
      if (!current) return "not-allowed";
      if (new Date(current.updatedAt).getTime() !== new Date(expected).getTime()) return "conflict";
      const saved = await db.orm.portal.PersonPosition.where((row) => row.id.eq(id)).update(values as never);
      return saved ? "ok" : "not-allowed";
    }
    if (table === "onboarding_items") {
      const current = await db.orm.portal.OnboardingItem.where((row) => row.id.eq(id)).first();
      if (!current) return "not-allowed";
      if (new Date(current.updatedAt).getTime() !== new Date(expected).getTime()) return "conflict";
      const saved = await db.orm.portal.OnboardingItem.where((row) => row.id.eq(id)).update(values as never);
      return saved ? "ok" : "not-allowed";
    }
    const current = await db.orm.portal.Position.where((row) => row.id.eq(id)).first();
    if (!current) return "not-allowed";
    if (new Date(current.updatedAt).getTime() !== new Date(expected).getTime()) return "conflict";
    const saved = await db.orm.portal.Position.where((row) => row.id.eq(id)).update(values as never);
    return saved ? "ok" : "not-allowed";
  } catch (error) {
    return code(asPgError(error));
  }
}

// Positions on the Person page ------------------------------------------------

export async function addPosition(formData: FormData) {
  const personId = uuid(formData, "person_id");
  const org = uuid(formData, "organization_id");
  const position = uuid(formData, "position_id");
  if (!personId) redirect(adminPath("/people"));
  if (!org || !position) toPerson(personId, "invalid", "positions");
  const access = await getAccess();
  const organization = await getDb().orm.platform.Organization.where((row) => row.id.eq(org)).first();
  if (!organization || !access?.person_id) toPerson(personId, "not-allowed", "positions");
  try {
    await getDb().orm.portal.PersonPosition.create({
      tenantId: organization.tenantId,
      userId: personId,
      organizationId: org,
      positionId: position,
      startsOn: day(formData, "starts_on") ?? undefined,
      createdById: access.person_id,
    } as never);
    toPerson(personId, "position-added", "positions");
  } catch (error) {
    toPerson(personId, code(asPgError(error)), "positions");
  }
}

export async function endPosition(formData: FormData) {
  const personId = uuid(formData, "person_id");
  const id = uuid(formData, "id");
  const endsOn = day(formData, "ends_on");
  if (!personId || !id) redirect(adminPath("/people"));
  if (!endsOn) toPerson(personId, "invalid", "positions");
  const r = await guardedUpdate("person_positions", id, str(formData, "expected"), { endsOn });
  toPerson(personId, r === "ok" ? "position-ended" : r, "positions");
}

// A person's checklist -----------------------------------------------------------

export async function addGroup(formData: FormData) {
  const personId = uuid(formData, "person_id");
  const group = uuid(formData, "group_id");
  const org = uuid(formData, "organization_id");
  if (!personId) redirect(adminPath("/people"));
  if (!group || !org) toPerson(personId, "invalid");
  try {
    await callProcedure(await currentActorId(), "assign_onboarding_group", { p_person: personId, p_group: group, p_organization: org });
    toPerson(personId, "group-added");
  } catch (error) {
    toPerson(personId, code(asPgError(error)));
  }
}

export async function removeGroup(formData: FormData) {
  const personId = uuid(formData, "person_id");
  const id = uuid(formData, "id");
  if (!personId || !id) redirect(adminPath("/people"));
  try {
    await callProcedure(await currentActorId(), "remove_onboarding_group", { p_assignment: id });
    toPerson(personId, "group-removed");
  } catch (error) {
    toPerson(personId, code(asPgError(error)));
  }
}

export async function markDone(formData: FormData) {
  const personId = uuid(formData, "person_id");
  const item = uuid(formData, "item_id");
  if (!personId) redirect(adminPath("/people"));
  if (!item) toPerson(personId, "invalid");
  const raw = str(formData, "done_on");
  if (raw && !DATE.test(raw)) toPerson(personId, "invalid");
  try {
    await callProcedure(await currentActorId(), "mark_onboarding_done", { p_person: personId, p_item: item, p_done_on: raw || null });
    toPerson(personId, "item-done");
  } catch (error) {
    toPerson(personId, code(asPgError(error)));
  }
}

export async function undoDone(formData: FormData) {
  const personId = uuid(formData, "person_id");
  const id = uuid(formData, "completion_id");
  if (!personId || !id) redirect(adminPath("/people"));
  try {
    await callProcedure(await currentActorId(), "undo_onboarding", { p_completion: id });
    toPerson(personId, "item-undone");
  } catch (error) {
    toPerson(personId, code(asPgError(error)));
  }
}

export async function addItem(formData: FormData) {
  const personId = uuid(formData, "person_id");
  const item = uuid(formData, "item_id");
  if (!personId) redirect(adminPath("/people"));
  if (!item) toPerson(personId, "invalid");
  const access = await getAccess();
  const tenantId = await actorTenantId();
  if (!access?.person_id || !tenantId) toPerson(personId, "not-allowed");
  try {
    await getDb().orm.portal.PersonOnboardingItem.create({
      tenantId,
      userId: personId,
      itemId: item,
      addedById: access.person_id,
    });
    toPerson(personId, "item-added");
  } catch (error) {
    toPerson(personId, code(asPgError(error)));
  }
}

export async function removeItem(formData: FormData) {
  const personId = uuid(formData, "person_id");
  const item = uuid(formData, "item_id");
  if (!personId || !item) redirect(adminPath("/people"));
  try {
    const rows = await getDb()
      .orm.portal.PersonOnboardingItem.where((row) => and(row.userId.eq(personId), row.itemId.eq(item)))
      .all();
    if (rows.length !== 1) toPerson(personId, "not-allowed");
    await getDb().orm.portal.PersonOnboardingItem.where((row) => row.id.eq(rows[0].id)).delete();
    toPerson(personId, "item-removed");
  } catch (error) {
    toPerson(personId, code(asPgError(error)));
  }
}

// Items, groups, and positions (setup page) -----------------------------------------

export async function saveItem(formData: FormData) {
  const id = uuid(formData, "id");
  const name = str(formData, "name");
  if (!name) toSetup("invalid", "items");
  const values = { name, everyYear: on(formData, "every_year"), active: id ? on(formData, "active") : true };
  if (id) {
    const r = await guardedUpdate("onboarding_items", id, str(formData, "expected"), values);
    toSetup(r === "ok" ? "items-saved" : r, "items");
  }
  const tenantId = await actorTenantId();
  if (!tenantId) toSetup("not-allowed", "items");
  try {
    await getDb().orm.portal.OnboardingItem.create({ tenantId, ...values });
    toSetup("items-saved", "items");
  } catch (error) {
    toSetup(code(asPgError(error)), "items");
  }
}

export async function saveGroup(formData: FormData) {
  const id = uuid(formData, "id");
  const name = str(formData, "name");
  const items = formData.getAll("item").map(String).filter((v) => UUID.test(v));
  if (!name) toSetup("invalid", "groups");
  try {
    await callProcedure(await currentActorId(), "save_onboarding_group", {
      p_group: id,
      p_name: name,
      p_chair_visible: on(formData, "chair_visible"),
      p_active: id ? on(formData, "active") : true,
      p_items: items,
      p_expected: str(formData, "expected") || null,
    });
    toSetup("group-saved", "groups");
  } catch (error) {
    toSetup(code(asPgError(error)), "groups");
  }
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
  const tenantId = await actorTenantId();
  if (!tenantId) toSetup("not-allowed", "positions");
  try {
    await getDb().orm.portal.Position.create({ tenantId, ...values });
    toSetup("positions-saved", "positions");
  } catch (error) {
    toSetup(code(asPgError(error)), "positions");
  }
}
