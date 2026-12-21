import { ensureSuperAdmin, getDb } from "@mc/db";
import { and } from "@prisma/orm-postgres/orm-client";
import { ProcedureError, day, today } from "./procedure-context";
import { resolveTenantId } from "./tenant";

export type ActiveView = {
  id: string;
  mode: "role" | "person";
  personId: string;
  roleId: string | null;
  organizationId: string | null;
  positionId: string | null;
  label: string;
  writable: boolean;
  expiresAt: Date;
};

const viewAsPositions = new Set(["Chair", "Vice Chair"]);

function environment() {
  return process.env.APP_ENV === "development" ? "development" : "production";
}

export async function personIsAdmin(userId: string) {
  const db = getDb();
  const user = await db.orm.auth.User.where((row) => row.id.eq(userId)).first();
  if (!user || user.standInForId) return false;
  if (await ensureSuperAdmin(user)) return true;
  const tenantId = await resolveTenantId(userId);
  const tenantMemberships = await db.orm.platform.TenantMembership.where((row) => and(row.userId.eq(userId), row.isActive.eq(true))).all();
  for (const membership of tenantMemberships.filter((row) => String(row.tenantId) === tenantId)) {
    const role = await db.orm.platform.Role.where((row) => row.id.eq(membership.roleId)).first();
    if (role?.code === "ADMIN" || role?.name === "Admin" || role?.name === "Administrator") return true;
  }
  const memberships = await db.orm.platform.OrganizationMembership.where((row) => row.userId.eq(userId)).all();
  for (const membership of memberships) {
    if (!membershipOpen(membership)) continue;
    const grants = await db.orm.platform.RolePermission.where((row) => row.roleId.eq(membership.roleId)).all();
    if (grants.some((grant) => grant.allowed && grant.permissionKey === "system.admin")) return true;
  }
  return false;
}

function membershipOpen(row: { startsOn?: unknown; endsOn?: unknown; suspendedAt?: unknown }) {
  if (row.suspendedAt) return false;
  const starts = day(row.startsOn);
  const ends = day(row.endsOn);
  const on = today();
  return Boolean(starts && starts <= on && (!ends || ends >= on));
}

export async function personHasAccess(userId: string) {
  const db = getDb();
  const memberships = await db.orm.platform.OrganizationMembership.where((row) => row.userId.eq(userId)).all();
  for (const membership of memberships) {
    if (!membershipOpen(membership)) continue;
    const organization = await db.orm.platform.Organization.where((row) => row.id.eq(membership.organizationId)).first();
    const role = await db.orm.platform.Role.where((row) => row.id.eq(membership.roleId)).first();
    if (organization?.active && role?.active) return true;
  }
  return false;
}

export async function activeView(adminId: string): Promise<ActiveView | null> {
  if (!(await personIsAdmin(adminId))) return null;
  const db = getDb();
  const sessions = await db.orm.platform.ViewAsSession.where((row) => row.adminId.eq(adminId)).all();
  const open = sessions
    .filter((row) => !row.endedAt && row.expiresAt > new Date())
    .sort((left, right) => right.startedAt.getTime() - left.startedAt.getTime());
  const session = open[0];
  if (!session) return null;
  if (session.mode === "person" && (!(await personHasAccess(session.personId)) || (await personIsAdmin(session.personId)))) return null;
  return {
    id: session.id,
    mode: session.mode === "role" ? "role" : "person",
    personId: session.personId,
    roleId: session.roleId,
    organizationId: session.organizationId,
    positionId: session.positionId,
    label: session.label,
    writable: session.writable,
    expiresAt: session.expiresAt,
  };
}

export async function endView(adminId: string, reason: "stopped" | "replaced" | "signed_out") {
  const db = getDb();
  const sessions = await db.orm.platform.ViewAsSession.where((row) => row.adminId.eq(adminId)).all();
  for (const session of sessions.filter((row) => !row.endedAt)) {
    await db.orm.platform.ViewAsSession.where((row) => row.id.eq(session.id)).update({ endedAt: new Date(), endReason: reason });
  }
}

async function displayName(userId: string) {
  const db = getDb();
  const profile = await db.orm.platform.UserProfile.where((row) => row.userId.eq(userId)).first();
  if (profile?.displayName) return String(profile.displayName);
  const user = await db.orm.auth.User.where((row) => row.id.eq(userId)).first();
  return user?.name || "Member";
}

