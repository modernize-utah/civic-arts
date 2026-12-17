import { type Access, accountInclude } from "@/lib/api/access";
import { type Db, lockUser, transaction } from "@/lib/api/db";
import { conflict, notFound, validation } from "@/lib/api/errors";
import {
  assertCanWriteUserEntry,
  assertProject,
  assertTaskCategory,
  resolveHourlyRate,
  tags as tagIdsFor,
} from "@/lib/api/features/entry-rules";
import { localDate, or, utcNow, wholeMinutes, assertDurationMinutes } from "@/lib/api/json";
import { sendEmail } from "@/lib/api/mail";
import { appUrl } from "@/lib/api/security";
import { prisma } from "@/lib/prisma";
import type { ClockOutRequest, EntryPlacement } from "./parse";
import {
  assertPlacementRules,
  entryInKind,
  entryInclude,
  hasOpenPunch,
  newEntry,
  notifyLoggedTime,
  timeEntryJson,
  timeZoneOf,
} from "./shared";
import { isUnclassified } from "./unclassified";

function punchUserId(access: Access, userId: string | null) {
  return userId ?? (access.isApiKey ? validation("userId is required.") : access.actorUserId);
}

async function requireOpenPunch(db: Db, userId: string, tenantId?: string) {
  const open = await db.userTimeEntry.findFirst({
    where: { userId, mode: "Punch", endedAt: null, ...(tenantId ? { tenantId } : {}) },
  });
  if (!open) {
    conflict("No open punch.");
  }
  return open;
}

/** The timer checked before a transaction must still be the one the transaction locked. */
function assertSamePunch(
  checked: { id: string; tenantId: string; organizationId: string | null; projectId: string | null; taskCategoryId: string | null; hourlyRateId: string | null },
  locked: typeof checked,
) {
  if (
    checked.id !== locked.id ||
    checked.tenantId !== locked.tenantId ||
    checked.organizationId !== locked.organizationId ||
    checked.projectId !== locked.projectId ||
    checked.taskCategoryId !== locked.taskCategoryId ||
    checked.hourlyRateId !== locked.hourlyRateId
  ) {
    conflict("The timer changed. Try again.");
  }
}

export async function clockIn(access: Access, request: { placement: EntryPlacement; hourlyRateId: string | null; userId: string | null }) {
  // Throws 404 for an unknown tenant host.
  await access.pinnedTenant();
  const userId = punchUserId(access, request.userId);
  const user = await prisma.user.findUnique({ where: { id: userId }, include: accountInclude });
  if (!user) {
    notFound();
  }

  const placement = request.placement;
  const tagIds = await assertPlacementRules(access, userId, placement);
  const resolved = await resolveHourlyRate(access, userId, placement.tenantId, request.hourlyRateId);
  const startedAt = utcNow();
  const entry = await transaction(async (tx) => {
    await lockUser(tx, userId);
    if (await hasOpenPunch(tx, userId, access.tenantSlug ? placement.tenantId : undefined)) {
      conflict("You already have an open punch.");
    }

    return tx.userTimeEntry.create({
      data: {
        ...newEntry(access, userId, placement, "Punch", resolved.id, resolved.rate, tagIds),
        startedAt,
        occurredOn: localDate(startedAt, timeZoneOf(user)),
      },
      include: entryInclude,
    });
  });
  return timeEntryJson(entry);
}

