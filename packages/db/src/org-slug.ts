// Organization URL slugs: kebab-case of the name, unique inside the tenant.

export function slugifyOrganizationName(name: string): string {
  const slug = name
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 80);
  return slug || "organization";
}

export function orgRouteKey(org: { id: string; slug?: string | null }): string {
  return org.slug ? String(org.slug) : org.id;
}

export function findOrgByRoute<T extends { id: string; slug?: string | null; short_name?: string | null; shortName?: string | null }>(
  orgs: T[],
  param?: string | null,
): T | undefined {
  if (!param) return undefined;
  let key = param;
  try {
    key = decodeURIComponent(param);
  } catch {
    key = param;
  }
  const lower = key.toLowerCase();
  return (
    orgs.find((org) => org.id === key || String(org.slug ?? "").toLowerCase() === lower) ??
    orgs.find((org) => {
      const short = String(org.short_name ?? org.shortName ?? "");
      return short !== "" && short.toLowerCase() === lower;
    })
  );
}