export async function startViewAs(actorId: string | null, args: Record<string, unknown>, mode: "role" | "person") {
  if (!actorId || !(await personIsAdmin(actorId))) throw new ProcedureError("not_allowed", "42501");
  const db = getDb();
  const tenantId = await resolveTenantId(actorId);
  if (!tenantId) throw new ProcedureError("not_allowed", "42501");
  const expiresAt = new Date(Date.now() + 60 * 60 * 1000);
  if (mode === "person") {
    const personId = String(args.p_person ?? "");
    if (personId === actorId) throw new ProcedureError("self");
    const person = personId ? await db.orm.auth.User.where((row) => row.id.eq(personId)).first() : null;
    if (!person || person.standInForId || !(await personHasAccess(personId))) throw new ProcedureError("bad_person");
    if (await personIsAdmin(personId)) throw new ProcedureError("admin_person");
    await endView(actorId, "replaced");
    const label = await displayName(personId);
    await db.orm.platform.ViewAsSession.create({
      tenantId: tenantId,
      adminId: actorId,
      mode: "person",
      personId,
      label,
      writable: false,
      environment: environment(),
      expiresAt,
    });
    return { label, writable: false, expires_at: expiresAt.toISOString() };
  }

  const roleId = String(args.p_role ?? "");
  const organizationId = String(args.p_org ?? "");
  const positionId = args.p_position ? String(args.p_position) : null;
  const role = roleId ? await db.orm.platform.Role.where((row) => row.id.eq(roleId)).first() : null;
  if (!role?.active) throw new ProcedureError("bad_role");
  const grants = await db.orm.platform.RolePermission.where((row) => row.roleId.eq(role.id)).all();
  if (grants.some((grant) => grant.allowed && grant.permissionKey === "system.admin")) throw new ProcedureError("admin_role");
  const organization = organizationId ? await db.orm.platform.Organization.where((row) => row.id.eq(organizationId)).first() : null;
  if (!organization?.active || organization.tenantId !== tenantId || (role.scope === "society") !== (organization.kind === "society")) {
    throw new ProcedureError("bad_org");
  }
  let positionName = "";
  if (positionId) {
    const position = await db.orm.portal.Position.where((row) => row.id.eq(positionId)).first();
    if (organization.kind !== "ao" || !position?.active || position.tenantId !== tenantId || !viewAsPositions.has(position.name)) {
      throw new ProcedureError("bad_position");
    }
    positionName = position.name;
  }
  await endView(actorId, "replaced");
  const label = `${role.name}${positionName ? ` (${positionName})` : ""} in ${organization.shortName}`;
  const adminName = await displayName(actorId);
  const previewName = `Preview: ${label} (by ${adminName})`;
  const existing = await db.orm.auth.User.where((row) => row.standInForId.eq(actorId)).first();
  const standIn = existing
    ? await db.orm.auth.User.where((row) => row.id.eq(existing.id)).update({ name: previewName })
    : await db.orm.auth.User.create({
        name: previewName,
        email: `stand-in-${actorId}@preview.invalid`,
        isSample: true,
        standInForId: actorId,
        createdById: actorId,
      });
  if (!standIn) throw new ProcedureError("not_allowed", "42501");
  await db.orm.platform.ViewAsSession.create({
    tenantId: tenantId,
    adminId: actorId,
    mode: "role",
    personId: standIn.id,
    roleId: role.id,
    organizationId: organization.id,
    positionId,
    label,
    writable: environment() === "development",
    environment: environment(),
    expiresAt,
  });
  return { label, writable: environment() === "development", expires_at: expiresAt.toISOString() };
}

export async function stopViewAs(actorId: string | null, args: Record<string, unknown>) {
  if (!actorId) return { stopped: 0 };
  const reason = args.p_reason === "signed_out" ? "signed_out" : "stopped";
  const db = getDb();
  const sessions = await db.orm.platform.ViewAsSession.where((row) => row.adminId.eq(actorId)).all();
  const open = sessions.filter((row) => !row.endedAt);
  await endView(actorId, reason);
  return { stopped: open.length };
}
