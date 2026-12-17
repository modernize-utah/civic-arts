import { type Prisma } from "@/lib/prisma-types";
import { type Access } from "@/lib/api/access";
import { prisma } from "@/lib/prisma";

export function unclassifiedWhere(): Prisma.UserTimeEntryWhereInput {
  return { projectId: null, taskCategoryId: null, organizationId: null, endedAt: { not: null } };
}

export async function unclassifiedIdFilter(tenantId?: string, userId?: string): Promise<Prisma.UserTimeEntryWhereInput> {
  const rows = tenantId
    ? userId
      ? await prisma.$queryRaw<{ id: string }[]>`
          SELECT id FROM voluntime.user_time_entry
          WHERE "tenantId" = ${tenantId}::uuid
            AND "userId" = ${userId}::uuid
            AND "projectId" IS NULL AND "taskCategoryId" IS NULL AND "organizationId" IS NULL
            AND "endedAt" IS NOT NULL`
      : await prisma.$queryRaw<{ id: string }[]>`
          SELECT id FROM voluntime.user_time_entry
          WHERE "tenantId" = ${tenantId}::uuid
            AND "projectId" IS NULL AND "taskCategoryId" IS NULL AND "organizationId" IS NULL
            AND "endedAt" IS NOT NULL`
    : userId
      ? await prisma.$queryRaw<{ id: string }[]>`
          SELECT id FROM voluntime.user_time_entry
          WHERE "userId" = ${userId}::uuid
            AND "projectId" IS NULL AND "taskCategoryId" IS NULL AND "organizationId" IS NULL
            AND "endedAt" IS NOT NULL`
      : await prisma.$queryRaw<{ id: string }[]>`
          SELECT id FROM voluntime.user_time_entry
          WHERE "projectId" IS NULL AND "taskCategoryId" IS NULL AND "organizationId" IS NULL
            AND "endedAt" IS NOT NULL`;
  const ids = rows.map((row) => row.id);
  return { id: { in: ids.length > 0 ? ids : ["00000000-0000-0000-0000-000000000000"] } };
}

export function isUnclassified(entry: { projectId: string | null; taskCategoryId: string | null; organizationId: string | null }) {
  return !entry.projectId && !entry.taskCategoryId && !entry.organizationId;
}

export async function countUnclassified(access: Access, tenantId: string) {
  await access.requireTenant(tenantId, false);
  const visibility = await access.visibility(tenantId);
  const filter = await unclassifiedIdFilter(
    tenantId,
    visibility.kind === "self" ? access.actorUserId : undefined,
  );
  if (visibility.kind === "organizations") {
    return prisma.userTimeEntry.count({
      where: {
        tenantId,
        OR: [{ organizationId: { in: visibility.organizationIds } }, { userId: access.actorUserId }],
        ...filter,
      },
    });
  }
  return prisma.userTimeEntry.count({ where: { tenantId, ...filter } });
}
