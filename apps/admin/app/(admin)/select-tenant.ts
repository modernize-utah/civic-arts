"use server";

import { writeSelectedTenant } from "@mc/brand/server";

export async function selectTenantAction(tenantId: string) {
  await writeSelectedTenant(tenantId);
}
