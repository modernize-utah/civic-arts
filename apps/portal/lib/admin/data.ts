import "server-only";
import { createClient } from "@/lib/data/client";
import type { HistoryRow, Names } from "./history";

export type MembershipView = {
  membership_id: string;
  organization_id: string;
  organization: string;
  role_id: string;
  role: string;
  starts_on: string;
  ends_on: string | null;
  suspended_at: string | null;
  suspension_reason: string | null;
  updated_at: string;
  status: "active" | "suspended" | "ended" | "upcoming";
};

export type PersonView = {
  id: string;
  display_name: string;
  email: string;
  city_of_residence: string | null;
  is_sample: boolean;
  updated_at: string;
  portal_access: "none" | "revoked" | "not_signed_in" | "active";
  memberships: MembershipView[];
};

export type Org = { id: string; name: string; short_name: string; kind: string; active: boolean };
export type Role = {
  id: string;
  name: string;
  description: string | null;
  scope: "society" | "ao";
  active: boolean;
  updated_at: string;
  permissions: string[];
};
export type Permission = { key: string; description: string };

export async function listPeople(): Promise<PersonView[]> {
  const db = await createClient();
  const { data } = await db.from("people_overview").select("*").order("display_name");
  return (data ?? []) as PersonView[];
}

export async function getPerson(id: string): Promise<PersonView | null> {
  const db = await createClient();
  const { data } = await db.from("people_overview").select("*").eq("id", id).maybeSingle();
  return (data as PersonView | null) ?? null;
}

export type ContactDetails = {
  phone: string | null;
  mailing_address: string | null;
  other_email: string | null;
  updated_at: string;
};

// Null when there are none or the viewer may not see them (the database decides).
export async function getContactDetails(personId: string): Promise<ContactDetails | null> {
  const db = await createClient();
  const { data } = await db
    .from("person_contact_details")
    .select("phone, mailing_address, other_email, updated_at")
    .eq("person_id", personId)
    .maybeSingle();
  return (data as ContactDetails | null) ?? null;
}

export async function listOrgs(): Promise<Org[]> {
  const db = await createClient();
  const { data } = await db.from("organizations").select("id, name, short_name, kind, active").order("kind", { ascending: false }).order("name");
  return (data ?? []) as Org[];
}

export async function listRoles(): Promise<Role[]> {
  const db = await createClient();
  const { data } = await db
    .from("roles")
    .select("id, name, description, scope, active, updated_at, role_permissions(permission_key)")
    .order("name");
  return (data ?? []).map((r) => {
    const { role_permissions, ...rest } = r as unknown as Role & { role_permissions: { permission_key: string }[] };
    return { ...rest, permissions: role_permissions.map((p) => p.permission_key).sort() };
  });
}

export async function listPermissions(): Promise<Permission[]> {
  const db = await createClient();
  const { data } = await db.from("permissions").select("key, description").order("key");
  return (data ?? []) as Permission[];
}

export async function personHistory(id: string): Promise<HistoryRow[]> {
  const db = await createClient();
  const { data } = await db.rpc("person_history", { pid: id });
  return (data ?? []) as HistoryRow[];
}

export function namesFrom(orgs: Org[], roles: Role[]): Names {
  return {
    orgs: Object.fromEntries(orgs.map((o) => [o.id, o.short_name])),
    roles: Object.fromEntries(roles.map((r) => [r.id, r.name])),
  };
}

export const PORTAL_ACCESS_LABEL: Record<PersonView["portal_access"], string> = {
  active: "Has signed in",
  not_signed_in: "Not yet signed in",
  none: "No portal access",
  revoked: "Access revoked",
};

export const MEMBERSHIP_STATUS_LABEL: Record<MembershipView["status"], string> = {
  active: "Active",
  suspended: "Suspended",
  ended: "Ended",
  upcoming: "Starts later",
};

// Overall membership status for the list: active beats suspended beats upcoming beats ended.
export function overallStatus(p: PersonView): MembershipView["status"] | "none" {
  const order: MembershipView["status"][] = ["active", "suspended", "upcoming", "ended"];
  for (const s of order) if (p.memberships.some((m) => m.status === s)) return s;
  return "none";
}
