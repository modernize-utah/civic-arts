import { ensureSuperAdmin, getDb } from "@mc/db";
import { and } from "@prisma/orm-postgres/orm-client";
import { activeView } from "../view-as";
import { DirectoryError, type DirectoryRequest, type Row, names, personRow, tenantFor } from "./shared";
import { loadMemberships, loadOrganizations, loadRoles } from "./load";

// Who the signed-in person is and what they may do: the my_access payload and first sign-in.

export async function peopleByFilter(filters: DirectoryRequest["filters"], actorId: string | null, tenantId: string | null) {
  if (!actorId) return [];
  const id = filters.find((filter) => filter.field === "id" && filter.op === "eq");
  const email = filters.find((filter) => filter.field === "email" && filter.op === "eq");
  const db = getDb();
  const user = id
    ? await db.orm.auth.User.where((row) => row.id.eq(String(id.value))).first()
    : email
      ? await db.orm.auth.User.where((row) => row.email.eq(String(email.value).trim().toLowerCase())).first()
      : null;
  if (!user) return [];
  if (user.id !== actorId && !(tenantId && (await inTenant(user.id, tenantId)))) return [];
  const profile = await db.orm.platform.UserProfile.where((row) => row.userId.eq(user.id)).first();
  return [personRow(user as Row, (profile as Row | null) ?? null)];
}

export async function accessFor(actorId: string) {
  const db = getDb();
  const user = await db.orm.auth.User.where((row) => row.id.eq(actorId)).first();
  if (!user) return null;
  const superAdmin = await ensureSuperAdmin(user);
  const profile = await db.orm.platform.UserProfile.where((row) => row.userId.eq(actorId)).first();
  const tenantId = await tenantFor(actorId);
  const memberships = await loadMemberships(tenantId);
  const orgs = await loadOrganizations(tenantId);
  const roles = await loadRoles(tenantId);
  const mine = memberships.filter((row) => row.person_id === actorId);
  const tenantMemberships = await db.orm.platform.TenantMembership.where((row) => and(row.userId.eq(actorId), row.isActive.eq(true))).all();
  const tenantRoles: Array<{ code: string | null; name: string }> = [];
  for (const membership of tenantMemberships.filter((row) => String(row.tenantId) === tenantId)) {
    const role = await db.orm.platform.Role.where((row) => row.id.eq(membership.roleId)).first();
    if (role) tenantRoles.push(role);
  }
  const isAdmin =
    superAdmin ||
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

export function viewBanner(view: NonNullable<Awaited<ReturnType<typeof activeView>>>) {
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
  const organization = view.organizationId
    ? await db.orm.platform.Organization.where((row) => row.id.eq(view.organizationId!)).first()
    : null;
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
    memberships:
      organization && role ? [{ organization: String(organization.name), short_name: organization.shortName, role: role.name }] : [],
  };
}

/** The tenant the signed-in person administers. Viewing as someone else drops administrator rights. */
export async function requireDirectoryAdmin(actorId: string | null) {
  const access = actorId ? await loadAccess(actorId) : null;
  const tenantId = actorId ? await tenantFor(actorId) : null;
  if (!access?.is_admin || !tenantId) throw new DirectoryError("not_allowed", "42501");
  return tenantId;
}

/** Whether a person belongs to the tenant, by an organization or tenant membership. */
export async function inTenant(personId: string, tenantId: string) {
  const db = getDb();
  const membership = await db.orm.platform.OrganizationMembership.where((row) =>
    and(row.userId.eq(personId), row.tenantId.eq(tenantId)),
  ).first();
  if (membership) return true;
  return Boolean(await db.orm.platform.TenantMembership.where((row) => and(row.userId.eq(personId), row.tenantId.eq(tenantId))).first());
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
  await ensureSuperAdmin(user);
  return { id: user.id as string };
}
