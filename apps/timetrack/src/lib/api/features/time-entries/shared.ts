import { type Prisma } from "@/lib/prisma-types";
import { type Access, type Account } from "@/lib/api/access";
import { volunteerConnectedTo } from "@/lib/api/features/connections";
import { readPreferences } from "@/lib/api/features/tenants";
import { forbidden, notFound, validation } from "@/lib/api/errors";
import {
  asDateOnly,
  hoursFromMinutes,
  inKindFromMinutes,
} from "@/lib/api/json";
import {
  assertCanWriteUserEntry,
  assertLogTarget,
  assertProject,
  assertTaskCategory,
  tags as tagIdsFor,
} from "@/lib/api/features/entry-rules";
import { sendEmail } from "@/lib/api/mail";
import { appUrl } from "@/lib/api/security";
import { prisma } from "@/lib/prisma";

export type Mode = "Punch" | "Duration" | "Total";

export type EntryPlacement = {
  tenantId: string;
  organizationId: string | null;
  projectId: string | null;
  taskCategoryId: string | null;
  description: string | null;
  tagIds: string[];
  sourceRef: string | null;
};

export const entryInclude = { tags: { select: { tagId: true, tag: { select: { tenantId: true } } } } } as const;
export type EntryRow = Prisma.UserTimeEntryGetPayload<{ include: typeof entryInclude }>;

export function timeEntryJson(entry: EntryRow) {
  return {
    id: entry.id,
    userId: entry.userId,
    enteredByUserId: entry.enteredByUserId,
    tenantId: entry.tenantId,
    organizationId: entry.organizationId,
    projectId: entry.projectId,
    taskCategoryId: entry.taskCategoryId,
    hourlyRateId: entry.hourlyRateId,
    mode: entry.mode,
    startedAt: entry.startedAt?.toISOString() ?? null,
    endedAt: entry.endedAt?.toISOString() ?? null,
    durationMinutes: entry.durationMinutes,
    occurredOn: asDateOnly(entry.occurredOn),
    description: entry.description,
    hourlyRate: Number(entry.hourlyRate),
    inKindValue: entry.inKindValue === null ? null : Number(entry.inKindValue),
    createdAt: entry.createdAt.toISOString(),
    sourceRef: entry.sourceRef,
    tagIds: entry.tags.map((row: { tagId: string }) => row.tagId).sort(),
  };
}

export function timeZoneOf(user: Account) {
  return user.profile?.timezone?.trim() ? user.profile.timezone : "UTC";
}

export async function hasOpenPunch(tx: Prisma.TransactionClient, userId: string, tenantId?: string) {
  return (await tx.userTimeEntry.count({ where: { userId, mode: "Punch", endedAt: null, ...(tenantId ? { tenantId } : {}) } })) > 0;
}

export async function timeEditingAllowed(tenantId: string) {
  const tenant = await prisma.tenant.findUnique({
    where: { id: tenantId },
    select: { preferences: true },
  });
  return readPreferences(tenant?.preferences).allowTimeEntryEditing;
}

export function assertHandwrittenClassified(mode: Mode, projectId: string | null, taskCategoryId: string | null) {
  if (mode === "Punch") return;
  if (!projectId || !taskCategoryId) {
    validation("Choose a project and a task category.");
  }
}

export function entryInKind(rateType: string, minutes: number | null, hourlyRate: number) {
  if (minutes === null) return null;
  if (rateType === "Paid") return 0;
  return inKindFromMinutes(minutes, hourlyRate);
}

export async function assertPlacementRules(access: Access, userId: string, placement: EntryPlacement) {
  await assertCanWriteUserEntry(access, userId, placement.tenantId, placement.organizationId);
  await assertLogTarget(access, userId, placement.tenantId, placement.organizationId);
  if (placement.projectId) {
    await assertProject(access, userId, placement.tenantId, placement.organizationId, placement.projectId);
  }
  if (placement.taskCategoryId) {
    await assertTaskCategory(placement.tenantId, placement.taskCategoryId);
  }
  return tagIdsFor(placement.tenantId, placement.tagIds);
}

export function newEntry(
  access: Access,
  userId: string,
  placement: EntryPlacement,
  mode: Mode,
  hourlyRateId: string,
  hourlyRate: number,
  tagIds: string[],
) {
  return {
    userId,
    enteredByUserId: access.actorUserId,
    tenantId: placement.tenantId,
    organizationId: placement.organizationId,
    projectId: placement.projectId,
    taskCategoryId: placement.taskCategoryId,
    hourlyRateId,
    mode,
    description: placement.description,
    hourlyRate,
    sourceRef: placement.sourceRef,
    tags: { create: tagIds.map((tagId) => ({ tagId })) },
  };
}

export async function owned(access: Access, entryId: string, write: boolean) {
  const pinned = await access.pinnedTenant();
  const entry = await prisma.userTimeEntry.findUnique({ where: { id: entryId }, include: entryInclude });
  if (!entry || (pinned && entry.tenantId !== pinned.id)) {
    notFound();
  }

  if (access.isApiKey) {
    await access.requireTenant(entry.tenantId, write);
    return entry;
  }

  // Your own hours stay readable after you leave. Changing them, or reaching entries you logged
  // for someone else, needs a current membership.
  if (entry.userId === access.actorUserId && (!write || (await access.isActiveMember(entry.tenantId)))) {
    return entry;
  }

  if (
    (entry.enteredByUserId === access.actorUserId &&
      (await access.isActiveMember(entry.tenantId)) &&
      (await access.can(entry.tenantId, "log_member_time", entry.organizationId))) ||
    access.isSuperAdmin ||
    (await access.isOrgAdmin(entry.tenantId)) ||
    (entry.organizationId !== null && (await access.isOrganizationAdmin(entry.organizationId))) ||
    (await volunteerConnectedTo(access, entry.tenantId, entry.userId))
  ) {
    return entry;
  }

  forbidden();
}

function entryDateLabel(dates: Date[]) {
  const format = (date: Date) =>
    date.toLocaleDateString("en-US", { timeZone: "UTC", weekday: "short", month: "short", day: "numeric", year: "numeric" });
  const sorted = [...dates].sort((a, b) => a.getTime() - b.getTime());
  const first = format(sorted[0]);
  const last = format(sorted[sorted.length - 1]);
  return first === last ? first : `${first} – ${last}`;
}

/** One "hours logged" mail per save. A failed send never undoes the saved time. */
export async function notifyLoggedTime(userId: string, rows: EntryRow[]) {
  const saved = rows.filter(
    (row) => row.durationMinutes !== null && !(!row.projectId && !row.taskCategoryId && !row.organizationId),
  );
  const minutes = saved.reduce((sum, row) => sum + (row.durationMinutes ?? 0), 0);
  if (saved.length === 0 || minutes <= 0) return;
  const tenantId = saved[0].tenantId;
  const [user, tenant] = await Promise.all([
    prisma.user.findUnique({ where: { id: userId }, select: { email: true, profile: { select: { firstName: true } } } }),
    prisma.tenant.findUnique({ where: { id: tenantId }, select: { name: true, slug: true } }),
  ]);
  if (!user?.email || !tenant) return;
  await sendEmail({
    to: user.email,
    tenantId,
    for: "LoggedTime",
    context: {
      user: { firstName: user.profile?.firstName || "there" },
      tenant: { name: tenant.name },
      entry: {
        hours: String(hoursFromMinutes(minutes)),
        date: entryDateLabel(saved.map((row) => row.occurredOn)),
        url: appUrl("/log", tenant.slug),
      },
    },
  }).catch(() => undefined);
}
