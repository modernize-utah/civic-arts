import "server-only";
import { cookies } from "next/headers";
import { readSession } from "@mc/auth";
import { brandForSubject } from "./data";
import { brandCss, defaultTheme } from "./theme";

export { brandForSubject, createMyTenant, deleteMyTenant, ensureVoluntimeUser, getMyTenant, listMyTenants, updateMyTenant, uploadMyLogo } from "./data";
export type { TenantInput, TenantRecord } from "./data";

export async function brandForCookie(clientId = process.env.AUTH_CLIENT_ID ?? "portal") {
  try {
    const jar = await cookies();
    const session = await readSession({
      issuer: process.env.AUTH_ISSUER ?? "http://localhost:3002",
      clientId,
      cookieHeader: jar.getAll().map((cookie) => `${cookie.name}=${cookie.value}`).join("; "),
    });
    const brand = session ? await brandForSubject(session.sub) : { theme: defaultTheme, mark: null, wordmark: null, wordmarkOnLight: null };
    return { ...brand, css: brandCss(brand.theme) };
  } catch {
    return { css: brandCss(defaultTheme), theme: defaultTheme, mark: null, wordmark: null, wordmarkOnLight: null };
  }
}
