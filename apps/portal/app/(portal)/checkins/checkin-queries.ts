"use server";

import { getAccess, callProcedure, currentActorId, serverStorage } from "@/lib/data/client";
import { getDb } from "@mc/db";
import { and } from "@prisma/orm-postgres/orm-client";
import { monthValue, parseMonth } from "@mc/portal-core/annual/format";
import { orgRouteKey } from "@mc/portal-core/org-slug";
import { checkinOrgs } from "../route-queries";
import type { RichDoc } from "@mc/portal-core/annual/rich-text";
import type { CheckinStatus } from "@mc/portal-core/annual/format";

export type MonthRow = { year: number; month: number; due_on: string; status: CheckinStatus; submitted_at: string | null; checkin_id: string | null };

function asIso(value: Date | string | null | undefined) {
  if (value == null) return null;
  return value instanceof Date ? value.toISOString() : String(value);
}

export async function loadCheckinMonths(orgSlug: string) {
  const orgs = await checkinOrgs();
  const org = orgs.find((o) => orgRouteKey(o) === orgSlug || o.id === orgSlug || o.slug === orgSlug);
  if (!org) return { org: null, months: [] as MonthRow[] };
  const months = (((await callProcedure(await currentActorId(), "checkin_months", { p_org: org.id }).catch(() => [])) ?? []) as MonthRow[]);
  return { org, months };
}

export async function loadCheckinMonth(orgSlug: string, monthParam: string) {
  const access = await getAccess();
  const chosen = parseMonth(monthParam);
  const { org, months } = await loadCheckinMonths(orgSlug);
  if (!access || !org || !chosen) return null;
  const actorId = await currentActorId();
  const db = getDb();
  const year = chosen.year;
  const month = chosen.month;
  const numbers = (await callProcedure(actorId, "checkin_numbers", { p_org: org.id, p_year: year, p_month: month }).catch(() => null)) as null | {
    events: number; attendance: number | null; attendance_events: number; attendance_estimate: boolean; rehearsals: number; volunteer_hours: number | null; volunteers: number | null;
  };
  const checkin = await db.orm.portal.MonthlyCheckin.where((r) =>
    and(r.organizationId.eq(org.id), r.year.eq(year), r.month.eq(month)),
  ).first();
  const c = checkin
    ? { id: checkin.id, locked: checkin.locked, submitted_by: checkin.submittedById, submitted_at: asIso(checkin.submittedAt) }
    : null;
  if (!c && !org.can_enter) return { org, year, month, months, empty: true as const, personName: access.display_name, isAdmin: access.is_admin };
  const [answerRows, historyRows, peopleRaw, photoRaw, eventRows] = c
    ? await Promise.all([
        db.orm.portal.CheckinAnswer.where((r) => r.checkinId.eq(c.id)).all(),
        db.orm.portal.CheckinAnswerHistory.where((r) => r.organizationId.eq(org.id)).all(),
        callProcedure(actorId, "checkin_people", { p_org: org.id }).catch(() => []),
        db.orm.portal.ReportPhoto.where((r) => r.checkinId.eq(c.id)).all(),
        db.orm.portal.CheckinEvent.where((r) => r.checkinId.eq(c.id)).all(),
      ])
    : [[], [], [], [], []];
  const names = Object.fromEntries(((peopleRaw ?? []) as { id: string; display_name: string }[]).map((p) => [p.id, p.display_name]));
  const answers = [...answerRows].map((a) => ({
    id: a.id,
    question: a.question,
    body: a.body,
    body_doc: a.bodyDoc as RichDoc | null,
    row_version: a.rowVersion,
    updated_by: a.updatedById,
    updated_at: asIso(a.updatedAt)!,
  }));
  const history = [...historyRows]
    .sort((a, b) => b.rowVersion - a.rowVersion)
    .map((h) => ({
      answer_id: h.answerId,
      row_version: h.rowVersion,
      body: h.body,
      changed_by: h.changedById,
      changed_at: asIso(h.changedAt)!,
    }));
  const photoRows = [...photoRaw]
    .sort((a, b) => asIso(a.addedAt)!.localeCompare(asIso(b.addedAt)!))
    .map((p) => ({
      id: p.id,
      storage_path: p.storagePath,
      photographer: p.photographer,
      caption: p.caption,
      row_version: p.rowVersion,
      content_type: p.contentType,
      added_by: p.addedById,
    }));
  const signed = photoRows.length
    ? (await serverStorage("report-photos").createSignedUrls(photoRows.map((p) => p.storage_path), 3600)).data ?? []
    : [];
  const photos = photoRows.map((p, i) => ({
    id: p.id, url: signed[i]?.signedUrl ?? null, photographer: p.photographer, caption: p.caption, row_version: p.row_version,
    content_type: p.content_type, added_by: names[p.added_by] ?? "someone",
  }));
  const events = [...eventRows]
    .sort((a, b) => asIso(a.createdAt)!.localeCompare(asIso(b.createdAt)!))
    .map((e) => ({
      action: e.action,
      reason: e.reason,
      actor_person_id: e.actorUserId,
      created_at: asIso(e.createdAt)!,
    }));
  return {
    org,
    year,
    month,
    monthKey: monthValue(year, month),
    months,
    empty: false as const,
    personName: access.display_name,
    isAdmin: access.is_admin,
    numbers,
    checkin: c,
    answers,
    history,
    names,
    photos,
    events,
  };
}
