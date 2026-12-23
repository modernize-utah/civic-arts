export function adminOrigin() {
  return process.env.NEXT_PUBLIC_ADMIN_ORIGIN ?? "http://localhost:3005";
}

export function adminTenantHref(tenantId?: string) {
  const origin = adminOrigin();
  return tenantId ? `${origin}/tenants/${tenantId}` : `${origin}/tenants/new`;
}

export function adminPath(path: string) {
  return `${adminOrigin()}${path.startsWith("/") ? path : `/${path}`}`;
}

export function portalOrigin() {
  return process.env.NEXT_PUBLIC_PORTAL_ORIGIN ?? "http://localhost:3000";
}

export function portalPath(path: string) {
  return `${portalOrigin()}${path.startsWith("/") ? path : `/${path}`}`;
}
