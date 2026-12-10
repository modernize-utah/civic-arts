import { getDb } from "@mc/db";
import { and } from "@prisma/orm-postgres/orm-client";
import { loadAccess } from "./directory";
import { activeView } from "./view-as";

export type Row = Record<string, unknown>;
export type Database = ReturnType<typeof getDb>;

export class ProcedureError extends Error {
  code?: string;
  constructor(message: string, code = "P0001") {
    super(message);
    this.code = code;
  }
}

export type Actor = {
  actorId: string;
  realActorId: string;
  db: Database;
  isAdmin: boolean;
  tenantId: string | null;
  view: {
    mode: "role" | "person";
    roleId: string | null;
    organizationId: string | null;
    positionId: string | null;
    writable: boolean;
  } | null;
};

export function blank(value: unknown) {
  const text = String(value ?? "").trim();
  return text ? text : null;
}

export function text(value: unknown) {
  return value == null ? "" : String(value);
}

export function integer(value: unknown) {
  const number = Number(value);
  return Number.isInteger(number) ? number : null;
}

export function day(value: unknown) {
  if (value == null || value === "") return null;
  if (value instanceof Date) return value.toISOString().slice(0, 10);
  const textValue = String(value);
  return textValue.length >= 10 ? textValue.slice(0, 10) : textValue;
}

export function sameInstant(left: unknown, right: unknown) {
  if (right == null || right === "") return false;
  const a = new Date(String(left)).getTime();
  const b = new Date(String(right)).getTime();
  return Number.isFinite(a) && a === b;
}

export function today() {
  return new Date().toISOString().slice(0, 10);
}

export async function context(actorId: string | null): Promise<Actor> {
  if (!actorId) throw new ProcedureError("not_allowed", "42501");
  const access = await loadAccess(actorId);
  if (!access) throw new ProcedureError("not_allowed", "42501");
  const db = getDb();
  const view = await activeView(actorId);
  const membership = await db.orm.platform.TenantMembership.where((row) => and(row.userId.eq(actorId), row.isActive.eq(true))).first();
  return {
    actorId: view?.personId ?? actorId,
    realActorId: actorId,
    db,
    isAdmin: view ? false : Boolean(access.is_admin),
    tenantId: membership?.tenantId ? String(membership.tenantId) : null,
    view: view
      ? { mode: view.mode, roleId: view.roleId, organizationId: view.organizationId, positionId: view.positionId, writable: view.writable }
      : null,
  };
}

export function requireAdmin(actor: { isAdmin: boolean }) {
  if (!actor.isAdmin) throw new ProcedureError("not_allowed", "42501");
}

export function requireTenant(actor: { tenantId: string | null }) {
  if (!actor.tenantId) throw new ProcedureError("not_allowed", "42501");
  return actor.tenantId;
}

function membershipOpen(row: { endsOn?: unknown; suspendedAt?: unknown }) {
  if (row.suspendedAt) return false;
  const ends = day(row.endsOn);
  return !ends || ends >= today();
}

export async function permissionKeys(actor: Actor, organizationId: string) {
  const memberships = await actor.db.orm.platform.OrganizationMembership.where((row) =>
    and(row.userId.eq(actor.actorId), row.organizationId.eq(organizationId)),
  ).all();
  const keys = new Set<string>();
  for (const membership of memberships.filter(membershipOpen)) {
    const grants = await actor.db.orm.platform.RolePermission.where((row) => row.roleId.eq(membership.roleId)).all();
    for (const grant of grants) if (grant.allowed) keys.add(grant.permissionKey);
  }
  const viewedRoleId = actor.view?.mode === "role" && actor.view.organizationId === organizationId ? actor.view.roleId : null;
  if (viewedRoleId) {
    const grants = await actor.db.orm.platform.RolePermission.where((row) => row.roleId.eq(viewedRoleId)).all();
    for (const grant of grants) if (grant.allowed) keys.add(grant.permissionKey);
  }
  return keys;
}

async function societyCanEnter(actor: Actor) {
  if (!actor.tenantId) return false;
  const organizations = await actor.db.orm.platform.Organization.where((row) => row.tenantId.eq(actor.tenantId!)).all();
  for (const organization of organizations.filter((row) => row.active && row.kind === "society")) {
    if ((await permissionKeys(actor, organization.id)).has("reports.enter")) return true;
  }
  return false;
}

export async function canEnterReports(actor: Actor, organizationId: string) {
  if (actor.isAdmin) return true;
  if ((await permissionKeys(actor, organizationId)).has("reports.enter")) return true;
  return societyCanEnter(actor);
}

export async function canSubmitReports(actor: Actor, organizationId: string) {
  if (actor.isAdmin) return true;
  return (await permissionKeys(actor, organizationId)).has("reports.submit");
}

export async function canSeeReports(actor: Actor, organizationId: string) {
  return (await canEnterReports(actor, organizationId)) || (await canSubmitReports(actor, organizationId));
}

export async function organizationFor(actor: Actor, organizationId: string) {
  const organization = await actor.db.orm.platform.Organization.where((row) => row.id.eq(organizationId)).first();
  if (!organization || (actor.tenantId && organization.tenantId !== actor.tenantId)) throw new ProcedureError("not_allowed", "42501");
  return organization;
}

export async function requireReports(actor: Actor, organizationId: string, mode: "enter" | "submit" | "see") {
  const allowed =
    mode === "enter"
      ? await canEnterReports(actor, organizationId)
      : mode === "submit"
        ? await canSubmitReports(actor, organizationId)
        : await canSeeReports(actor, organizationId);
  if (!allowed) throw new ProcedureError("not_allowed", "42501");
  return organizationFor(actor, organizationId);
}

export type Handler = (actorId: string | null, args: Row) => Promise<unknown>;
