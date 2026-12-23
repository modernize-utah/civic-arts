import "server-only";
import { refresh } from "next/cache";
import { cookies } from "next/headers";
import { readSession, sessionClientId } from "@mc/auth";
import { readSelectedTenantId, selectedTenantCookie, selectedTenantCookieOptions, timetrackTenantCookie } from "./cookie";
import { brandForSubject, listMyTenants } from "./data";
import { brandCss, defaultTheme } from "./theme";

export { brandForSubject, createMyTenant, deleteMyTenant, ensureTimetrackUser, getMyTenant, listMyTenants, updateMyTenant, uploadMyLogo } from "./data";
export type { BrandChoice, TenantInput, TenantRecord } from "./data";

const civicBrand = {
  theme: defaultTheme,
  mark: null,
  wordmark: null,
  wordmarkOnLight: null,
  tenants: [],
  selectedId: null,
  tenantName: "",
  parentWebsiteLink: "",
};

export async function brandForCookie(clientId = sessionClientId()) {
  try {
    const jar = await cookies();
    const session = await readSession({
      issuer: process.env.AUTH_ISSUER ?? "http://localhost:3002",
      clientId,
      cookieHeader: jar.getAll().map((cookie) => `${cookie.name}=${cookie.value}`).join("; "),
    });
    const brand = session ? await brandForSubject(session.sub, readSelectedTenantId(jar)) : civicBrand;
    return { ...brand, css: brandCss(brand.theme) };
  } catch {
    return { ...civicBrand, css: brandCss(defaultTheme) };
  }
}

export async function writeSelectedTenant(tenantId: string) {
  const jar = await cookies();
  const session = await readSession({
    issuer: process.env.AUTH_ISSUER ?? "http://localhost:3002",
    clientId: sessionClientId(),
    cookieHeader: jar.getAll().map((cookie) => `${cookie.name}=${cookie.value}`).join("; "),
  });
  if (!session) return;
  const tenants = await listMyTenants(session.sub);
  if (!tenants.some((tenant) => tenant.id === tenantId)) return;
  const options = selectedTenantCookieOptions();
  jar.set(selectedTenantCookie, tenantId, options);
  jar.set(timetrackTenantCookie, tenantId, options);
  refresh();
}
