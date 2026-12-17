import { getDb } from "@mc/db";
import { type RowFilter, type RowOrdering } from "../query-rows";
import { resolveTenantId } from "../tenant";

// Row shapes, the directory error, and small helpers shared by the directory handlers.

export type Row = Record<string, unknown>;

export type DirectoryRequest = {
  table: string;
  action: "select" | "insert" | "update" | "delete";
  filters: RowFilter[];
  ordering: RowOrdering[];
  take?: number;
  skip?: number;
  one: boolean;
  payload: Row | Row[] | null;
};

export const tables = new Set([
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

export function iso(value: unknown) {
  if (value == null) return null;
  if (value instanceof Date) return value.toISOString();
  return String(value);
}

export function day(value: unknown) {
  const text = iso(value);
  return text ? text.slice(0, 10) : null;
}

export function names(display: string, email: string) {
  const parts = display.trim().split(/\s+/).filter(Boolean);
  const first = parts[0] || email;
  const last = parts.slice(1).join(" ") || first;
  return { firstName: first, lastName: last };
}

export function codeFrom(name: string) {
  const code = name
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "_")
    .replace(/^_|_$/g, "");
  return code || "role";
}

export function tenantFor(actorId: string | null) {
  return resolveTenantId(actorId);
}

export async function audit(input: {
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

export function personRow(user: Row, profile: Row | null): Row {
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

export function membershipRow(row: Row): Row {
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

export function membershipStatus(row: Row, today: string): "active" | "suspended" | "ended" | "upcoming" {
  const start = String(row.starts_on ?? "");
  const end = row.ends_on ? String(row.ends_on) : null;
  if (end && end < today) return "ended";
  if (start > today) return "upcoming";
  if (row.suspended_at) return "suspended";
  return "active";
}
