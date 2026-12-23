import "server-only";
import { getDb } from "@mc/db";
import { currentActorId, resolveTenantId } from "@mc/portal-data";
import type { HistoryRow, Names } from "./history";

async function currentTenantId() {
  return resolveTenantId(await currentActorId());
}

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

export type Org = { id: string; name: string; short_name: string; slug: string; kind: string; active: boolean };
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

function asIso(value: Date | string | null | undefined) {
  if (value == null) return null;
  return value instanceof Date ? value.toISOString() : String(value);
}

function asDay(value: Date | string | null | undefined) {
  const iso = asIso(value);
  return iso ? iso.slice(0, 10) : null;
}

function membershipStatus(
  startsOn: string,
  endsOn: string | null,
  suspendedAt: string | null,
  today: string,
): MembershipView["status"] {
  if (endsOn && endsOn < today) return "ended";
  if (startsOn > today) return "upcoming";
  if (suspendedAt) return "suspended";
  return "active";
}

function portalAccess(
  personId: string,
  allowed: { person_id: string; revoked_at: string | null }[],
  emailVerified: boolean,
): PersonView["portal_access"] {
  const row = allowed.find((item) => item.person_id === personId);
  if (!row) return "none";
  if (row.revoked_at) return "revoked";
  return emailVerified ? "active" : "not_signed_in";
}

async function loadPeopleOverview(): Promise<PersonView[]> {
  const db = getDb();
  const tenantId = await currentTenantId();
  if (!tenantId) return [];
  const [memberships, allowedRows, roles, orgs] = await Promise.all([
    db.orm.platform.OrganizationMembership.where((row) => row.tenantId.eq(tenantId)).all(),
    db.orm.platform.AllowedEmail.where((row) => row.tenantId.eq(tenantId)).all(),
    db.orm.platform.Role.all(),
    db.orm.platform.Organization.where((row) => row.tenantId.eq(tenantId)).all(),
  ]);

  const personIds = [...new Set(memberships.map((row) => String(row.userId)))];
  const users = (
    await Promise.all(personIds.map((id) => db.orm.auth.User.where((row) => row.id.eq(id)).first()))
  ).filter((user): user is NonNullable<typeof user> => Boolean(user));
  const profiles = await Promise.all(
    personIds.map((id) => db.orm.platform.UserProfile.where((row) => row.userId.eq(id)).first()),
  );
  const profileById = new Map(profiles.filter(Boolean).map((profile) => [profile!.userId, profile!]));
  const roleById = new Map(roles.map((role) => [role.id, role]));
  const orgById = new Map(orgs.map((org) => [org.id, org]));
  const allowed = allowedRows.map((row) => ({
    person_id: row.userId,
    revoked_at: asIso(row.revokedAt),
  }));
  const today = new Date().toISOString().slice(0, 10);

  return users
    .map((user) => {
      const profile = profileById.get(user.id);
      const personMemberships = memberships
        .filter((item) => item.userId === user.id)
        .map((item) => {
          const starts_on = asDay(item.startsOn) ?? "";
          const ends_on = asDay(item.endsOn);
          const suspended_at = asIso(item.suspendedAt);
          return {
            membership_id: item.id,
            organization_id: item.organizationId,
            organization: orgById.get(item.organizationId)?.name ?? "",
            role_id: item.roleId,
            role: roleById.get(item.roleId)?.name ?? "",
            starts_on,
            ends_on,
            suspended_at,
            suspension_reason: item.suspensionReason ?? null,
            updated_at: asIso(item.updatedAt) ?? "",
            status: membershipStatus(starts_on, ends_on, suspended_at, today),
          };
        });
      return {
        id: user.id,
        display_name: profile?.displayName || user.name,
        email: String(user.email),
        city_of_residence: user.cityOfResidence ?? null,
        is_sample: Boolean(user.isSample),
        updated_at: asIso(user.updatedAt) ?? "",
        portal_access: portalAccess(user.id, allowed, Boolean(user.emailVerified)),
        memberships: personMemberships,
      };
    })
    .sort((left, right) => left.display_name.localeCompare(right.display_name));
}

export async function listPeople(): Promise<PersonView[]> {
  return loadPeopleOverview();
}

export async function getPerson(id: string): Promise<PersonView | null> {
  const people = await loadPeopleOverview();
  return people.find((person) => person.id === id) ?? null;
}

export type ContactDetails = {
  phone: string | null;
  mailing_address: string | null;
  other_email: string | null;
  updated_at: string;
};

// Null when there are none or the viewer may not see them (the database decides).
export async function getContactDetails(personId: string): Promise<ContactDetails | null> {
  const profile = await getDb().orm.platform.UserProfile.where((row) => row.userId.eq(personId)).first();
  if (!profile) return null;
  return {
    phone: profile.phone,
    mailing_address: profile.mailingAddress,
    other_email: profile.otherEmail,
    updated_at: asIso(profile.updatedAt) ?? "",
  };
}

export async function listOrgs(): Promise<Org[]> {
  const tenantId = await currentTenantId();
  if (!tenantId) return [];
  const rows = await getDb()
    .orm.platform.Organization.where((row) => row.tenantId.eq(tenantId))
    .all();
  return rows
    .map((row) => ({
      id: row.id,
      name: row.name,
      short_name: row.shortName,
      slug: String(row.slug),
      kind: row.kind,
      active: row.active,
    }))
    .sort((left, right) => right.kind.localeCompare(left.kind) || left.name.localeCompare(right.name));
}

export async function listRoles(): Promise<Role[]> {
  const db = getDb();
  const tenantId = await currentTenantId();
  const [tenantRoles, systemRoles, permissions] = await Promise.all([
    tenantId ? db.orm.platform.Role.where((row) => row.tenantId.eq(tenantId)).all() : Promise.resolve([]),
    db.orm.platform.Role.where((row) => row.tenantId.isNull()).all(),
    db.orm.platform.RolePermission.all(),
  ]);
  const roles = [...tenantRoles, ...systemRoles];
  return roles
    .map((row) => ({
      id: row.id,
      name: row.name,
      description: row.description,
      scope: row.level as Role["scope"],
      active: row.active,
      updated_at: asIso(row.updatedAt) ?? "",
      permissions: permissions
        .filter((item) => item.roleId === row.id)
        .map((item) => item.permissionKey)
        .sort(),
    }))
    .sort((left, right) => left.name.localeCompare(right.name));
}

export async function listPermissions(): Promise<Permission[]> {
  const rows = await getDb().orm.platform.Permission.all();
  return rows
    .map((row) => ({ key: row.key, description: row.description ?? "" }))
    .sort((left, right) => left.key.localeCompare(right.key));
}

export async function personHistory(id: string): Promise<HistoryRow[]> {
  const db = getDb();
  const events = await db.orm.platform.AuditEvent.all();
  const mine = events.filter(
    (event) => event.recordId === id || (event.after as Record<string, unknown> | null)?.person_id === id,
  );
  const rows: HistoryRow[] = [];
  for (const event of mine) {
    const actor = event.actorUserId
      ? await db.orm.auth.User.where((row) => row.id.eq(event.actorUserId!)).first()
      : null;
    rows.push({
      id: Number(event.id),
      occurred_at: asIso(event.occurredAt) ?? "",
      action: event.action as HistoryRow["action"],
      table_name: event.tableName,
      before: (event.before as Record<string, unknown> | null) ?? null,
      after: (event.after as Record<string, unknown> | null) ?? null,
      actor_name: actor?.name ?? null,
    });
  }
  return rows.sort((left, right) => right.occurred_at.localeCompare(left.occurred_at));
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
