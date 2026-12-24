// Reporting period URL slugs: kebab-case of the name, unique inside the tenant.
// "items" is reserved so /reporting/items/[id] stays a static route.

import { slugifyOrganizationName } from "./org-slug";

export const RESERVED_PERIOD_SLUGS = new Set(["items"]);

export function slugifyPeriodName(name: string): string {
  const slug = slugifyOrganizationName(name);
  return slug === "organization" ? "period" : slug;
}

export function periodRouteKey(period: { id: string; slug?: string | null }): string {
  return period.slug ? String(period.slug) : period.id;
}

export function findPeriodByRoute<T extends { id: string; slug?: string | null }>(
  periods: T[],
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
  return periods.find((period) => period.id === key || String(period.slug ?? "").toLowerCase() === lower);
}

export function nextPeriodSlug(base: string, taken: Set<string>): string {
  const start = RESERVED_PERIOD_SLUGS.has(base) ? `${base}-2` : base;
  if (!taken.has(start) && !RESERVED_PERIOD_SLUGS.has(start)) return start;
  const root = RESERVED_PERIOD_SLUGS.has(base) ? base : start;
  for (let n = 2; n < 1000; n += 1) {
    const candidate = `${root.slice(0, Math.max(1, 80 - String(n).length - 1))}-${n}`;
    if (!taken.has(candidate) && !RESERVED_PERIOD_SLUGS.has(candidate)) return candidate;
  }
  throw new Error("duplicate");
}
