"use server";

import { redirect } from "next/navigation";
import { getAccess, ProcedureError } from "@/lib/data/client";
import { getDb } from "@mc/db";
import { and } from "@prisma/orm-postgres/orm-client";
import { errorCode } from "@mc/portal-core/admin/messages";
import { yearPeriod } from "@mc/portal-core/admin/periods-format";
import { UUID } from "@mc/portal-core/validation";

// Task 2.1 actions. The database checks every rule again; these only shape the request.

const DATE = /^\d{4}-\d{2}-\d{2}$/;
const str = (f: FormData, k: string) => String(f.get(k) ?? "").trim();

function asPgError(error: unknown): Parameters<typeof errorCode>[0] {
  if (error instanceof ProcedureError) return error;
  if (error instanceof Error) return { message: error.message };
  return { message: "failed" };
}

// A duplicate here is a second calendar or fiscal year for the same year.
const code = (error: Parameters<typeof errorCode>[0]) => {
  const c = errorCode(error);
  return c === "duplicate" ? "period-year-exists" : c;
};

function back(msg: string, anchor = "periods"): never {
  redirect(`/periods?msg=${msg}#${anchor}`);
}

async function actorTenantId() {
  const access = await getAccess();
  if (!access?.person_id) return null;
  const membership = await getDb()
    .orm.platform.TenantMembership.where((row) => and(row.userId.eq(access.person_id), row.isActive.eq(true)))
    .first();
  return membership?.tenantId ?? null;
}

export async function addYear(formData: FormData) {
  const kind = str(formData, "kind");
  const year = Number(str(formData, "year"));
  if ((kind !== "calendar_year" && kind !== "fiscal_year") || !Number.isInteger(year) || year < 2000 || year > 2100) {
    back("invalid", "add-year");
  }
  const access = await getAccess();
  const tenantId = await actorTenantId();
  if (!access?.person_id || !tenantId) back("not-allowed", "add-year");
  const dates = yearPeriod(kind, year);
  try {
    await getDb().orm.platform.ReportingPeriod.create({
      tenantId,
      kind,
      name: dates.name,
      startsOn: dates.starts_on,
      endsOn: dates.ends_on,
      createdById: access.person_id,
    } as never);
    back("period-added", "periods");
  } catch (error) {
    back(code(asPgError(error)), "add-year");
  }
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
  const access = await getAccess();
  const organization = await getDb().orm.platform.Organization.where((row) => row.id.eq(org)).first();
  if (!access?.person_id || !organization) back("not-allowed", "add-period");
  try {
    await getDb().orm.platform.ReportingPeriod.create({
      tenantId: organization.tenantId,
      kind,
      organizationId: org,
      name,
      startsOn,
      endsOn,
      createdById: access.person_id,
    } as never);
    back("period-added", "periods");
  } catch (error) {
    back(code(asPgError(error)), "add-period");
  }
}

// Updates one period only if it is still at the version the page loaded. Zero rows is a conflict
// (someone else saved first) or not allowed, never success.
async function guardedUpdate(id: string, expected: string, values: Record<string, unknown>): Promise<string> {
  try {
    const current = await getDb().orm.platform.ReportingPeriod.where((row) => row.id.eq(id)).first();
    if (!current) return "not-allowed";
    if (new Date(current.updatedAt).getTime() !== new Date(expected).getTime()) return "conflict";
    const saved = await getDb().orm.platform.ReportingPeriod.where((row) => row.id.eq(id)).update(values as never);
    return saved ? "ok" : "not-allowed";
  } catch (error) {
    return code(asPgError(error));
  }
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
    values.startsOn = startsOn;
    values.endsOn = endsOn;
  }
  if (!name) back("invalid", `p-${id}`);
  const r = await guardedUpdate(id, str(formData, "expected"), values);
  back(r === "ok" ? "period-saved" : r, `p-${id}`);
}

export async function setArchived(formData: FormData) {
  const id = str(formData, "id");
  if (!UUID.test(id)) back("invalid");
  const archive = str(formData, "archive") === "yes";
  const r = await guardedUpdate(id, str(formData, "expected"), { archivedAt: archive ? new Date() : null });
  back(r === "ok" ? (archive ? "period-archived" : "period-restored") : r, `p-${id}`);
}
