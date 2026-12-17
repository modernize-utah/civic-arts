import { getDb } from "@mc/db";
import { day, iso, membershipStatus, type Row } from "./directory/shared";
import { loadMemberships, loadOrganizations, loadPeople, loadRoles } from "./directory/load";
import { ProcedureError } from "./procedure-context";

const RESOURCE_SCOPE: Record<string, string> = {
  people: "people.read",
  organizations: "organizations.read",
  roles: "roles.read",
  memberships: "memberships.read",
  positions: "positions.read",
};

type Page = { data: Row[]; next_cursor: string | null; complete: boolean };

function pageRows(rows: Row[], cursor: string | null, limit: number): Page {
  const sorted = [...rows].sort((left, right) => String(left.id).localeCompare(String(right.id)));
  const start = cursor ? sorted.findIndex((row) => String(row.id) > cursor) : 0;
  const from = start < 0 ? sorted.length : start;
  const slice = sorted.slice(from, from + limit);
  const next = from + limit < sorted.length ? String(slice[slice.length - 1]?.id ?? "") : null;
  return { data: slice, next_cursor: next || null, complete: next == null };
}

function afterSince(rows: Row[], since: string | null, snapshot: boolean) {
  if (snapshot || !since) return rows;
  const stamp = Date.parse(since);
  if (Number.isNaN(stamp)) throw new ProcedureError("invalid_request");
  return rows.filter((row) => {
    const value = row.updated_at ?? row.created_at;
    if (!value) return true;
    return Date.parse(String(value)) > stamp;
  });
}

async function clientOrgIds(clientId: string) {
  const links = await getDb()
    .orm.platform.ServiceClientOrganization.where((row) => row.clientId.eq(clientId))
    .all();
  return new Set(links.map((row) => row.organizationId));
}

async function clientScopes(clientId: string) {
  const rows = await getDb()
    .orm.platform.ServiceClientScope.where((row) => row.clientId.eq(clientId))
    .all();
  return new Set(rows.map((row) => row.scopeKey));
}

function hasScope(scopes: Set<string>, resource: string) {
  if (resource === "directory") {
    return [...Object.values(RESOURCE_SCOPE)].some((scope) => scopes.has(scope));
  }
  const needed = RESOURCE_SCOPE[resource];
  return Boolean(needed && scopes.has(needed));
}

async function publishPeople(tenantId: string, orgIds: Set<string>, memberships: Row[]) {
  const allowedPeople = new Set(
    memberships.filter((row) => orgIds.has(String(row.organization_id))).map((row) => String(row.person_id)),
  );
  const people = (await loadPeople(tenantId)).filter((row) => allowedPeople.has(String(row.id)) && !row.is_sample);
  const allowed = await getDb()
    .orm.platform.AllowedEmail.where((row) => row.tenantId.eq(tenantId))
    .all();
  const activeIds = new Set(allowed.filter((row) => !row.revokedAt).map((row) => row.userId));
  return people.map((person) => ({
    id: person.id,
    name: person.display_name || person.email,
    email: person.email,
    active: activeIds.has(String(person.id)),
    updated_at: person.updated_at,
  }));
}

async function publishOrganizations(tenantId: string, orgIds: Set<string>) {
  return (await loadOrganizations(tenantId))
    .filter((row) => orgIds.has(String(row.id)))
    .map((row) => ({
      id: row.id,
      name: row.name,
      short_name: row.short_name,
      kind: row.kind,
      active: row.active,
      updated_at: row.created_at,
    }));
}

async function publishRoles(tenantId: string) {
  return (await loadRoles(tenantId)).map((row) => ({
    id: row.id,
    name: row.name,
    description: row.description,
    scope: row.scope,
    active: row.active,
    updated_at: row.updated_at,
  }));
}

async function publishMemberships(tenantId: string, orgIds: Set<string>) {
  const today = new Date().toISOString().slice(0, 10);
  const [memberships, orgs, roles] = await Promise.all([loadMemberships(tenantId), loadOrganizations(tenantId), loadRoles(tenantId)]);
  const orgById = new Map(orgs.map((row) => [String(row.id), row]));
  const roleById = new Map(roles.map((row) => [String(row.id), row]));
  return memberships
    .filter((row) => orgIds.has(String(row.organization_id)))
    .filter((row) => membershipStatus(row, today) === "active")
    .map((row) => ({
      id: row.id,
      person_id: row.person_id,
      organization_id: row.organization_id,
      organization: orgById.get(String(row.organization_id))?.short_name ?? "",
      role_id: row.role_id,
      role: roleById.get(String(row.role_id))?.name ?? "",
      starts_on: row.starts_on,
      ends_on: row.ends_on,
      suspended: Boolean(row.suspended_at),
      updated_at: row.updated_at,
    }));
}

