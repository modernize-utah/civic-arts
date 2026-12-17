"use server";

import { redirect } from "next/navigation";
import { callProcedure, currentActorId, getAccess, ProcedureError } from "@/lib/data/client";
import { getDb } from "@mc/db";
import { and } from "@prisma/orm-postgres/orm-client";
import { errorCode } from "@mc/portal-core/admin/messages";
import { normalizeEmail } from "@mc/portal-core/auth/session";
import { UUID } from "@mc/portal-core/validation";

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

function asPgError(error: unknown): Parameters<typeof errorCode>[0] {
  if (error instanceof ProcedureError) return error;
  if (error instanceof Error) return { message: error.message };
  return { message: "failed" };
}

function back(personId: string, msg: string): never {
  redirect(`/people/${personId}?msg=${msg}`);
}

async function actorTenantId() {
  const access = await getAccess();
  if (!access?.person_id) return null;
  const membership = await getDb()
    .orm.platform.TenantMembership.where((row) => and(row.userId.eq(access.person_id), row.isActive.eq(true)))
    .first();
  return membership?.tenantId ?? null;
}

// Updates one row only if it is still at the version the editor loaded. Zero rows changed is
// reported as a conflict (someone else saved) or as not allowed, never as success.
async function guardedPeopleUpdate(id: string, expected: string, values: Record<string, unknown>): Promise<string> {
  try {
    const current = await getDb().orm.auth.User.where((row) => row.id.eq(id)).first();
    if (!current) return "not-allowed";
    if (new Date(current.updatedAt).getTime() !== new Date(expected).getTime()) return "conflict";
    const saved = await getDb().orm.auth.User.where((row) => row.id.eq(id)).update(values as never);
    if (typeof values.name === "string") {
      const profile = await getDb().orm.platform.UserProfile.where((row) => row.userId.eq(id)).first();
      if (profile) {
        await getDb().orm.platform.UserProfile.where((row) => row.userId.eq(id)).update({ displayName: values.name as string });
      }
    }
    return saved ? "ok" : "not-allowed";
  } catch (error) {
    return errorCode(asPgError(error));
  }
}

async function guardedMembershipUpdate(id: string, expected: string, values: Record<string, unknown>): Promise<string> {
  try {
    const current = await getDb().orm.platform.OrganizationMembership.where((row) => row.id.eq(id)).first();
    if (!current) return "not-allowed";
    if (new Date(current.updatedAt).getTime() !== new Date(expected).getTime()) return "conflict";
    const saved = await getDb().orm.platform.OrganizationMembership.where((row) => row.id.eq(id)).update(values as never);
    return saved ? "ok" : "not-allowed";
  } catch (error) {
    return errorCode(asPgError(error));
  }
}

// What the Register form needs to show again after a refusal. Values come back in the response,
// never in the address bar, so names and emails stay out of URLs and logs.
export type RegisterState = {
  msg?: string;
  existing?: { id: string; name: string };
  values?: Record<string, string>;
};

export async function registerPerson(_prev: RegisterState, formData: FormData): Promise<RegisterState> {
  const name = str(formData, "display_name");
  const email = normalizeEmail(formData.get("email"));
  const org = uuid(formData, "organization_id");
  const role = uuid(formData, "role_id");
  const values = {
    display_name: name,
    email: str(formData, "email"),
    city_of_residence: str(formData, "city_of_residence"),
    organization_id: org ?? "",
    role_id: role ?? "",
    starts_on: day(formData, "starts_on") ?? "",
    can_sign_in: formData.get("can_sign_in") === "on" ? "on" : "",
    is_sample: formData.get("is_sample") === "on" ? "on" : "",
  };
  if (!name || !email || !org || !role) return { msg: "invalid", values };

  try {
    const data = await callProcedure(await currentActorId(), "register_person", {
      p_display_name: name,
      p_email: email,
      p_city: str(formData, "city_of_residence"),
      p_can_sign_in: formData.get("can_sign_in") === "on",
      p_organization: org,
      p_role: role,
      p_starts_on: day(formData, "starts_on"),
      p_is_sample: formData.get("is_sample") === "on",
    });
    redirect(`/people/${data}?msg=registered`);
  } catch (error) {
    const err = asPgError(error);
    const code = errorCode(err);
    if (code === "duplicate") {
      const existing = await getDb().orm.auth.User.where((row) => row.email.eq(email)).first();
      return { msg: "duplicate", existing: existing ? { id: existing.id, name: existing.name } : undefined, values };
    }
    return { msg: code, values };
  }
}

export async function updateDetails(formData: FormData) {
  const id = uuid(formData, "id");
  const name = str(formData, "display_name");
  if (!id) redirect("/people");
  if (!name) back(id, "invalid");
  const r = await guardedPeopleUpdate(id, str(formData, "expected"), {
    name,
    cityOfResidence: str(formData, "city_of_residence") || null,
  });
  back(id, r === "ok" ? "saved" : r);
}

