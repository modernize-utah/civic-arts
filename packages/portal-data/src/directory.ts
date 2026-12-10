import { getDb } from "@mc/db";
import { and } from "@prisma/orm-postgres/orm-client";
import { activeView } from "./view-as";

type Row = Record<string, unknown>;

export type DirectoryRequest = {
  table: string;
  action: "select" | "insert" | "update" | "delete";
  filters: { field: string; op: string; value: unknown }[];
  ordering: { field: string; direction: "asc" | "desc" }[];
  take?: number;
  one: boolean;
  payload: Row | Row[] | null;
};

const tables = new Set([
  "organizations",
  "people",
  "people_overview",
  "roles",
  "memberships",
  "permissions",
  "role_permissions",
  "allowed_emails",
  "person_contact_details",
]);

export class DirectoryError extends Error {
  code?: string;
  constructor(message: string, code?: string) {
    super(message);
    this.code = code;
  }
}

export function isDirectoryTable(table: string) {
  return tables.has(table);
}

function iso(value: unknown) {
  if (value == null) return null;
  if (value instanceof Date) return value.toISOString();
  return String(value);
}

function day(value: unknown) {
  const text = iso(value);
  return text ? text.slice(0, 10) : null;
}

function same(left: unknown, right: unknown) {
  if (left == null || right == null) return left == null && right == null;
  if (typeof left === "boolean" || typeof right === "boolean") return Boolean(left) === Boolean(right);
  const leftTime = Date.parse(String(left));
  const rightTime = Date.parse(String(right));
  if (!Number.isNaN(leftTime) && !Number.isNaN(rightTime)) return leftTime === rightTime;
  return String(left) === String(right);
}

function matches(row: Row, filters: DirectoryRequest["filters"]) {
  return filters.every((filter) => {
    const value = row[filter.field];
    if (filter.op === "in") return Array.isArray(filter.value) && filter.value.some((item) => same(value, item));
    if (filter.op === "neq") return !same(value, filter.value);
    if (filter.op === "contains") return String(value ?? "").toLowerCase().includes(String(filter.value ?? "").replace(/%/g, "").toLowerCase());
    if (filter.op === "gt" || filter.op === "gte" || filter.op === "lt" || filter.op === "lte") {
      const left = Date.parse(String(value));
      const right = Date.parse(String(filter.value));
      const a = Number.isNaN(left) ? String(value) : left;
      const b = Number.isNaN(right) ? String(filter.value) : right;
      if (filter.op === "gt") return a > b;
      if (filter.op === "gte") return a >= b;
      if (filter.op === "lt") return a < b;
      return a <= b;
    }
    return same(value, filter.value);
  });
}

function orderRows(rows: Row[], ordering: DirectoryRequest["ordering"]) {
  if (!ordering.length) return rows;
  return [...rows].sort((left, right) => {
    for (const item of ordering) {
      const a = left[item.field];
      const b = right[item.field];
      if (a == null && b == null) continue;
      if (a == null) return 1;
      if (b == null) return -1;
      const compared = String(a).localeCompare(String(b), undefined, { numeric: true, sensitivity: "base" });
      if (compared !== 0) return item.direction === "desc" ? -compared : compared;
    }
    return 0;
  });
}

function names(display: string, email: string) {
  const parts = display.trim().split(/\s+/).filter(Boolean);
  const first = parts[0] || email;
  const last = parts.slice(1).join(" ") || first;
  return { firstName: first, lastName: last };
}

function codeFrom(name: string) {
  const code = name.trim().toLowerCase().replace(/[^a-z0-9]+/g, "_").replace(/^_|_$/g, "");
  return code || "role";
}

async function tenantFor(actorId: string | null) {
  if (!actorId) return null;
  const db = getDb();
  const membership = await db.orm.platform.TenantMembership.where((row) => and(row.userId.eq(actorId), row.isActive.eq(true)))
    .orderBy((row) => row.joinedAt.asc())
    .first();
  if (membership) return membership.tenantId as string;
  const user = await db.orm.auth.User.where((row) => row.id.eq(actorId)).first();
  if (!user?.isSuperAdmin) return null;
  const tenant = await db.orm.platform.Tenant.where((row) => row.id.isNotNull()).orderBy((row) => row.createdAt.asc()).first();
  return (tenant?.id as string | undefined) ?? null;
}

