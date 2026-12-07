export function tenantOrigin() {
  return process.env.NEXT_PUBLIC_TENANT_ORIGIN ?? "http://localhost:3007";
}
