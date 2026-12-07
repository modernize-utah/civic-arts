"use server";

import { redirect } from "next/navigation";
import { createClient } from "@/lib/data/client";
import { errorCode } from "@/lib/admin/messages";
import { normalizeEmail } from "@/lib/auth/session";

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

function back(personId: string, msg: string): never {
  redirect(`/people/${personId}?msg=${msg}`);
}

// Updates one row only if it is still at the version the editor loaded. Zero rows changed is
// reported as a conflict (someone else saved) or as not allowed, never as success.
async function guardedUpdate(
  table: "people" | "memberships",
  id: string,
  expected: string,
  values: Record<string, unknown>,
): Promise<string> {
  const db = await createClient();
  const { data, error } = await db.from(table).update(values).eq("id", id).eq("updated_at", expected).select("id");
  if (error) return errorCode(error);
  if (data && data.length === 1) return "ok";
  const { data: current } = await db.from(table).select("updated_at").eq("id", id).maybeSingle();
  if (current && new Date(current.updated_at).getTime() !== new Date(expected).getTime()) return "conflict";
  return "not-allowed";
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

  const db = await createClient();
  const { data, error } = await db.rpc("register_person", {
    p_display_name: name,
    p_email: email,
    p_city: str(formData, "city_of_residence"),
    p_can_sign_in: formData.get("can_sign_in") === "on",
    p_organization: org,
    p_role: role,
    p_starts_on: day(formData, "starts_on"),
    p_is_sample: formData.get("is_sample") === "on",
  });

  if (error) {
    const code = errorCode(error);
    if (code === "duplicate") {
      const { data: existing } = await db.from("people").select("id, display_name").eq("email", email).maybeSingle();
      return { msg: "duplicate", existing: existing ? { id: existing.id, name: existing.display_name } : undefined, values };
    }
    return { msg: code, values };
  }
  redirect(`/people/${data}?msg=registered`);
}

export async function updateDetails(formData: FormData) {
  const id = uuid(formData, "id");
  const name = str(formData, "display_name");
  if (!id) redirect("/people");
  if (!name) back(id, "invalid");
  const r = await guardedUpdate("people", id, str(formData, "expected"), {
    display_name: name,
    city_of_residence: str(formData, "city_of_residence") || null,
  });
  back(id, r === "ok" ? "saved" : r);
}

// Contact details (phone, mailing address, other email): the person or an administrator. The database decides.
export async function saveContactDetails(formData: FormData) {
  const id = uuid(formData, "person_id");
  if (!id) redirect("/people");
  const db = await createClient();
  const { error } = await db.rpc("set_contact_details", {
    p_person: id,
    p_phone: str(formData, "phone"),
    p_mailing_address: str(formData, "mailing_address"),
    p_other_email: str(formData, "other_email"),
    p_expected: str(formData, "expected") || null,
  });
  redirect(`/people/${id}?msg=${error ? errorCode(error) : "contact-saved"}#contact`);
}

export async function addMembership(formData: FormData) {
  const personId = uuid(formData, "person_id");
  const org = uuid(formData, "organization_id");
  const role = uuid(formData, "role_id");
  if (!personId) redirect("/people");
  if (!org || !role) back(personId, "invalid");
  const db = await createClient();
  const { data: me } = await db.rpc("my_access");
  const { error } = await db.from("memberships").insert({
    person_id: personId,
    organization_id: org,
    role_id: role,
    starts_on: day(formData, "starts_on") ?? undefined,
    created_by: me?.person_id,
  });
  back(personId, error ? errorCode(error) : "membership-added");
}

export async function endMembership(formData: FormData) {
  const personId = uuid(formData, "person_id");
  const id = uuid(formData, "membership_id");
  const endsOn = day(formData, "ends_on");
  if (!personId || !id) redirect("/people");
  if (!endsOn) back(personId, "invalid");
  const r = await guardedUpdate("memberships", id, str(formData, "expected"), { ends_on: endsOn });
  back(personId, r === "ok" ? "membership-ended" : r);
}

export async function suspendMembership(formData: FormData) {
  const personId = uuid(formData, "person_id");
  const id = uuid(formData, "membership_id");
  if (!personId || !id) redirect("/people");
  const r = await guardedUpdate("memberships", id, str(formData, "expected"), {
    suspended_at: new Date().toISOString(),
    suspension_reason: str(formData, "reason") || null,
  });
  back(personId, r === "ok" ? "suspended" : r);
}

export async function reactivateMembership(formData: FormData) {
  const personId = uuid(formData, "person_id");
  const id = uuid(formData, "membership_id");
  if (!personId || !id) redirect("/people");
  const r = await guardedUpdate("memberships", id, str(formData, "expected"), {
    suspended_at: null,
    suspension_reason: null,
  });
  back(personId, r === "ok" ? "reactivated" : r);
}

export async function grantAccess(formData: FormData) {
  const personId = uuid(formData, "person_id");
  if (!personId) redirect("/people");
  const db = await createClient();
  const { data: person } = await db.from("people").select("email").eq("id", personId).maybeSingle();
  if (!person) back(personId, "not-allowed");
  const { data: me } = await db.rpc("my_access");
  const { error } = await db
    .from("allowed_emails")
    .insert({ email: person.email, person_id: personId, registered_by: me?.person_id });
  back(personId, error ? errorCode(error) : "access-granted");
}

export async function setAccess(formData: FormData) {
  const personId = uuid(formData, "person_id");
  const action = str(formData, "action");
  if (!personId || (action !== "revoke" && action !== "restore")) redirect("/people");
  const db = await createClient();
  const { data, error } = await db
    .from("allowed_emails")
    .update({ revoked_at: action === "revoke" ? new Date().toISOString() : null })
    .eq("person_id", personId)
    .select("email");
  if (error) back(personId, errorCode(error));
  if (!data || data.length === 0) back(personId, "not-allowed");
  back(personId, action === "revoke" ? "access-revoked" : "access-restored");
}

export async function bulkAssign(formData: FormData) {
  const ids = formData.getAll("person_id").map(String).filter((v) => UUID.test(v));
  const org = uuid(formData, "organization_id");
  const role = uuid(formData, "role_id");
  const back = `/people/bulk?${ids.map((i) => `id=${i}`).join("&")}`;
  if (ids.length === 0) redirect("/people?msg=invalid");
  if (!org || !role) redirect(`${back}&msg=invalid`);
  const db = await createClient();
  const { data, error } = await db.rpc("bulk_assign", {
    p_people: ids,
    p_organization: org,
    p_role: role,
    p_starts_on: day(formData, "starts_on"),
  });
  if (error) redirect(`${back}&msg=${errorCode(error)}`);
  const result = data as { added: string[]; skipped: string[] };
  // Ids only in the address bar, never names or emails.
  redirect(`/people?msg=bulk&added=${result.added.length}&skipped=${result.skipped.join(",")}`);
}