async function audit(input: {
  tenantId: string | null;
  actorId: string | null;
  organizationId?: string | null;
  action: "insert" | "update" | "delete";
  tableName: string;
  recordId?: string | null;
  before?: Row | null;
  after?: Row | null;
}) {
  await getDb().orm.platform.AuditEvent.create({
    tenantId: input.tenantId,
    actorUserId: input.actorId,
    organizationId: input.organizationId ?? null,
    action: input.action,
    tableName: input.tableName,
    recordId: input.recordId ?? null,
    before: input.before ? JSON.parse(JSON.stringify(input.before)) : null,
    after: input.after ? JSON.parse(JSON.stringify(input.after)) : null,
  });
}

function personRow(user: Row, profile: Row | null): Row {
  return {
    id: user.id,
    auth_user_id: user.id,
    display_name: profile?.displayName || user.name,
    email: user.email,
    city_of_residence: user.cityOfResidence ?? null,
    is_sample: Boolean(user.isSample),
    created_at: iso(user.createdAt),
    updated_at: iso(user.updatedAt),
  };
}

function membershipRow(row: Row): Row {
  return {
    id: row.id,
    person_id: row.userId,
    organization_id: row.organizationId,
    role_id: row.roleId,
    starts_on: day(row.startsOn),
    ends_on: day(row.endsOn),
    suspended_at: iso(row.suspendedAt),
    suspension_reason: row.suspensionReason ?? null,
    created_at: iso(row.createdAt),
    updated_at: iso(row.updatedAt),
    created_by: row.createdById ?? null,
    tenant_id: row.tenantId,
  };
}

function membershipStatus(row: Row, today: string): "active" | "suspended" | "ended" | "upcoming" {
  const start = String(row.starts_on ?? "");
  const end = row.ends_on ? String(row.ends_on) : null;
  if (end && end < today) return "ended";
  if (start > today) return "upcoming";
  if (row.suspended_at) return "suspended";
  return "active";
}

async function profilesByUser(ids: string[]) {
  const profiles = new Map<string, Row>();
  for (const id of ids) {
    const profile = await getDb().orm.platform.UserProfile.where((row) => row.userId.eq(id)).first();
    if (profile) profiles.set(id, profile as Row);
  }
  return profiles;
}

async function loadOrganizations(tenantId: string | null) {
  if (!tenantId) return [];
  const rows = await getDb().orm.platform.Organization.where((row) => row.tenantId.eq(tenantId)).all();
  return rows.map((row) => ({
    id: row.id,
    name: row.name,
    short_name: row.shortName,
    kind: row.kind,
    active: row.active,
    created_at: iso(row.createdAt),
    tenant_id: row.tenantId,
  }));
}

