import { type Prisma } from "@/lib/prisma-types";
import { type Access } from "@/lib/api/access";
import { volunteerConnectedTenantIds } from "@/lib/api/features/connections";
import { forbidden, notFound } from "@/lib/api/errors";
import { list, page, queryDate, queryUuid } from "@/lib/api/json";
import { prisma } from "@/lib/prisma";
import { entryInclude, owned, timeEntryJson } from "./shared";
import { unclassifiedIdFilter } from "./unclassified";

export async function listTimeEntries(access: Access, userId: string, params: URLSearchParams) {
  const paging = page(params);
  const pinned = await access.pinnedTenant();
  const requestedTenantId = queryUuid(params, "tenantId");
  if (pinned && requestedTenantId !== undefined && requestedTenantId !== pinned.id) {
    notFound();
  }
  const tenantId = requestedTenantId ?? pinned?.id;
  const organizationId = queryUuid(params, "organizationId");
  const from = queryDate(params, "from");
  const to = queryDate(params, "to");
  let visible: string[] | null = null;
  if (access.isApiKey) {
    visible = await access.activeTenantIds();
  } else if (access.actorUserId !== userId && !access.isSuperAdmin) {
    const shared = new Set(await access.sharedTenantIds(userId));
    const readable = new Set(await access.tenantsWhereCallerCanReadOthers());
    const connected = new Set(await volunteerConnectedTenantIds(access, userId));
    visible = [...shared].filter((id) => readable.has(id) || connected.has(id));
    if (visible.length === 0) {
      forbidden();
    }
  }

  if ((await prisma.user.count({ where: { id: userId } })) === 0) {
    notFound();
  }

  if (visible !== null && tenantId !== undefined && !visible.includes(tenantId)) {
    forbidden();
  }

  const where: Prisma.UserTimeEntryWhereInput = { userId };
  const and: Prisma.UserTimeEntryWhereInput[] = [];
  if (visible !== null) {
    and.push({ tenantId: { in: visible } });
  }

  if (tenantId !== undefined) {
    and.push({ tenantId });
  }

  const projectId = queryUuid(params, "projectId");
  const taskCategoryId = queryUuid(params, "taskCategoryId");
  if (organizationId !== undefined) {
    and.push({ organizationId });
  }
  if (projectId !== undefined) {
    and.push({ projectId });
  }
  if (taskCategoryId !== undefined) {
    and.push({ taskCategoryId });
  }

  if (from !== undefined) {
    and.push({ occurredOn: { gte: from } });
  }

  if (to !== undefined) {
    and.push({ occurredOn: { lte: to } });
  }

  if (params.get("unclassified") === "1") {
    and.push(await unclassifiedIdFilter(tenantId, userId));
  }

  const entries = await prisma.userTimeEntry.findMany({
    where: and.length > 0 ? { ...where, AND: and } : where,
    include: entryInclude,
    orderBy: [{ occurredOn: "desc" }, { startedAt: "desc" }],
    skip: paging.offset,
    take: paging.limit,
  });
  return list(entries.map(timeEntryJson), paging);
}

export async function listTenantTimeEntries(access: Access, tenantId: string, params: URLSearchParams) {
  const paging = page(params);
  await access.requireTenant(tenantId, false);
  const organizationId = queryUuid(params, "organizationId");
  const projectId = queryUuid(params, "projectId");
  const taskCategoryId = queryUuid(params, "taskCategoryId");
  const userId = queryUuid(params, "userId");
  const from = queryDate(params, "from");
  const to = queryDate(params, "to");
  const and: Prisma.UserTimeEntryWhereInput[] = [];
  const visibility = await access.visibility(tenantId);
  if (visibility.kind === "self") {
    and.push({ userId: access.actorUserId });
  } else if (visibility.kind === "organizations") {
    if (organizationId !== undefined && !visibility.organizationIds.includes(organizationId)) {
      forbidden();
    }
    if (organizationId === undefined) {
      and.push({
        OR: [{ organizationId: { in: visibility.organizationIds } }, { userId: access.actorUserId }],
      });
    }
  }
  if (organizationId !== undefined) {
    and.push({ organizationId });
  }
  if (projectId !== undefined) {
    and.push({ projectId });
  }
  if (taskCategoryId !== undefined) {
    and.push({ taskCategoryId });
  }
  if (userId !== undefined) {
    and.push({ userId });
  }
  if (from !== undefined) {
    and.push({ occurredOn: { gte: from } });
  }
  if (to !== undefined) {
    and.push({ occurredOn: { lte: to } });
  }
  if (params.get("unclassified") === "1") {
    and.push(await unclassifiedIdFilter(tenantId));
  }

  const entries = await prisma.userTimeEntry.findMany({
    where: and.length > 0 ? { tenantId, AND: and } : { tenantId },
    include: entryInclude,
    orderBy: [{ occurredOn: "desc" }, { startedAt: "desc" }],
    skip: paging.offset,
    take: paging.limit,
  });
  return list(entries.map(timeEntryJson), paging);
}

export async function getTimeEntry(access: Access, entryId: string) {
  return timeEntryJson(await owned(access, entryId, false));
}