// Contact details (phone, mailing address, other email): the person or an administrator. The database decides.
export async function saveContactDetails(formData: FormData) {
  const id = uuid(formData, "person_id");
  if (!id) redirect("/people");
  try {
    await callProcedure(await currentActorId(), "set_contact_details", {
      p_person: id,
      p_phone: str(formData, "phone"),
      p_mailing_address: str(formData, "mailing_address"),
      p_other_email: str(formData, "other_email"),
      p_expected: str(formData, "expected") || null,
    });
    redirect(`/people/${id}?msg=contact-saved#contact`);
  } catch (error) {
    redirect(`/people/${id}?msg=${errorCode(asPgError(error))}#contact`);
  }
}

export async function addMembership(formData: FormData) {
  const personId = uuid(formData, "person_id");
  const org = uuid(formData, "organization_id");
  const role = uuid(formData, "role_id");
  if (!personId) redirect("/people");
  if (!org || !role) back(personId, "invalid");
  const access = await getAccess();
  const organization = await getDb().orm.platform.Organization.where((row) => row.id.eq(org)).first();
  if (!organization || !access?.person_id) back(personId, "not-allowed");
  try {
    await getDb().orm.platform.OrganizationMembership.create({
      tenantId: organization.tenantId,
      userId: personId,
      organizationId: org,
      roleId: role,
      startsOn: day(formData, "starts_on") ?? new Date().toISOString().slice(0, 10),
      createdById: access.person_id,
    } as never);
    back(personId, "membership-added");
  } catch (error) {
    back(personId, errorCode(asPgError(error)));
  }
}

export async function endMembership(formData: FormData) {
  const personId = uuid(formData, "person_id");
  const id = uuid(formData, "membership_id");
  const endsOn = day(formData, "ends_on");
  if (!personId || !id) redirect("/people");
  if (!endsOn) back(personId, "invalid");
  const r = await guardedMembershipUpdate(id, str(formData, "expected"), { endsOn });
  back(personId, r === "ok" ? "membership-ended" : r);
}

export async function suspendMembership(formData: FormData) {
  const personId = uuid(formData, "person_id");
  const id = uuid(formData, "membership_id");
  if (!personId || !id) redirect("/people");
  const r = await guardedMembershipUpdate(id, str(formData, "expected"), {
    suspendedAt: new Date(),
    suspensionReason: str(formData, "reason") || null,
  });
  back(personId, r === "ok" ? "suspended" : r);
}

export async function reactivateMembership(formData: FormData) {
  const personId = uuid(formData, "person_id");
  const id = uuid(formData, "membership_id");
  if (!personId || !id) redirect("/people");
  const r = await guardedMembershipUpdate(id, str(formData, "expected"), {
    suspendedAt: null,
    suspensionReason: null,
  });
  back(personId, r === "ok" ? "reactivated" : r);
}

export async function grantAccess(formData: FormData) {
  const personId = uuid(formData, "person_id");
  if (!personId) redirect("/people");
  const access = await getAccess();
  const tenantId = await actorTenantId();
  const person = await getDb().orm.auth.User.where((row) => row.id.eq(personId)).first();
  if (!person || !access?.person_id || !tenantId) back(personId, "not-allowed");
  try {
    await getDb().orm.platform.AllowedEmail.create({
      tenantId,
      email: String(person.email).toLowerCase(),
      userId: personId,
      registeredById: access.person_id,
    });
    back(personId, "access-granted");
  } catch (error) {
    back(personId, errorCode(asPgError(error)));
  }
}

export async function setAccess(formData: FormData) {
  const personId = uuid(formData, "person_id");
  const action = str(formData, "action");
  if (!personId || (action !== "revoke" && action !== "restore")) redirect("/people");
  try {
    const rows = await getDb().orm.platform.AllowedEmail.where((row) => row.userId.eq(personId)).all();
    if (rows.length === 0) back(personId, "not-allowed");
    for (const row of rows) {
      await getDb()
        .orm.platform.AllowedEmail.where((r) => r.id.eq(row.id))
        .update({ revokedAt: action === "revoke" ? new Date() : null });
    }
    back(personId, action === "revoke" ? "access-revoked" : "access-restored");
  } catch (error) {
    back(personId, errorCode(asPgError(error)));
  }
}

export async function bulkAssign(formData: FormData) {
  const ids = formData.getAll("person_id").map(String).filter((v) => UUID.test(v));
  const org = uuid(formData, "organization_id");
  const role = uuid(formData, "role_id");
  const backUrl = `/people/bulk?${ids.map((i) => `id=${i}`).join("&")}`;
  if (ids.length === 0) redirect("/people?msg=invalid");
  if (!org || !role) redirect(`${backUrl}&msg=invalid`);
  try {
    const data = (await callProcedure(await currentActorId(), "bulk_assign", {
      p_people: ids,
      p_organization: org,
      p_role: role,
      p_starts_on: day(formData, "starts_on"),
    })) as { added: string[]; skipped: string[] };
    // Ids only in the address bar, never names or emails.
    redirect(`/people?msg=bulk&added=${data.added.length}&skipped=${data.skipped.join(",")}`);
  } catch (error) {
    redirect(`${backUrl}&msg=${errorCode(asPgError(error))}`);
  }
}