async function loadRoles(tenantId: string | null) {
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

async function loadMemberships(tenantId: string | null) {
  if (!tenantId) return [];
  const rows = await getDb().orm.platform.OrganizationMembership.where((row) => row.tenantId.eq(tenantId)).all();
  return rows.map((row) => membershipRow(row as Row));
}

async function loadPeople(tenantId: string | null) {
  const memberships = await loadMemberships(tenantId);
  const ids = [...new Set(memberships.map((row) => String(row.person_id)))];
  const users: Row[] = [];
  for (const id of ids) {
    const user = await getDb().orm.auth.User.where((row) => row.id.eq(id)).first();
    if (user) users.push(user as Row);
  }
  const profiles = await profilesByUser(ids);
  return users.map((user) => personRow(user, profiles.get(String(user.id)) ?? null));
}

async function loadAllowed(tenantId: string | null) {
  if (!tenantId) return [];
  const rows = await getDb().orm.platform.AllowedEmail.where((row) => row.tenantId.eq(tenantId)).all();
  return rows.map((row) => ({
    id: row.id,
    email: row.email,
    person_id: row.userId,
    revoked_at: iso(row.revokedAt),
    registered_by: row.registeredById,
    tenant_id: row.tenantId,
  }));
}

async function loadContacts(tenantId: string | null) {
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

function portalAccess(personId: string, allowed: Row[], emailVerified: boolean) {
  const row = allowed.find((item) => item.person_id === personId);
  if (!row) return "none";
  if (row.revoked_at) return "revoked";
  return emailVerified ? "active" : "not_signed_in";
}

async function loadOverview(tenantId: string | null) {
  const [people, memberships, allowed] = await Promise.all([loadPeople(tenantId), loadMemberships(tenantId), loadAllowed(tenantId)]);
  const today = new Date().toISOString().slice(0, 10);
  const rows: Record<string, unknown>[] = [];
  for (const person of people) {
    const user = await getDb().orm.auth.User.where((row) => row.id.eq(String(person.id))).first();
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

async function rowsFor(table: string, tenantId: string | null): Promise<Row[]> {
  if (table === "organizations") return loadOrganizations(tenantId);
  if (table === "people") return loadPeople(tenantId);
  if (table === "people_overview") return loadOverview(tenantId);
  if (table === "roles") return loadRoles(tenantId);
  if (table === "memberships") return loadMemberships(tenantId);
  if (table === "allowed_emails") return loadAllowed(tenantId);
  if (table === "person_contact_details") return loadContacts(tenantId);
  if (table === "permissions") {
    const rows = await getDb().orm.platform.Permission.where((row) => row.key.isNotNull()).all();
    return rows.map((row) => ({ key: row.key, description: row.description }));
  }
  const rows = await getDb().orm.platform.RolePermission.where((row) => row.roleId.isNotNull()).all();
  return rows.map((row) => ({ role_id: row.roleId, permission_key: row.permissionKey, allowed: row.allowed }));
}

function finish(rows: Row[], request: DirectoryRequest) {
  const ordered = orderRows(rows.filter((row) => matches(row, request.filters)), request.ordering);
  const limited = request.take ? ordered.slice(0, request.take) : ordered;
  return { data: request.one ? (limited[0] ?? null) : limited, error: null };
}

async function insertOrganization(actorId: string, tenantId: string, payload: Row) {
  const name = String(payload.name ?? "").trim();
  const shortName = String(payload.short_name ?? "").trim();
  if (!name || !shortName) throw new DirectoryError("invalid", "23502");
  const created = await getDb().orm.platform.Organization.create({
    tenantId,
    name,
    shortName,
    kind: String(payload.kind ?? "ao"),
    active: payload.active !== false,
  });
  await audit({ tenantId, actorId, organizationId: created.id, action: "insert", tableName: "organizations", recordId: created.id, after: payload });
  return created;
}

async function insertMembership(actorId: string, payload: Row) {
  const organization = await getDb().orm.platform.Organization.where((row) => row.id.eq(String(payload.organization_id))).first();
  if (!organization) throw new DirectoryError("not_allowed", "42501");
  const starts = payload.starts_on ? String(payload.starts_on).slice(0, 10) : new Date().toISOString().slice(0, 10);
  try {
    const created = await getDb().orm.platform.OrganizationMembership.create({
      tenantId: organization.tenantId,
      userId: String(payload.person_id),
      organizationId: organization.id,
      roleId: String(payload.role_id),
      startsOn: starts,
      createdById: payload.created_by ? String(payload.created_by) : actorId,
    });
    await audit({
      tenantId: organization.tenantId,
      actorId,
      organizationId: organization.id,
      action: "insert",
      tableName: "memberships",
      recordId: created.id,
      after: { ...payload, starts_on: starts },
    });
    return created;
  } catch (error) {
    const message = error instanceof Error ? error.message : "duplicate";
    if (/unique|duplicate/i.test(message)) throw new DirectoryError("duplicate", "23505");
    throw error;
  }
}

async function insertAllowed(actorId: string, tenantId: string, payload: Row) {
  try {
    const created = await getDb().orm.platform.AllowedEmail.create({
      tenantId,
      email: String(payload.email ?? "").trim().toLowerCase(),
      userId: String(payload.person_id),
      registeredById: payload.registered_by ? String(payload.registered_by) : actorId,
    });
    await audit({
      tenantId,
      actorId,
      action: "insert",
      tableName: "allowed_emails",
      recordId: created.id,
      after: { email: created.email, person_id: created.userId },
    });
    return created;
  } catch (error) {
    const message = error instanceof Error ? error.message : "duplicate";
    if (/unique|duplicate/i.test(message)) throw new DirectoryError("duplicate", "23505");
    throw error;
  }
}

async function applyUpdate(table: string, actorId: string, tenantId: string | null, current: Row, payload: Row) {
  const db = getDb();
  if (table === "people") {
    const data: Row = {};
    if ("display_name" in payload) data.name = payload.display_name;
    if ("city_of_residence" in payload) data.cityOfResidence = payload.city_of_residence;
    if ("is_sample" in payload) data.isSample = payload.is_sample;
    const updated = await db.orm.auth.User.where((row) => row.id.eq(String(current.id))).update(data);
    if (payload.display_name) {
      const profile = await db.orm.platform.UserProfile.where((row) => row.userId.eq(String(current.id))).first();
      if (profile) await db.orm.platform.UserProfile.where((row) => row.userId.eq(String(current.id))).update({ displayName: String(payload.display_name) });
    }
    await audit({ tenantId, actorId, action: "update", tableName: "people", recordId: String(current.id), before: current, after: payload });
    return updated;
  }
  if (table === "memberships") {
    const data: Row = {};
    if ("ends_on" in payload) data.endsOn = payload.ends_on ? String(payload.ends_on).slice(0, 10) : null;
    if ("suspended_at" in payload) data.suspendedAt = payload.suspended_at ? new Date(String(payload.suspended_at)) : null;
    if ("suspension_reason" in payload) data.suspensionReason = payload.suspension_reason;
    const updated = await db.orm.platform.OrganizationMembership.where((row) => row.id.eq(String(current.id))).update(data);
    await audit({ tenantId, actorId, action: "update", tableName: "memberships", recordId: String(current.id), before: current, after: payload });
    return updated;
  }
  if (table === "allowed_emails") {
    const updated = await db.orm.platform.AllowedEmail.where((row) => row.userId.eq(String(current.person_id))).update({
      revokedAt: payload.revoked_at ? new Date(String(payload.revoked_at)) : null,
    });
    await audit({ tenantId, actorId, action: "update", tableName: "allowed_emails", recordId: String(current.id), before: current, after: payload });
    return updated;
  }
  if (table === "organizations") {
    const data: Row = {};
    if ("name" in payload) data.name = payload.name;
    if ("short_name" in payload) data.shortName = payload.short_name;
    if ("kind" in payload) data.kind = payload.kind;
    if ("active" in payload) data.active = payload.active;
    return db.orm.platform.Organization.where((row) => row.id.eq(String(current.id))).update(data);
  }
  throw new DirectoryError("not_allowed", "42501");
}

export async function runDirectory(actorId: string | null, request: DirectoryRequest) {
  try {
    const tenantId = await tenantFor(actorId);
    if (request.action === "select") {
      const rows = await rowsFor(request.table, tenantId);
      const filtered = request.table === "people" && request.filters.some((filter) => filter.field === "email" || filter.field === "id")
        ? await peopleByFilter(request.filters)
        : rows;
      return finish(request.table === "people" && request.filters.some((filter) => filter.field === "email" || filter.field === "id") ? filtered : rows, request);
    }
    if (!actorId || !tenantId) return { data: null, error: { message: "not_allowed", code: "42501" } };
    const view = await activeView(actorId);
    if (view && !view.writable) throw new DirectoryError("view_as_read_only", "42501");
    if (request.action === "insert") {
      const payload = request.payload;
      if (!payload || Array.isArray(payload)) throw new DirectoryError("invalid", "23502");
      if (request.table === "organizations") await insertOrganization(actorId, tenantId, payload);
      else if (request.table === "memberships") await insertMembership(actorId, payload);
      else if (request.table === "allowed_emails") await insertAllowed(actorId, tenantId, payload);
      else throw new DirectoryError("not_allowed", "42501");
      const rows = await rowsFor(request.table, tenantId);
      return { data: rows[rows.length - 1] ?? payload, error: null };
    }
    if (request.action === "update") {
      const rows = (await rowsFor(request.table, tenantId)).filter((row) => matches(row, request.filters));
      if (!rows.length || Array.isArray(request.payload) || !request.payload) return { data: [], error: null };
      for (const row of rows) await applyUpdate(request.table, actorId, tenantId, row, request.payload);
      const refreshed = (await rowsFor(request.table, tenantId)).filter((row) => matches(row, request.filters.filter((filter) => filter.field !== "updated_at")));
      return { data: refreshed, error: null };
    }
    return { data: null, error: { message: "not_allowed", code: "42501" } };
  } catch (error) {
    if (error instanceof DirectoryError) return { data: null, error: { message: error.message, code: error.code } };
    return { data: null, error: { message: error instanceof Error ? error.message : "Query failed" } };
  }
}

async function peopleByFilter(filters: DirectoryRequest["filters"]) {
  const id = filters.find((filter) => filter.field === "id" && filter.op === "eq");
  const email = filters.find((filter) => filter.field === "email" && filter.op === "eq");
  const db = getDb();
  const user = id
    ? await db.orm.auth.User.where((row) => row.id.eq(String(id.value))).first()
    : email
      ? await db.orm.auth.User.where((row) => row.email.eq(String(email.value).trim().toLowerCase())).first()
      : null;
  if (!user) return [];
  const profile = await db.orm.platform.UserProfile.where((row) => row.userId.eq(user.id)).first();
  return [personRow(user as Row, (profile as Row | null) ?? null)];
}

async function accessFor(actorId: string) {
  const db = getDb();
  const user = await db.orm.auth.User.where((row) => row.id.eq(actorId)).first();
  if (!user) return null;
  const profile = await db.orm.platform.UserProfile.where((row) => row.userId.eq(actorId)).first();
  const tenantId = await tenantFor(actorId);
  const memberships = await loadMemberships(tenantId);
  const orgs = await loadOrganizations(tenantId);
  const roles = await loadRoles(tenantId);
  const mine = memberships.filter((row) => row.person_id === actorId);
  const tenantMemberships = await db.orm.platform.TenantMembership.where((row) => and(row.userId.eq(actorId), row.isActive.eq(true))).all();
  const tenantRoles: Array<{ code: string | null; name: string }> = [];
  for (const membership of tenantMemberships) {
    const role = await db.orm.platform.Role.where((row) => row.id.eq(membership.roleId)).first();
    if (role) tenantRoles.push(role);
  }
  const isAdmin =
    Boolean(user.isSuperAdmin) ||
    tenantRoles.some((role) => role.code === "ADMIN" || role.name === "Admin" || role.name === "Administrator");
  return {
    person_id: user.id,
    display_name: profile?.displayName || user.name,
    email: user.email,
    is_admin: isAdmin,
    reads_all_orgs: isAdmin,
    sees_reports: true,
    sees_finance: isAdmin,
    sees_combined: isAdmin,
    sees_onboarding: isAdmin,
    sees_checkins: true,
    sees_annual: true,
    sees_staff_review: isAdmin,
    sees_board: isAdmin,
    viewing: null,
    memberships: mine.map((row) => ({
      organization: orgs.find((org) => org.id === row.organization_id)?.name ?? "",
      short_name: orgs.find((org) => org.id === row.organization_id)?.short_name ?? "",
      role: roles.find((role) => role.id === row.role_id)?.name ?? "",
    })),
  };
}

function viewBanner(view: NonNullable<Awaited<ReturnType<typeof activeView>>>) {
  return { mode: view.mode, label: view.label, writable: view.writable, expires_at: view.expiresAt.toISOString() };
}

export async function loadAccess(actorId: string) {
  const real = await accessFor(actorId);
  if (!real) return null;
  const view = await activeView(actorId);
  if (!view) return real;
  if (view.mode === "person") {
    const seen = await accessFor(view.personId);
    if (!seen) return real;
    return {
      ...seen,
      is_admin: false,
      reads_all_orgs: false,
      sees_finance: false,
      sees_combined: false,
      sees_onboarding: false,
      sees_staff_review: false,
      sees_board: false,
      viewing: viewBanner(view),
    };
  }
  const db = getDb();
  const organization = view.organizationId ? await db.orm.platform.Organization.where((row) => row.id.eq(view.organizationId!)).first() : null;
  const role = view.roleId ? await db.orm.platform.Role.where((row) => row.id.eq(view.roleId!)).first() : null;
  const grants = role ? await db.orm.platform.RolePermission.where((row) => row.roleId.eq(role.id)).all() : [];
  const keys = new Set(grants.filter((grant) => grant.allowed).map((grant) => grant.permissionKey));
  const seesReports = keys.has("reports.enter") || keys.has("reports.submit");
  const standIn = await db.orm.auth.User.where((row) => row.id.eq(view.personId)).first();
  return {
    person_id: view.personId,
    display_name: standIn?.name || view.label,
    email: standIn?.email ?? "",
    is_admin: false,
    reads_all_orgs: false,
    sees_reports: seesReports,
    sees_finance: keys.has("finance.read"),
    sees_combined: false,
    sees_onboarding: false,
    sees_checkins: seesReports && organization?.kind === "ao",
    sees_annual: seesReports && organization?.kind === "ao",
    sees_staff_review: false,
    sees_board: false,
    viewing: viewBanner(view),
    memberships: organization && role ? [{ organization: String(organization.name), short_name: organization.shortName, role: role.name }] : [],
  };
}

export async function ensureDirectoryPerson(input: { subject: string; email: string; name: string }) {
  const db = getDb();
  const email = input.email.trim().toLowerCase();
  const byId = await db.orm.auth.User.where((row) => row.id.eq(input.subject)).first();
  const byEmail = byId || !email ? null : await db.orm.auth.User.where((row) => row.email.eq(email)).first();
  const user =
    byId ??
    byEmail ??
    (await db.orm.auth.User.create({
      id: input.subject,
      name: input.name || email,
      email,
      emailVerified: true,
    }));
  const profile = await db.orm.platform.UserProfile.where((row) => row.userId.eq(user.id)).first();
  if (!profile) {
    const { firstName, lastName } = names(String(user.name || input.name || email), email);
    await db.orm.platform.UserProfile.create({
      userId: user.id,
      firstName,
      lastName,
      displayName: String(user.name || input.name || email),
    });
  }
  return { id: user.id as string };
}

async function registerPerson(actorId: string, args: Row) {
  const tenantId = await tenantFor(actorId);
  if (!tenantId) throw new DirectoryError("not_allowed", "42501");
  const email = String(args.p_email ?? "").trim().toLowerCase();
  const display = String(args.p_display_name ?? "").trim();
  if (!email || !display) throw new DirectoryError("invalid", "23502");
  const existing = await getDb().orm.auth.User.where((row) => row.email.eq(email)).first();
  if (existing) throw new DirectoryError("duplicate", "23505");
  const { firstName, lastName } = names(display, email);
  const user = await getDb().orm.auth.User.create({
    name: display,
    email,
    emailVerified: false,
    cityOfResidence: String(args.p_city ?? "") || null,
    isSample: Boolean(args.p_is_sample),
  });
  await getDb().orm.platform.UserProfile.create({ userId: user.id, firstName, lastName, displayName: display });
  await insertMembership(actorId, {
    person_id: user.id,
    organization_id: args.p_organization,
    role_id: args.p_role,
    starts_on: args.p_starts_on,
    created_by: actorId,
  });
  if (args.p_can_sign_in) await insertAllowed(actorId, tenantId, { email, person_id: user.id, registered_by: actorId });
  await audit({ tenantId, actorId, action: "insert", tableName: "people", recordId: user.id, after: { display_name: display, email } });
  return user.id;
}

async function saveRole(actorId: string, args: Row) {
  const tenantId = await tenantFor(actorId);
  if (!tenantId) throw new DirectoryError("not_allowed", "42501");
  const db = getDb();
  const name = String(args.p_name ?? "").trim();
  const level = String(args.p_scope ?? "");
  if (!name || (level !== "society" && level !== "ao")) throw new DirectoryError("invalid", "23502");
  const permissions = Array.isArray(args.p_permissions) ? args.p_permissions.map(String) : [];
  let roleId = args.p_role ? String(args.p_role) : "";
  if (roleId) {
    const current = await db.orm.platform.Role.where((row) => row.id.eq(roleId)).first();
    if (!current) throw new DirectoryError("not_allowed", "42501");
    if (args.p_expected && !same(iso(current.updatedAt), args.p_expected)) throw new DirectoryError("conflict");
    await db.orm.platform.Role.where((row) => row.id.eq(roleId)).update({
      name,
      description: String(args.p_description ?? "") || null,
      level,
      active: Boolean(args.p_active),
    });
    await db.orm.platform.RolePermission.where((row) => row.roleId.eq(roleId)).delete();
  } else {
    const created = await db.orm.platform.Role.create({
      tenantId,
      code: codeFrom(name),
      name,
      description: String(args.p_description ?? "") || null,
      level,
      scope: "organization",
      active: Boolean(args.p_active),
    });
    roleId = created.id;
  }
  for (const key of permissions) {
    const permission = await db.orm.platform.Permission.where((row) => row.key.eq(key)).first();
    if (permission) await db.orm.platform.RolePermission.create({ roleId, permissionKey: key, allowed: true });
  }
  await audit({ tenantId, actorId, action: args.p_role ? "update" : "insert", tableName: "roles", recordId: roleId, after: { name, scope: level } });
  return roleId;
}

async function setContact(actorId: string, args: Row) {
  const personId = String(args.p_person ?? "");
  const phone = String(args.p_phone ?? "");
  const address = String(args.p_mailing_address ?? "");
  const other = String(args.p_other_email ?? "").trim();
  if (phone.length > 40 || address.length > 300 || (other && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(other))) {
    throw new DirectoryError("person_contact_details_invalid", "23514");
  }
  const db = getDb();
  const profile = await db.orm.platform.UserProfile.where((row) => row.userId.eq(personId)).first();
  if (!profile) throw new DirectoryError("not_allowed", "42501");
  if (args.p_expected && !same(iso(profile.updatedAt), args.p_expected)) throw new DirectoryError("conflict");
  await db.orm.platform.UserProfile.where((row) => row.userId.eq(personId)).update({
    phone: phone || null,
    mailingAddress: address || null,
    otherEmail: other || null,
    updatedById: actorId,
  });
  await audit({
    tenantId: await tenantFor(actorId),
    actorId,
    action: "update",
    tableName: "person_contact_details",
    recordId: personId,
    after: { phone, mailing_address: address, other_email: other },
  });
  return personId;
}

async function bulkAssign(actorId: string, args: Row) {
  const ids = Array.isArray(args.p_people) ? args.p_people.map(String) : [];
  const added: string[] = [];
  const skipped: string[] = [];
  const tenantId = await tenantFor(actorId);
  const existing = await loadMemberships(tenantId);
  for (const id of ids) {
    const today = new Date().toISOString().slice(0, 10);
    const already = existing.some(
      (row) =>
        row.person_id === id &&
        row.organization_id === args.p_organization &&
        row.role_id === args.p_role &&
        !(row.ends_on && String(row.ends_on) < today),
    );
    if (already) {
      skipped.push(id);
      continue;
    }
    try {
      await insertMembership(actorId, { person_id: id, organization_id: args.p_organization, role_id: args.p_role, starts_on: args.p_starts_on, created_by: actorId });
      added.push(id);
    } catch {
      skipped.push(id);
    }
  }
  return { added, skipped };
}

async function personHistory(actorId: string, personId: string) {
  const tenantId = await tenantFor(actorId);
  if (!tenantId) return [];
  const events = await getDb().orm.platform.AuditEvent.where((row) => row.tenantId.eq(tenantId)).orderBy((row) => row.occurredAt.desc()).all();
  const mine = events.filter((event) => event.recordId === personId || (event.after as Row | null)?.person_id === personId);
  const rows: Record<string, unknown>[] = [];
  for (const event of mine) {
    const actor = event.actorUserId ? await getDb().orm.auth.User.where((row) => row.id.eq(event.actorUserId!)).first() : null;
    rows.push({
      id: Number(event.id),
      occurred_at: iso(event.occurredAt),
      action: event.action,
      table_name: event.tableName,
      before: event.before,
      after: event.after,
      actor_name: actor?.name ?? null,
    });
  }
  return rows;
}

const directoryRpcs = new Set(["my_access", "register_person", "save_role", "set_contact_details", "bulk_assign", "person_history"]);

export async function callDirectoryRpc(actorId: string | null, name: string, args: Row) {
  if (!directoryRpcs.has(name)) return undefined;
  if (!actorId) throw new DirectoryError("not_allowed", "42501");
  if (name === "my_access") return loadAccess(actorId);
  if (name === "register_person") return registerPerson(actorId, args);
  if (name === "save_role") return saveRole(actorId, args);
  if (name === "set_contact_details") return setContact(actorId, args);
  if (name === "bulk_assign") return bulkAssign(actorId, args);
  if (name === "person_history") return personHistory(actorId, String(args.pid ?? ""));
  return undefined;
}
