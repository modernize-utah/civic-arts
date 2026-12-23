import { findOrgByRoute, orgRouteKey } from "@mc/db/org-slug";
import { filterParams, filtersFromSearch, type ReportFilters } from "@/lib/report-layout";

const uuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export type OrgRouteRef = { id: string; slug?: string | null; name?: string | null; shortName?: string | null };

export function organizationIdsFromSearch(
  search: { get: (key: string) => string | null },
  organizations: OrgRouteRef[],
): string[] {
  const raw = search.get("org") ?? search.get("organizationId");
  if (!raw) return [];
  const ids: string[] = [];
  for (const part of raw.split(",").map((item) => item.trim()).filter(Boolean)) {
    const found = findOrgByRoute(organizations, part);
    const id = found?.id ?? (uuid.test(part) ? part.toLowerCase() : undefined);
    if (id && !ids.includes(id)) ids.push(id);
  }
  return ids;
}

export function organizationRouteParam(organizations: OrgRouteRef[], ids: string[] | undefined) {
  if (!ids?.length) return undefined;
  return ids
    .map((id) => {
      const org = organizations.find((item) => item.id === id);
      return org ? orgRouteKey(org) : id;
    })
    .join(",");
}

export function pageFilterParams(filters: ReportFilters, organizations: OrgRouteRef[]) {
  const params = filterParams(filters);
  delete params.organizationId;
  params.org = organizationRouteParam(organizations, filters.organizationId);
  return params;
}

export function pageFiltersQuery(filters: ReportFilters, organizations: OrgRouteRef[]) {
  const params = new URLSearchParams();
  for (const [key, value] of Object.entries(pageFilterParams(filters, organizations))) {
    if (value) params.set(key, value);
  }
  return params.toString();
}

export function pageFiltersFromSearch(
  search: { get: (key: string) => string | null },
  organizations: OrgRouteRef[],
): ReportFilters {
  const filters = filtersFromSearch(search);
  const organizationId = organizationIdsFromSearch(search, organizations);
  if (organizationId.length > 0) filters.organizationId = organizationId;
  else delete filters.organizationId;
  return filters;
}

export function searchHasOrganizationRoute(search: { get: (key: string) => string | null }) {
  return Boolean(search.get("org") || search.get("organizationId"));
}