export async function clockOut(access: Access, request: ClockOutRequest) {
  const pinned = await access.pinnedTenant();
  const userId = punchUserId(access, request.userId);
  // Checks run before the transaction: they use the global client, and the production pool has one connection.
  const open = await requireOpenPunch(prisma, userId, pinned?.id);
  const organizationId = request.organizationId.set ? request.organizationId.value : open.organizationId;
  const projectId = request.projectId.set ? request.projectId.value : open.projectId;
  const taskCategoryId = request.taskCategoryId.set ? request.taskCategoryId.value : open.taskCategoryId;
  await assertCanWriteUserEntry(access, userId, open.tenantId, organizationId);
  if (projectId) await assertProject(access, userId, open.tenantId, organizationId, projectId);
  if (taskCategoryId) await assertTaskCategory(open.tenantId, taskCategoryId);
  const tagIds = request.tagIds.set ? await tagIdsFor(open.tenantId, request.tagIds.value) : null;
  const rateType = open.hourlyRateId
    ? ((await prisma.hourlyRate.findUnique({ where: { id: open.hourlyRateId }, select: { type: true } }))?.type ?? "Volunteer")
    : "Volunteer";

  const entry = await transaction(async (tx) => {
    await lockUser(tx, userId);
    const locked = await requireOpenPunch(tx, userId, pinned?.id);
    assertSamePunch(open, locked);
    if (!locked.startedAt) {
      conflict("No open punch.");
    }

    const startedAt = locked.startedAt;
    let endedAt = utcNow();
    if (endedAt <= startedAt) {
      endedAt = new Date(startedAt.getTime() + 1000);
    }

    let durationMinutes = wholeMinutes(startedAt, endedAt);
    if (durationMinutes < 1) {
      endedAt = new Date(startedAt.getTime() + 60000);
      durationMinutes = 1;
    } else if (durationMinutes > 1440) {
      // One entry holds at most 24 hours. A timer left running longer still closes.
      durationMinutes = 1440;
      endedAt = new Date(startedAt.getTime() + 1440 * 60000);
    }

    assertDurationMinutes(durationMinutes);
    return tx.userTimeEntry.update({
      where: { id: locked.id },
      data: {
        endedAt,
        durationMinutes,
        inKindValue: entryInKind(rateType, durationMinutes, Number(locked.hourlyRate)),
        description: or(request.description, locked.description),
        organizationId,
        projectId,
        taskCategoryId,
        tags: tagIds === null ? undefined : { deleteMany: {}, create: tagIds.map((tagId) => ({ tagId })) },
      },
      include: entryInclude,
    });
  });
  const json = timeEntryJson(entry);
  if (!isUnclassified(json)) {
    await notifyLoggedTime(userId, [entry]);
  } else {
    const user = await prisma.user.findUnique({
      where: { id: userId },
      select: { email: true, profile: { select: { firstName: true } } },
    });
    if (user?.email) {
      await sendEmail({
        to: user.email,
        tenantId: json.tenantId,
        for: "UnclassifiedEntry",
        context: {
          user: { firstName: user.profile?.firstName || "there" },
          entry: {
            url: appUrl(
              "/entries?unclassified=1",
              (await prisma.tenant.findUnique({ where: { id: json.tenantId }, select: { slug: true } }))?.slug,
            ),
          },
        },
      }).catch(() => undefined);
    }
  }
  return json;
}

/** Drops the running timer. Nothing is saved. */
export async function cancelClock(access: Access, request: { userId: string | null }) {
  const pinned = await access.pinnedTenant();
  const userId = punchUserId(access, request.userId);
  const open = await requireOpenPunch(prisma, userId, pinned?.id);
  await assertCanWriteUserEntry(access, userId, open.tenantId, open.organizationId);
  await transaction(async (tx) => {
    await lockUser(tx, userId);
    const locked = await requireOpenPunch(tx, userId, pinned?.id);
    assertSamePunch(open, locked);
    await tx.userTimeEntry.delete({ where: { id: locked.id } });
  });
}

/** Keeps the running timer and its details, and starts the clock over from now. */
export async function resetClock(access: Access, request: { userId: string | null }) {
  const pinned = await access.pinnedTenant();
  const userId = punchUserId(access, request.userId);
  const user = await prisma.user.findUnique({ where: { id: userId }, include: accountInclude });
  if (!user) {
    notFound();
  }

  const open = await requireOpenPunch(prisma, userId, pinned?.id);
  await assertCanWriteUserEntry(access, userId, open.tenantId, open.organizationId);
  const startedAt = utcNow();
  const entry = await transaction(async (tx) => {
    await lockUser(tx, userId);
    const locked = await requireOpenPunch(tx, userId, pinned?.id);
    assertSamePunch(open, locked);
    return tx.userTimeEntry.update({
      where: { id: locked.id },
      data: {
        startedAt,
        occurredOn: localDate(startedAt, timeZoneOf(user)),
        endedAt: null,
        durationMinutes: null,
        inKindValue: null,
      },
      include: entryInclude,
    });
  });
  return timeEntryJson(entry);
}
