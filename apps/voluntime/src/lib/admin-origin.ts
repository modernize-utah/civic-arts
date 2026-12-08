export function adminTenantHref(tenantId?: string) {
  const origin = process.env.NEXT_PUBLIC_ADMIN_ORIGIN ?? "http://localhost:3005";
  return tenantId ? `${origin}/tenants/${tenantId}` : `${origin}/tenants/new`;
}
