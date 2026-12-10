export const selectedTenantCookie = "mc-tenant";
export const voluntimeTenantCookie = "clocked-in-org";

type CookieReader = {
  get(name: string): { value: string } | undefined;
};

export function readSelectedTenantId(jar: CookieReader | null | undefined) {
  if (!jar) return null;
  return jar.get(selectedTenantCookie)?.value || jar.get(voluntimeTenantCookie)?.value || null;
}

export function selectedTenantCookieOptions() {
  return {
    httpOnly: true,
    sameSite: "lax" as const,
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 60 * 60 * 24 * 365,
  };
}
