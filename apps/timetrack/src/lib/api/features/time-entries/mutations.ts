import { type Access, accountInclude } from "@/lib/api/access";
import { conflict, notFound, validation } from "@/lib/api/errors";
import { or, utcNow } from "@/lib/api/json";
import {
  assertCanWriteUserEntry,
  assertLogTarget,
  assertProject,
  assertTaskCategory,
  resolveHourlyRate,
  tags as tagIdsFor,
} from "@/lib/api/features/entry-rules";
import { guard, lockUser, transaction } from "@/lib/api/db";
import { prisma } from "@/lib/prisma";
import type { CreateTimeEntryRequest, UpdateTimeEntryRequest } from "./parse";
import {
  assertHandwrittenClassified,
  assertPlacementRules,
  entryInKind,
  entryInclude,
  type EntryRow,
  hasOpenPunch,
  newEntry,
  notifyLoggedTime,
  owned,
  timeEditingAllowed,
  timeEntryJson,
} from "./shared";
import { anyTimes, durationTimes, editedPunchTimes, punchTimes, totalTimes } from "./times";

export async function createTimeEntry(access: Access, userId: string, request: CreateTimeEntryRequest) {
  const user = await prisma.user.findUnique({ where: { id: userId }, include: accountInclude });
  if (!user) {
    notFound();
  }

  const placement = request.placement;
  assertHandwrittenClassified(request.mode, placement.projectId, placement.taskCategoryId);
  const tagIds = await assertPlacementRules(access, userId, placement);
  const resolved = await resolveHourlyRate(access, userId, placement.tenantId, request.hourlyRateId);
  const entry = await transaction(async (tx) => {
    await lockUser(tx, userId);
    const base = newEntry(access, userId, placement, request.mode, resolved.id, resolved.rate, tagIds);
    let times: { startedAt: Date | null; endedAt: Date | null; durationMinutes: number | null; occurredOn: Date };
    if (request.punch) {
      times = punchTimes(user, request.punch.startedAt ?? utcNow(), request.punch);
      if (times.endedAt === null && (await hasOpenPunch(tx, userId, access.tenantSlug ? placement.tenantId : undefined))) {
        conflict("You already have an open punch.");
      }
    } else {
      times = request.times!;
    }

    return tx.userTimeEntry.create({
      data: {
        ...base,
        ...times,
        inKindValue: entryInKind(resolved.type, times.durationMinutes, resolved.rate),
      },
      include: entryInclude,
    });
  });
  await notifyLoggedTime(userId, [entry]);
  return timeEntryJson(entry);
}

export async function createTimeEntries(access: Access, userId: string, requests: CreateTimeEntryRequest[]) {
  if (requests.length === 0) {
    validation("entries must include at least one day.");
  }

  const user = await prisma.user.findUnique({ where: { id: userId }, select: { id: true } });
  if (!user) {
    notFound();
  }

  const first = requests[0];
  for (const request of requests) {
    assertHandwrittenClassified(request.mode, request.placement.projectId, request.placement.taskCategoryId);
  }
  const tagIds = await assertPlacementRules(access, userId, first.placement);
  const resolved = await resolveHourlyRate(access, userId, first.placement.tenantId, first.hourlyRateId);
  const created = await transaction(async (tx) => {
    await lockUser(tx, userId);
    const rows: EntryRow[] = [];
    for (const request of requests) {
      const times = request.times;
      if (!times) {
        validation("A batch can only save duration or total time.");
      }

      rows.push(
        await tx.userTimeEntry.create({
          data: {
            ...newEntry(access, userId, request.placement, request.mode, resolved.id, resolved.rate, tagIds),
            ...times,
            inKindValue: entryInKind(resolved.type, times.durationMinutes, resolved.rate),
          },
          include: entryInclude,
        }),
      );
    }

    return rows;
  });
  await notifyLoggedTime(userId, created);
  return { items: created.map(timeEntryJson) };
}

