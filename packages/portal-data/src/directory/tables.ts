import { getDb } from "@mc/db";
import { finishRows, matchesFilters as matches } from "../query-rows";
import { activeView } from "../view-as";
import { DirectoryError, type DirectoryRequest, type Row, audit, tenantFor } from "./shared";
import { rowsFor } from "./load";
import { peopleByFilter, requireDirectoryAdmin } from "./access";
import { allocateOrganizationSlug } from "../org-route";

// Table reads and writes (select, insert, update) routed through the directory.

export function finish(rows: Row[], request: DirectoryRequest) {
  return finishRows(rows, request);
}

export async function insertOrganization(actorId: string, tenantId: string, payload: Row) {
  const name = String(payload.name ?? "").trim();
  const shortName = String(payload.short_name ?? "").trim();
  const kind = String(payload.kind ?? "ao");
  if (!name || !shortName) throw new DirectoryError("invalid", "23502");
  if (kind !== "society" && kind !== "ao") throw new DirectoryError("invalid", "23514");
  let created;
  try {
    created = await getDb().orm.platform.Organization.create({
      tenantId,
      name,
      shortName,
      slug: String(payload.slug ?? "").trim() || (await allocateOrganizationSlug(tenantId, name)),
      kind,
      active: payload.active !== false,
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : "duplicate";
    if (/unique|duplicate/i.test(message)) throw new DirectoryError("duplicate", "23505");
    throw error;
  }
  await audit({
    tenantId,
    actorId,
    organizationId: created.id,
    action: "insert",
    tableName: "organizations",
    recordId: created.id,
    after: payload,
  });
  return created;
}

export async function insertMembership(actorId: string, payload: Row) {
  const organization = await getDb()
    .orm.platform.Organization.where((row) => row.id.eq(String(payload.organization_id)))
    .first();
  const tenantId = await tenantFor(actorId);
  if (!organization || organization.tenantId !== tenantId) throw new DirectoryError("not_allowed", "42501");
  const role = await getDb()
    .orm.platform.Role.where((row) => row.id.eq(String(payload.role_id)))
    .first();
  if (!role || (role.tenantId && role.tenantId !== tenantId)) throw new DirectoryError("not_allowed", "42501");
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

export async function insertAllowed(actorId: string, tenantId: string, payload: Row) {
  try {
    const created = await getDb().orm.platform.AllowedEmail.create({
      tenantId,
      email: String(payload.email ?? "")
        .trim()
        .toLowerCase(),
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

export async function applyUpdate(table: string, actorId: string, tenantId: string | null, current: Row, payload: Row) {
  const db = getDb();
  if (table === "people") {
    const data: Row = {};
    if ("display_name" in payload) data.name = payload.display_name;
    if ("city_of_residence" in payload) data.cityOfResidence = payload.city_of_residence;
    if ("is_sample" in payload) data.isSample = payload.is_sample;
    const updated = await db.orm.auth.User.where((row) => row.id.eq(String(current.id))).update(data);
    if (payload.display_name) {
      const profile = await db.orm.platform.UserProfile.where((row) => row.userId.eq(String(current.id))).first();
      if (profile)
        await db.orm.platform.UserProfile.where((row) => row.userId.eq(String(current.id))).update({
          displayName: String(payload.display_name),
        });
    }
    await audit({
      tenantId,
      actorId,
      action: "update",
      tableName: "people",
      recordId: String(current.id),
      before: current,
      after: payload,
    });
    return updated;
  }
  if (table === "memberships") {
    const data: Row = {};
    if ("ends_on" in payload) data.endsOn = payload.ends_on ? String(payload.ends_on).slice(0, 10) : null;
    if ("suspended_at" in payload) data.suspendedAt = payload.suspended_at ? new Date(String(payload.suspended_at)) : null;
    if ("suspension_reason" in payload) data.suspensionReason = payload.suspension_reason;
    const updated = await db.orm.platform.OrganizationMembership.where((row) => row.id.eq(String(current.id))).update(data);
    await audit({
      tenantId,
      actorId,
      action: "update",
      tableName: "memberships",
      recordId: String(current.id),
      before: current,
      after: payload,
    });
    return updated;
  }
  if (table === "allowed_emails") {
    const updated = await db.orm.platform.AllowedEmail.where((row) => row.userId.eq(String(current.person_id))).update({
      revokedAt: payload.revoked_at ? new Date(String(payload.revoked_at)) : null,
    });
    await audit({
      tenantId,
      actorId,
      action: "update",
      tableName: "allowed_emails",
      recordId: String(current.id),
      before: current,
      after: payload,
    });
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
      const filtered =
        request.table === "people" && request.filters.some((filter) => filter.field === "email" || filter.field === "id")
          ? await peopleByFilter(request.filters, actorId, tenantId)
          : rows;
      return finish(
        request.table === "people" && request.filters.some((filter) => filter.field === "email" || filter.field === "id") ? filtered : rows,
        request,
      );
    }
    if (!actorId || !tenantId) return { data: null, error: { message: "not_allowed", code: "42501" } };
    const view = await activeView(actorId);
    if (view && !view.writable) throw new DirectoryError("view_as_read_only", "42501");
    await requireDirectoryAdmin(actorId);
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
      const refreshed = (await rowsFor(request.table, tenantId)).filter((row) =>
        matches(
          row,
          request.filters.filter((filter) => filter.field !== "updated_at"),
        ),
      );
      return { data: refreshed, error: null };
    }
    return { data: null, error: { message: "not_allowed", code: "42501" } };
  } catch (error) {
    if (error instanceof DirectoryError) return { data: null, error: { message: error.message, code: error.code } };
    return { data: null, error: { message: error instanceof Error ? error.message : "Query failed" } };
  }
}
