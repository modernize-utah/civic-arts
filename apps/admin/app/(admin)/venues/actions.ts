"use server";

import { redirect } from "next/navigation";
import { getAccess, ProcedureError } from "@/lib/data/client";
import { getDb } from "@mc/db";
import { and } from "@prisma/orm-postgres/orm-client";
import { errorCode } from "@mc/portal-core/admin/messages";
import { checkSetup } from "@mc/portal-core/reporting/items-format";
import { UUID } from "@mc/portal-core/validation";

// Task 2.4: the venue list. Administrators only; row-level security refuses everyone else as well.

const str = (f: FormData, k: string) => String(f.get(k) ?? "").trim();
const opt = (f: FormData, k: string) => str(f, k) || null;

function asPgError(error: unknown): Parameters<typeof errorCode>[0] {
  if (error instanceof ProcedureError) return error;
  if (error instanceof Error) return { message: error.message };
  return { message: "failed" };
}

function back(msg: string, anchor = "venues"): never {
  redirect(`/venues?msg=${msg}#${anchor}`);
}

const code = (error: Parameters<typeof errorCode>[0]) => {
  const c = errorCode(error);
  return c === "duplicate" ? "venue-name-exists" : c;
};

async function actorTenantId() {
  const access = await getAccess();
  if (!access?.person_id) return null;
  const membership = await getDb()
    .orm.platform.TenantMembership.where((row) => and(row.userId.eq(access.person_id), row.isActive.eq(true)))
    .first();
  return membership?.tenantId ?? null;
}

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
  const access = await getAccess();
  const tenantId = await actorTenantId();
  if (!access?.person_id || !tenantId) back("not-allowed", "add-venue");
  try {
    await getDb().orm.platform.Venue.create({
      tenantId,
      ...v,
      createdById: access.person_id,
    } as never);
    back("venue-added", "venues");
  } catch (error) {
    back(code(asPgError(error)), "add-venue");
  }
}

// Saves only if the venue is still as the page loaded it; otherwise it is a conflict, never a silent overwrite.
export async function saveVenue(formData: FormData) {
  const id = str(formData, "id");
  const expected = str(formData, "updated_at");
  const v = fields(formData);
  if (!UUID.test(id) || !v) back("invalid");
  try {
    const current = await getDb().orm.platform.Venue.where((row) => row.id.eq(id)).first();
    if (!current) back("conflict");
    if (new Date(current.updatedAt).getTime() !== new Date(expected).getTime()) back("conflict");
    const saved = await getDb().orm.platform.Venue.where((row) => row.id.eq(id)).update(v as never);
    back(saved ? "venue-saved" : "conflict");
  } catch (error) {
    back(code(asPgError(error)));
  }
}

export async function setVenueRetired(formData: FormData) {
  const id = str(formData, "id");
  const retire = str(formData, "retire") === "true";
  if (!UUID.test(id)) back("invalid");
  try {
    const saved = await getDb()
      .orm.platform.Venue.where((row) => row.id.eq(id))
      .update({ retiredAt: retire ? new Date() : null });
    back(saved ? (retire ? "venue-retired" : "venue-restored") : "not-allowed");
  } catch (error) {
    back(code(asPgError(error)));
  }
}

// Task 2.4c (docs/tasks/task-2-4c-criteria.md): setups at a venue. Administrators only, enforced by row-level security.

const setupCode = (error: Parameters<typeof errorCode>[0]) => {
  const c = errorCode(error);
  return c === "duplicate" ? "setup-name-exists" : c;
};

// Criterion 3: at most one usual setup per venue. Clear the others first, then mark this one.
async function makeUsual(venue: string, setup: string) {
  const usual = await getDb()
    .orm.platform.VenueSetup.where((row) => and(row.venueId.eq(venue), row.isUsual.eq(true)))
    .all();
  for (const row of usual) {
    if (row.id === setup) continue;
    await getDb().orm.platform.VenueSetup.where((r) => r.id.eq(row.id)).update({ isUsual: false });
  }
  const target = await getDb().orm.platform.VenueSetup.where((row) => row.id.eq(setup)).first();
  if (target && !target.retiredAt) {
    await getDb().orm.platform.VenueSetup.where((row) => row.id.eq(setup)).update({ isUsual: true });
  }
}

export async function addSetup(formData: FormData) {
  const venue = str(formData, "venue_id");
  const check = checkSetup(formData.get("name"), formData.get("capacity"), formData.get("notes"));
  const anchor = UUID.test(venue) ? `venue-${venue}` : "venues";
  if (!UUID.test(venue)) back("invalid");
  if (!check.ok) back(check.msg, anchor);
  const access = await getAccess();
  const venueRow = await getDb().orm.platform.Venue.where((row) => row.id.eq(venue)).first();
  if (!access?.person_id || !venueRow) back("not-allowed", anchor);
  try {
    const created = await getDb().orm.platform.VenueSetup.create({
      tenantId: venueRow.tenantId,
      venueId: venue,
      name: check.name,
      capacity: check.capacity,
      notes: check.notes,
      createdById: access.person_id,
    } as never);
    if (str(formData, "is_usual") === "on") await makeUsual(venue, created.id);
    back("setup-added", anchor);
  } catch (error) {
    back(setupCode(asPgError(error)), anchor);
  }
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
  const usual = str(formData, "is_usual") === "on";
  try {
    const current = await getDb().orm.platform.VenueSetup.where((row) => row.id.eq(id)).first();
    if (!current) back("conflict", anchor);
    if (new Date(current.updatedAt).getTime() !== new Date(expected).getTime()) back("conflict", anchor);
    const saved = await getDb()
      .orm.platform.VenueSetup.where((row) => row.id.eq(id))
      .update({
        name: check.name,
        capacity: check.capacity,
        notes: check.notes,
        ...(usual ? {} : { isUsual: false }),
      } as never);
    if (!saved) back("conflict", anchor);
    if (usual && !saved.retiredAt) await makeUsual(venue, id);
    back("setup-saved", anchor);
  } catch (error) {
    back(setupCode(asPgError(error)), anchor);
  }
}

// Criterion 2: retired, never deleted. A retired setup is not the usual one.
export async function setSetupRetired(formData: FormData) {
  const id = str(formData, "id");
  const venue = str(formData, "venue_id");
  const retire = str(formData, "retire") === "true";
  if (!UUID.test(id) || !UUID.test(venue)) back("invalid");
  try {
    const saved = await getDb()
      .orm.platform.VenueSetup.where((row) => row.id.eq(id))
      .update(retire ? { retiredAt: new Date(), isUsual: false } : { retiredAt: null });
    back(saved ? (retire ? "setup-retired" : "setup-restored") : "not-allowed", `venue-${venue}`);
  } catch (error) {
    back(setupCode(asPgError(error)), `venue-${venue}`);
  }
}
