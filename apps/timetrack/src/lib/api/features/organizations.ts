import { slugifyOrganizationName } from "@mc/db/org-slug";
import { type Access } from "@/lib/api/access";
import { guard } from "@/lib/api/db";
import { conflict, notFound } from "@/lib/api/errors";
import { list, page } from "@/lib/api/json";
import { type NameRequest } from "@/lib/api/features/tenants";
import { prisma } from "@/lib/prisma";

function organizationJson(organization: {
  id: string;
  tenantId: string;
  name: string;
  slug?: string | null;
  externalId?: string | null;
}) {
  return {
    id: organization.id,
    tenantId: organization.tenantId,
    name: organization.name,
    slug: organization.slug ? String(organization.slug) : slugifyOrganizationName(organization.name),
    externalId: organization.externalId ?? null,
  };
}

export async function allocateOrganizationSlug(tenantId: string, name: string, excludeId?: string) {
  const base = slugifyOrganizationName(name);
  const rows = await prisma.organization.findMany({ where: { tenantId }, select: { id: true, slug: true } });
  const taken = new Set(rows.filter((row) => row.id !== excludeId).map((row) => String(row.slug).toLowerCase()));
  if (!taken.has(base)) return base;
  for (let n = 2; n < 1000; n += 1) {
    const candidate = `${base.slice(0, Math.max(1, 80 - String(n).length - 1))}-${n}`;
    if (!taken.has(candidate)) return candidate;
  }
  throw conflict("That organization slug is already used.");
}

async function managed(access: Access, organizationId: string) {
  const organization = await prisma.organization.findUnique({ where: { id: organizationId } });
  if (!organization) {
    notFound();
  }

  await access.requireTenant(organization.tenantId, true);
  return organization;
}

export async function listOrganizations(access: Access, tenantId: string, params: URLSearchParams) {
  const paging = page(params);
  await access.requireTenant(tenantId, false);
  const organizations = await prisma.organization.findMany({
    where: { tenantId },
    orderBy: { name: "asc" },
    skip: paging.offset,
    take: paging.limit,
  });
  return list(organizations.map(organizationJson), paging);
}

export async function createOrganization(access: Access, tenantId: string, request: NameRequest) {
  const { assertTenantGroupsMutable } = await import("@/lib/api/features/external-sync");
  await assertTenantGroupsMutable(tenantId);
  await access.requireTenant(tenantId, true);
  const slug = await allocateOrganizationSlug(tenantId, request.name);
  return organizationJson(await guard(prisma.organization.create({ data: { tenantId, name: request.name, slug } })));
}

export async function getOrganization(access: Access, organizationId: string) {
  return organizationJson(await access.requireOrganization(organizationId));
}

export async function updateOrganization(access: Access, organizationId: string, request: NameRequest) {
  const organization = await managed(access, organizationId);
  const { assertTenantGroupsMutable } = await import("@/lib/api/features/external-sync");
  await assertTenantGroupsMutable(organization.tenantId);
  return organizationJson(
    await guard(prisma.organization.update({ where: { id: organizationId }, data: { name: request.name } })),
  );
}

export async function deleteOrganization(access: Access, organizationId: string) {
  const current = await managed(access, organizationId);
  const { assertTenantGroupsMutable } = await import("@/lib/api/features/external-sync");
  await assertTenantGroupsMutable(current.tenantId);
  const referenced =
    (await prisma.userTimeEntry.count({ where: { organizationId } })) > 0 ||
    (await prisma.collectiveTimeEntry.count({ where: { organizationId } })) > 0;
  if (referenced) {
    conflict("Delete the time entries first.");
  }

  await guard(prisma.organization.delete({ where: { id: organizationId } }));
}
