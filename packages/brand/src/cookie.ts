export const selectedTenantCookie = "mc-tenant";
export const timetrackTenantCookie = "clocked-in-org";

type CookieReader = {
  get(name: string): { value: string } | undefined;
};

export function readSelectedTenantId(jar: CookieReader | null | undefined) {
  if (!jar) return null;
  return jar.get(selectedTenantCookie)?.value || jar.get(timetrackTenantCookie)?.value || null;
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