async function publishPositions(tenantId: string, orgIds: Set<string>) {
  const [holdings, positions, orgs] = await Promise.all([
    getDb()
      .orm.portal.PersonPosition.where((row) => row.tenantId.eq(tenantId))
      .all(),
    getDb()
      .orm.portal.Position.where((row) => row.tenantId.eq(tenantId))
      .all(),
    loadOrganizations(tenantId),
  ]);
  const positionById = new Map(positions.map((row) => [row.id, row]));
  const orgById = new Map(orgs.map((row) => [String(row.id), row]));
  const today = new Date().toISOString().slice(0, 10);
  return holdings
    .filter((row) => orgIds.has(row.organizationId))
    .filter((row) => {
      const start = day(row.startsOn) ?? "";
      const end = day(row.endsOn);
      if (end && end < today) return false;
      if (start > today) return false;
      return true;
    })
    .map((row) => ({
      id: row.id,
      person_id: row.userId,
      organization_id: row.organizationId,
      organization: orgById.get(row.organizationId)?.short_name ?? "",
      position_id: row.positionId,
      position: positionById.get(row.positionId)?.name ?? "",
      starts_on: day(row.startsOn),
      ends_on: day(row.endsOn),
      updated_at: iso(row.updatedAt),
    }));
}

export async function integrationList(
  database: ReturnType<typeof getDb>,
  args: {
    token: string;
    resource: string;
    updatedSince: string | null;
    cursor: string | null;
    limit: number;
    snapshot: boolean;
  },
) {
  const tokenHash = args.token;
  const access = await database.orm.platform.ServiceAccessToken.where((row) => row.tokenHash.eq(tokenHash)).first();
  const api = access
    ? null
    : await database.orm.platform.ServiceApiToken.where((row) => row.tokenHash.eq(tokenHash)).first();
  if ((!access || access.revokedAt || access.expiresAt < new Date()) && (!api || api.revokedAt)) {
    throw new ProcedureError("invalid_token");
  }

  const clientId = access?.clientId ?? api!.clientId;
  const found = await database.orm.platform.ServiceClient.where((row) => row.id.eq(clientId)).first();
  if (!found || found.revokedAt) throw new ProcedureError("invalid_token");
  const client = found;
  const tenantId = client.tenantId;

  const scopes = access
    ? new Set(access.scope.split(/\s+/).filter(Boolean))
    : await clientScopes(client.id);
  if (!hasScope(scopes, args.resource)) throw new ProcedureError("insufficient_scope");

  const allowedOrgs = await clientOrgIds(client.id);
  if (allowedOrgs.size === 0) {
    if (args.resource === "directory") return { complete: true };
    return { data: [], next_cursor: null, complete: true };
  }

  let orgIds = allowedOrgs;
  if (access) {
    const memberships = await loadMemberships(tenantId);
    const today = new Date().toISOString().slice(0, 10);
    const personOrgs = new Set(
      memberships
        .filter((row) => row.person_id === access.userId && membershipStatus(row, today) === "active")
        .map((row) => String(row.organization_id)),
    );
    orgIds = new Set([...allowedOrgs].filter((id) => personOrgs.has(id)));
  }

  const limit = Math.min(Math.max(args.limit, 1), 200);
  const memberships = await loadMemberships(tenantId);

  async function list(resource: string): Promise<Page> {
    let rows: Row[] = [];
    if (resource === "people") rows = await publishPeople(tenantId, orgIds, memberships);
    else if (resource === "organizations") rows = await publishOrganizations(tenantId, orgIds);
    else if (resource === "roles") rows = await publishRoles(tenantId);
    else if (resource === "memberships") rows = await publishMemberships(tenantId, orgIds);
    else if (resource === "positions") rows = await publishPositions(tenantId, orgIds);
    else throw new ProcedureError("not_found");
    return pageRows(afterSince(rows, args.updatedSince, args.snapshot), args.cursor, limit);
  }

  if (args.resource === "directory") {
    const pages: Record<string, Page> = {};
    let complete = true;
    for (const [resource, scope] of Object.entries(RESOURCE_SCOPE)) {
      if (!scopes.has(scope)) continue;
      const page = await list(resource);
      // Directory pages are capped at 200 and ignore cursor/updated_since.
      const capped = pageRows(page.data, null, 200);
      pages[resource] = capped;
      if (!capped.complete) complete = false;
    }
    return { ...pages, complete };
  }

  return list(args.resource);
}
