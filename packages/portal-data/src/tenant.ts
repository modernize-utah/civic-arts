import { readSelectedTenantId } from "@mc/brand/cookie";
import { getDb } from "@mc/db";
import { and } from "@prisma/orm-postgres/orm-client";
import { cookies } from "next/headers";
import { cache } from "react";

async function selectedTenantFromCookie() {
  try {
    return readSelectedTenantId(await cookies());
  } catch {
    return null;
  }
}

// The tenant every portal and admin query runs in. It is the tenant the person picked (the mc-tenant cookie,
// the same one branding reads) when they belong to it; otherwise their oldest active membership. A super
// admin with no membership works in the picked tenant, or the oldest tenant.
export async function resolveTenantId(actorId: string | null, selectedTenantId?: string | null): Promise<string | null> {
  if (!actorId) return null;
  const selected = selectedTenantId === undefined ? await selectedTenantFromCookie() : selectedTenantId;
  return tenantForActor(actorId, selected);
}

const tenantForActor = cache(async (actorId: string, selected: string | null) => {
  const db = getDb();
  const memberships = await db.orm.platform.TenantMembership.where((row) => and(row.userId.eq(actorId), row.isActive.eq(true)))
    .orderBy((row) => row.joinedAt.asc())
    .all();
  const ids = memberships.map((row) => String(row.tenantId));
  if (selected && ids.includes(selected)) return selected;
  if (ids.length) return ids[0];

  const user = await db.orm.auth.User.where((row) => row.id.eq(actorId)).first();
  if (!user?.isSuperAdmin) return null;
  if (selected) {
    const picked = await db.orm.platform.Tenant.where((row) => row.id.eq(selected)).first();
    if (picked) return String(picked.id);
  }
  const oldest = await db.orm.platform.Tenant.where((row) => row.id.isNotNull())
    .orderBy((row) => row.createdAt.asc())
    .first();
  return oldest ? String(oldest.id) : null;
});
