import { getDb } from "@mc/db";
import { sameValue as same } from "../query-rows";
import { DirectoryError, type Row, audit, codeFrom, iso, names, tenantFor } from "./shared";
import { loadMemberships } from "./load";
import { insertAllowed, insertMembership } from "./tables";
import { inTenant, loadAccess, requireDirectoryAdmin } from "./access";

// Directory procedures: register_person, save_role, set_contact_details, bulk_assign, person_history.

export async function registerPerson(actorId: string, args: Row) {
  const tenantId = await requireDirectoryAdmin(actorId);
  const email = String(args.p_email ?? "")
    .trim()
    .toLowerCase();
  const display = String(args.p_display_name ?? "").trim();
  if (!email || !display) throw new DirectoryError("invalid", "23502");
  const existing = await getDb()
    .orm.auth.User.where((row) => row.email.eq(email))
    .first();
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

export async function saveRole(actorId: string, args: Row) {
  const tenantId = await requireDirectoryAdmin(actorId);
  const db = getDb();
  const name = String(args.p_name ?? "").trim();
  const level = String(args.p_scope ?? "");
  if (!name || (level !== "society" && level !== "ao")) throw new DirectoryError("invalid", "23502");
  const permissions = Array.isArray(args.p_permissions) ? args.p_permissions.map(String) : [];
  let roleId = args.p_role ? String(args.p_role) : "";
  if (roleId) {
    const current = await db.orm.platform.Role.where((row) => row.id.eq(roleId)).first();
    if (!current || current.tenantId !== tenantId) throw new DirectoryError("not_allowed", "42501");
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
  await audit({
    tenantId,
    actorId,
    action: args.p_role ? "update" : "insert",
    tableName: "roles",
    recordId: roleId,
    after: { name, scope: level },
  });
  return roleId;
}

export async function setContact(actorId: string, args: Row) {
  const personId = String(args.p_person ?? "");
  if (personId !== actorId) {
    const tenantId = await requireDirectoryAdmin(actorId);
    if (!(await inTenant(personId, tenantId))) throw new DirectoryError("not_allowed", "42501");
  }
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

export async function bulkAssign(actorId: string, args: Row) {
  await requireDirectoryAdmin(actorId);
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
      await insertMembership(actorId, {
        person_id: id,
        organization_id: args.p_organization,
        role_id: args.p_role,
        starts_on: args.p_starts_on,
        created_by: actorId,
      });
      added.push(id);
    } catch {
      skipped.push(id);
    }
  }
  return { added, skipped };
}

export async function personHistory(actorId: string, personId: string) {
  const tenantId = await requireDirectoryAdmin(actorId);
  const events = await getDb()
    .orm.platform.AuditEvent.where((row) => row.tenantId.eq(tenantId))
    .orderBy((row) => row.occurredAt.desc())
    .all();
  const mine = events.filter((event) => event.recordId === personId || (event.after as Row | null)?.person_id === personId);
  const rows: Record<string, unknown>[] = [];
  for (const event of mine) {
    const actor = event.actorUserId
      ? await getDb()
          .orm.auth.User.where((row) => row.id.eq(event.actorUserId!))
          .first()
      : null;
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

export const directoryRpcs = new Set(["my_access", "register_person", "save_role", "set_contact_details", "bulk_assign", "person_history"]);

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