export async function updateTimeEntry(access: Access, entryId: string, request: UpdateTimeEntryRequest) {
  const existing = await owned(access, entryId, true);
  const tenantId = or(request.tenantId, existing.tenantId);
  const organizationId = or(request.organizationId, existing.organizationId);
  const projectId = or(request.projectId, existing.projectId);
  const taskCategoryId = or(request.taskCategoryId, existing.taskCategoryId);
  assertHandwrittenClassified(existing.mode, projectId, taskCategoryId);
  await assertCanWriteUserEntry(access, existing.userId, tenantId, organizationId);
  await assertLogTarget(access, existing.userId, tenantId, organizationId);
  if (projectId) await assertProject(access, existing.userId, tenantId, organizationId, projectId);
  if (taskCategoryId) await assertTaskCategory(tenantId, taskCategoryId);
  const tagIds = request.tagIds.set ? await tagIdsFor(tenantId, request.tagIds.value) : null;
  let hourlyRate = Number(existing.hourlyRate);
  let hourlyRateId = existing.hourlyRateId;
  let rateType = "Volunteer";
  let inKindValue = existing.inKindValue === null ? null : Number(existing.inKindValue);
  if (tenantId !== existing.tenantId) {
    if (tagIds === null && existing.tags.some((row: { tag: { tenantId: string } }) => row.tag.tenantId !== tenantId)) {
      validation("A tag does not belong to this tenant.");
    }
  }

  if (request.hourlyRateId.set || tenantId !== existing.tenantId) {
    const resolved = await resolveHourlyRate(
      access,
      existing.userId,
      tenantId,
      request.hourlyRateId.set
        ? request.hourlyRateId.value
        : tenantId === existing.tenantId
          ? existing.hourlyRateId
          : null,
    );
    hourlyRateId = resolved.id;
    hourlyRate = resolved.rate;
    rateType = resolved.type;
    if (existing.mode === "Punch" && existing.durationMinutes !== null) {
      inKindValue = entryInKind(rateType, existing.durationMinutes, hourlyRate);
    }
  } else if (existing.hourlyRateId) {
    const rate = await prisma.hourlyRate.findUnique({ where: { id: existing.hourlyRateId }, select: { type: true } });
    rateType = rate?.type ?? "Volunteer";
  }

  const timesRequested = anyTimes(request.times);
  if (timesRequested && !(await timeEditingAllowed(tenantId))) {
    validation(existing.mode === "Punch" ? "You cannot change punch times here." : "Time entries cannot be edited.");
  }

  let times: {
    startedAt: Date | null;
    endedAt: Date | null;
    durationMinutes: number | null;
    occurredOn: Date;
  } | null = null;
  if (existing.mode === "Punch") {
    if (timesRequested) {
      const user = await prisma.user.findUnique({ where: { id: existing.userId }, include: accountInclude });
      if (!user) {
        notFound();
      }

      const punch = editedPunchTimes(user, existing, request.times);
      if (punch.endedAt === null && existing.endedAt !== null) {
        const otherOpen =
          (await prisma.userTimeEntry.count({
            where: {
              userId: existing.userId,
              mode: "Punch",
              endedAt: null,
              ...(access.tenantSlug ? { tenantId } : {}),
              NOT: { id: existing.id },
            },
          })) > 0;
        if (otherOpen) {
          conflict("You already have an open punch.");
        }
      }

      times = punch;
      inKindValue = entryInKind(rateType, punch.durationMinutes, hourlyRate);
    }
  } else {
    const resolved = existing.mode === "Duration" ? durationTimes(request.times, existing) : totalTimes(request.times, existing);
    times = resolved;
    inKindValue = entryInKind(rateType, resolved.durationMinutes, hourlyRate);
  }

  const updated = await guard(
    prisma.userTimeEntry.update({
      where: { id: entryId },
      data: {
        tenantId,
        organizationId,
        projectId,
        taskCategoryId,
        hourlyRateId,
        description: or(request.description, existing.description),
        hourlyRate,
        inKindValue,
        ...(times ?? {}),
        tags: tagIds === null ? undefined : { deleteMany: {}, create: tagIds.map((tagId) => ({ tagId })) },
      },
      include: entryInclude,
    }),
  );
  return timeEntryJson(updated);
}

export async function deleteTimeEntry(access: Access, entryId: string) {
  await owned(access, entryId, true);
  await guard(prisma.userTimeEntry.delete({ where: { id: entryId } }));
}
