import { getDb } from "@mc/db";
import { type Row, iso, membershipRow, membershipStatus, personRow } from "./shared";

// Loads directory tables for one tenant and shapes them as the Supabase-era rows the pages expect.

export async function profilesByUser(ids: string[]) {
  const profiles = new Map<string, Row>();
  for (const id of ids) {
    const profile = await getDb()
      .orm.platform.UserProfile.where((row) => row.userId.eq(id))
      .first();
    if (profile) profiles.set(id, profile as Row);
  }
  return profiles;
}

export async function loadOrganizations(tenantId: string | null) {
  if (!tenantId) return [];
  const rows = await getDb()
    .orm.platform.Organization.where((row) => row.tenantId.eq(tenantId))
    .all();
  return rows.map((row) => ({
    id: row.id,
    name: row.name,
    short_name: row.shortName,
    slug: String(row.slug),
    kind: row.kind,
    active: row.active,
    created_at: iso(row.createdAt),
    tenant_id: row.tenantId,
  }));
}

export async function loadRoles(tenantId: string | null) {
  const db = getDb();
  const tenantRoles = tenantId ? await db.orm.platform.Role.where((row) => row.tenantId.eq(tenantId)).all() : [];
  const systemRoles = await db.orm.platform.Role.where((row) => row.tenantId.isNull()).all();
  const permissions = await db.orm.platform.RolePermission.where((row) => row.roleId.isNotNull()).all();
  const seen = new Set<string>();
  return [...systemRoles, ...tenantRoles]
    .filter((row) => {
      if (seen.has(row.id)) return false;
      seen.add(row.id);
      return true;
    })
    .map((row) => ({
      id: row.id,
      name: row.name,
      description: row.description,
      scope: row.level,
      active: row.active,
      updated_at: iso(row.updatedAt),
      code: row.code,
      is_system: row.isSystem,
      tenant_id: row.tenantId,
      role_permissions: permissions
        .filter((item) => item.roleId === row.id)
        .map((item) => ({ role_id: row.id, permission_key: item.permissionKey })),
    }));
}

export async function loadMemberships(tenantId: string | null) {
  if (!tenantId) return [];
  const rows = await getDb()
    .orm.platform.OrganizationMembership.where((row) => row.tenantId.eq(tenantId))
    .all();
  return rows.map((row) => membershipRow(row as Row));
}

export async function loadPeople(tenantId: string | null) {
  const memberships = await loadMemberships(tenantId);
  const ids = [...new Set(memberships.map((row) => String(row.person_id)))];
  const users: Row[] = [];
  for (const id of ids) {
    const user = await getDb()
      .orm.auth.User.where((row) => row.id.eq(id))
      .first();
    if (user) users.push(user as Row);
  }
  const profiles = await profilesByUser(ids);
  return users.map((user) => personRow(user, profiles.get(String(user.id)) ?? null));
}

export async function loadAllowed(tenantId: string | null) {
  if (!tenantId) return [];
  const rows = await getDb()
    .orm.platform.AllowedEmail.where((row) => row.tenantId.eq(tenantId))
    .all();
  return rows.map((row) => ({
    id: row.id,
    email: row.email,
    person_id: row.userId,
    revoked_at: iso(row.revokedAt),
    registered_by: row.registeredById,
    tenant_id: row.tenantId,
  }));
}

export async function loadContacts(tenantId: string | null) {
  const people = await loadPeople(tenantId);
  const profiles = await profilesByUser(people.map((person) => String(person.id)));
  return people.map((person) => {
    const profile = profiles.get(String(person.id));
    return {
      person_id: person.id,
      phone: profile?.phone ?? null,
      mailing_address: profile?.mailingAddress ?? null,
      other_email: profile?.otherEmail ?? null,
      updated_at: iso(profile?.updatedAt ?? person.updated_at),
    };
  });
}

export function portalAccess(personId: string, allowed: Row[], emailVerified: boolean) {
  const row = allowed.find((item) => item.person_id === personId);
  if (!row) return "none";
  if (row.revoked_at) return "revoked";
  return emailVerified ? "active" : "not_signed_in";
}

export async function loadOverview(tenantId: string | null) {
  const [people, memberships, allowed] = await Promise.all([loadPeople(tenantId), loadMemberships(tenantId), loadAllowed(tenantId)]);
  const today = new Date().toISOString().slice(0, 10);
  const rows: Record<string, unknown>[] = [];
  for (const person of people) {
    const user = await getDb()
      .orm.auth.User.where((row) => row.id.eq(String(person.id)))
      .first();
    rows.push({
      ...person,
      portal_access: portalAccess(String(person.id), allowed, Boolean(user?.emailVerified)),
      memberships: memberships
        .filter((item) => item.person_id === person.id)
        .map((item) => ({
          membership_id: item.id,
          organization_id: item.organization_id,
          organization: "",
          role_id: item.role_id,
          role: "",
          starts_on: item.starts_on,
          ends_on: item.ends_on,
          suspended_at: item.suspended_at,
          suspension_reason: item.suspension_reason,
          updated_at: item.updated_at,
          status: membershipStatus(item, today),
        })),
    });
  }
  const orgs = await loadOrganizations(tenantId);
  const roles = await loadRoles(tenantId);
  for (const person of rows) {
    for (const membership of person.memberships as Row[]) {
      membership.organization = orgs.find((org) => org.id === membership.organization_id)?.name ?? "";
      membership.role = roles.find((role) => role.id === membership.role_id)?.name ?? "";
    }
  }
  return rows;
}

export async function rowsFor(table: string, tenantId: string | null): Promise<Row[]> {
  if (table === "organizations") return loadOrganizations(tenantId);
  if (table === "people") return loadPeople(tenantId);
  if (table === "people_overview") return loadOverview(tenantId);
  if (table === "roles") return loadRoles(tenantId);
  if (table === "memberships") return loadMemberships(tenantId);
  if (table === "allowed_emails") return loadAllowed(tenantId);
  if (table === "person_contact_details") return loadContacts(tenantId);
  if (table === "permissions") {
    const rows = await getDb()
      .orm.platform.Permission.where((row) => row.key.isNotNull())
      .all();
    return rows.map((row) => ({ key: row.key, description: row.description }));
  }
  const rows = await getDb()
    .orm.platform.RolePermission.where((row) => row.roleId.isNotNull())
    .all();
  return rows.map((row) => ({ role_id: row.roleId, permission_key: row.permissionKey, allowed: row.allowed }));
}
