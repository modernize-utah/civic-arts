import { aggregateHandlers } from "./aggregates";
import { and } from "@prisma/orm-postgres/orm-client";
import type { Actor, Handler, Row } from "./procedure-context";
import {
  ProcedureError,
  blank,
  canEnterReports,
  canSeeReports,
  canSubmitReports,
  context,
  integer,
  organizationFor,
  requireAdmin,
  requireReports,
  today,
} from "./procedure-context";

const questions = new Set(["story", "went_well", "caswj_help", "coming_up", "budget"]);
const photoTypes: Record<string, string> = { jpg: "image/jpeg", jpeg: "image/jpeg", png: "image/png", heic: "image/heic" };

function dueOn(year: number, month: number) {
  const next = new Date(Date.UTC(year, month, 1));
  const wednesday = (3 - next.getUTCDay() + 7) % 7;
  next.setUTCDate(next.getUTCDate() + wednesday + 7);
  return next.toISOString().slice(0, 10);
}

function monthStart(year: number, month: number) {
  return `${year}-${String(month).padStart(2, "0")}-01`;
}

function monthEnd(year: number, month: number) {
  return new Date(Date.UTC(year, month, 0)).toISOString().slice(0, 10);
}

async function openCheckin(actor: Actor, organizationId: string, year: number, month: number) {
  const organization = await organizationFor(actor, organizationId);
  if (!organization.active || organization.kind !== "ao") throw new ProcedureError("not_ao");
  if (month < 1 || month > 12 || year < 2020 || year > 2100 || monthStart(year, month) > today().slice(0, 7) + "-01") {
    throw new ProcedureError("future_month");
  }
  let checkin = await actor.db.orm.portal.MonthlyCheckin.where((row) =>
    and(row.organizationId.eq(organizationId), row.year.eq(year), row.month.eq(month)),
  ).first();
  if (!checkin) {
    checkin = await actor.db.orm.portal.MonthlyCheckin.create({
      tenantId: organization.tenantId,
      organizationId,
      year,
      month,
      createdById: actor.actorId,
    });
  }
  if (checkin.locked) throw new ProcedureError("checkin_locked");
  return checkin;
}

function statusOf(checkin: { id?: string; locked?: boolean; submittedAt?: unknown } | null, year: number, month: number, hasWork: boolean) {
  const due = dueOn(year, month);
  if (checkin?.locked) return dayOf(checkin.submittedAt) <= due ? "submitted_on_time" : "submitted_late";
  if (monthStart(year, month) >= "2026-12-01" && today() > due) return "overdue";
  if (checkin?.id && hasWork) return "draft";
  return "not_started";
}

function dayOf(value: unknown) {
  if (!value) return "";
  return new Date(String(value)).toISOString().slice(0, 10);
}

async function saveCheckinAnswer(actorId: string | null, args: Row) {
  const actor = await context(actorId);
  const organizationId = String(args.p_org ?? "");
  const year = integer(args.p_year);
  const month = integer(args.p_month);
  const question = String(args.p_question ?? "");
  if (year == null || month == null) throw new ProcedureError("future_month");
  await requireReports(actor, organizationId, "enter");
  if (!questions.has(question)) throw new ProcedureError("bad_question");
  const body = blank(args.p_body);
  if (body && body.length > 3000) throw new ProcedureError("answer_too_long");
  const checkin = await openCheckin(actor, organizationId, year, month);
  const expected = integer(args.p_expected) ?? 0;
  const current = await actor.db.orm.portal.CheckinAnswer.where((row) =>
    and(row.checkinId.eq(checkin.id), row.question.eq(question)),
  ).first();
  if (!current && expected !== 0) throw new ProcedureError("checkin_conflict");
  if (current && current.rowVersion !== expected) throw new ProcedureError("checkin_conflict");
  const bodyDoc = (args.p_doc ?? null) as never;
  const saved = current
    ? await actor.db.orm.portal.CheckinAnswer.where((row) => row.id.eq(current.id)).update({
        body,
        bodyDoc,
        rowVersion: current.rowVersion + 1,
        updatedById: actor.actorId,
      })
    : await actor.db.orm.portal.CheckinAnswer.create({
        tenantId: checkin.tenantId,
        checkinId: checkin.id,
        organizationId,
        question,
        body,
        bodyDoc,
        createdById: actor.actorId,
        updatedById: actor.actorId,
      });
  if (!saved) throw new ProcedureError("checkin_conflict");
  await actor.db.orm.portal.CheckinAnswerHistory.create({
    tenantId: checkin.tenantId,
    answerId: saved.id,
    organizationId,
    rowVersion: saved.rowVersion,
    body: saved.body,
    bodyDoc: saved.bodyDoc,
    changedById: actor.actorId,
  });
  return { id: saved.id, row_version: saved.rowVersion, body: saved.body, body_doc: saved.bodyDoc, updated_at: saved.updatedAt };
}

function photoFile(organizationId: string, path: string) {
  if (!path.startsWith(`${organizationId}/`) || path.includes("..")) throw new ProcedureError("photo_path");
  const extension = path.split(".").pop()?.toLowerCase() ?? "";
  const contentType = photoTypes[extension];
  if (!contentType) throw new ProcedureError("photo_type");
  return contentType;
}

async function addCheckinPhoto(actorId: string | null, args: Row) {
  const actor = await context(actorId);
  const organizationId = String(args.p_org ?? "");
  const year = integer(args.p_year);
  const month = integer(args.p_month);
  if (year == null || month == null) throw new ProcedureError("future_month");
  await requireReports(actor, organizationId, "enter");
  const path = String(args.p_path ?? "");
  const contentType = photoFile(organizationId, path);
  const checkin = await openCheckin(actor, organizationId, year, month);
  const photo = await actor.db.orm.portal.ReportPhoto.create({
    tenantId: checkin.tenantId,
    organizationId,
    checkinId: checkin.id,
    storagePath: path,
    contentType,
    byteSize: 1,
    photographer: blank(args.p_photographer),
    caption: blank(args.p_caption),
    addedById: actor.actorId,
    updatedById: actor.actorId,
  });
  return photo.id;
}

async function addAnnualPhoto(actorId: string | null, args: Row) {
  const actor = await context(actorId);
  const organizationId = String(args.p_org ?? "");
  const year = integer(args.p_year);
  if (year == null) throw new ProcedureError("not_allowed", "42501");
  const organization = await requireReports(actor, organizationId, "enter");
  const contentType = photoFile(organizationId, String(args.p_path ?? ""));
  const photo = await actor.db.orm.portal.ReportPhoto.create({
    tenantId: organization.tenantId,
    organizationId,
    reportYear: year,
    storagePath: String(args.p_path),
    contentType,
    byteSize: 1,
    photographer: blank(args.p_photographer),
    caption: blank(args.p_caption),
    addedById: actor.actorId,
    updatedById: actor.actorId,
  });
  return photo.id;
}

async function changeablePhoto(actor: Actor, photoId: string) {
  const photo = await actor.db.orm.portal.ReportPhoto.where((row) => row.id.eq(photoId)).first();
  if (!photo) throw new ProcedureError("not_allowed", "42501");
  await requireReports(actor, photo.organizationId, "enter");
  if (photo.removedAt) throw new ProcedureError("photo_locked");
  if (photo.checkinId) {
    const checkin = await actor.db.orm.portal.MonthlyCheckin.where((row) => row.id.eq(String(photo.checkinId))).first();
    if (!checkin || checkin.locked) throw new ProcedureError("photo_locked");
  }
  return photo;
}

async function savePhotoDetails(actorId: string | null, args: Row) {
  const actor = await context(actorId);
  const photo = await changeablePhoto(actor, String(args.p_photo ?? ""));
  const expected = integer(args.p_expected) ?? 0;
  if (photo.rowVersion !== expected) throw new ProcedureError("photo_conflict");
  const photographer = blank(args.p_photographer);
  const caption = blank(args.p_caption);
  if (photographer && photographer.length > 120) throw new ProcedureError("photographer_too_long");
  if (caption && caption.length > 300) throw new ProcedureError("caption_too_long");
  const saved = await actor.db.orm.portal.ReportPhoto.where((row) => row.id.eq(photo.id)).update({
    photographer,
    caption,
    rowVersion: photo.rowVersion + 1,
    updatedById: actor.actorId,
  });
  return saved?.rowVersion ?? photo.rowVersion + 1;
}

async function removePhoto(actorId: string | null, args: Row) {
  const actor = await context(actorId);
  const photo = await changeablePhoto(actor, String(args.p_photo ?? ""));
  await actor.db.orm.portal.ReportPhoto.where((row) => row.id.eq(photo.id)).update({
    removedAt: new Date(),
    removedById: actor.actorId,
    updatedById: actor.actorId,
  });
  return null;
}

async function submitCheckin(actorId: string | null, args: Row) {
  const actor = await context(actorId);
  const organizationId = String(args.p_org ?? "");
  const year = integer(args.p_year);
  const month = integer(args.p_month);
  if (year == null || month == null) throw new ProcedureError("future_month");
  await requireReports(actor, organizationId, "submit");
  let checkin;
  try {
    checkin = await openCheckin(actor, organizationId, year, month);
  } catch (error) {
    if (error instanceof ProcedureError && error.message === "checkin_locked") throw new ProcedureError("already_submitted");
    throw error;
  }
  const photos = (await actor.db.orm.portal.ReportPhoto.where((row) => row.checkinId.eq(checkin.id)).all()).filter((row) => !row.removedAt);
  if (photos.some((row) => !row.photographer)) throw new ProcedureError("photographer_missing");
  const answers = await actor.db.orm.portal.CheckinAnswer.where((row) => row.checkinId.eq(checkin.id)).all();
  const filled = answers.filter((row) => row.body).length;
  if (5 - filled > 0 && args.p_confirm_empty !== true && args.p_confirm_empty !== "yes") throw new ProcedureError("empty_answers");
  const saved = await actor.db.orm.portal.MonthlyCheckin.where((row) => row.id.eq(checkin.id)).update({
    locked: true,
    submittedById: actor.actorId,
    submittedAt: new Date(),
  });
  await actor.db.orm.portal.CheckinEvent.create({
    tenantId: checkin.tenantId,
    checkinId: checkin.id,
    organizationId,
    action: "submitted",
    actorUserId: actor.actorId,
  });
  return saved?.submittedAt ?? new Date();
}

async function reopenCheckin(actorId: string | null, args: Row) {
  const actor = await context(actorId);
  requireAdmin(actor);
  const reason = blank(args.p_reason);
  if (!reason) throw new ProcedureError("reason_required");
  const organizationId = String(args.p_org ?? "");
  const year = integer(args.p_year);
  const month = integer(args.p_month);
  if (year == null || month == null) throw new ProcedureError("not_submitted");
  const checkin = await actor.db.orm.portal.MonthlyCheckin.where((row) =>
    and(row.organizationId.eq(organizationId), row.year.eq(year), row.month.eq(month)),
  ).first();
  if (!checkin?.locked) throw new ProcedureError("not_submitted");
  await actor.db.orm.portal.MonthlyCheckin.where((row) => row.id.eq(checkin.id)).update({ locked: false });
  await actor.db.orm.portal.CheckinEvent.create({
    tenantId: checkin.tenantId,
    checkinId: checkin.id,
    organizationId,
    action: "reopened",
    reason,
    actorUserId: actor.actorId,
  });
  return null;
}

async function checkinPeople(actorId: string | null, args: Row) {
  const actor = await context(actorId);
  const organizationId = String(args.p_org ?? "");
  await requireReports(actor, organizationId, "see");
  const answers = await actor.db.orm.portal.CheckinAnswerHistory.where((row) => row.organizationId.eq(organizationId)).all();
  const events = await actor.db.orm.portal.CheckinEvent.where((row) => row.organizationId.eq(organizationId)).all();
  const photos = await actor.db.orm.portal.ReportPhoto.where((row) => row.organizationId.eq(organizationId)).all();
  const ids = new Set<string>([
    ...answers.map((row) => row.changedById),
    ...events.map((row) => row.actorUserId),
    ...photos.map((row) => row.addedById),
  ]);
  const people: { id: string; display_name: string }[] = [];
  for (const id of ids) {
    const user = await actor.db.orm.auth.User.where((row) => row.id.eq(id)).first();
    if (user) people.push({ id: user.id, display_name: user.name });
  }
  return people;
}

async function myCheckinOrgs(actorId: string | null) {
  const actor = await context(actorId);
  const tenantId = actor.tenantId;
  if (!tenantId) return [];
  const organizations = (await actor.db.orm.platform.Organization.where((row) => row.tenantId.eq(tenantId)).all()).filter(
    (row) => row.active && row.kind === "ao",
  );
  const visible: { id: string; name: string; short_name: string; slug: string; can_enter: boolean; can_submit: boolean }[] = [];
  for (const organization of organizations) {
    if (!(await canSeeReports(actor, organization.id))) continue;
    visible.push({
      id: organization.id,
      name: organization.name,
      short_name: organization.shortName,
      slug: String(organization.slug),
      can_enter: await canEnterReports(actor, organization.id),
      can_submit: await canSubmitReports(actor, organization.id),
    });
  }
  return visible.sort((left, right) => String(left.name).localeCompare(String(right.name)));
}

async function checkinMonths(actorId: string | null, args: Row) {
  const actor = await context(actorId);
  const organizationId = String(args.p_org ?? "");
  const organization = await organizationFor(actor, organizationId);
  if (!organization.active || organization.kind !== "ao") throw new ProcedureError("not_ao");
  if (!(await canSeeReports(actor, organizationId))) throw new ProcedureError("not_allowed", "42501");
  const checkins = await actor.db.orm.portal.MonthlyCheckin.where((row) => row.organizationId.eq(organizationId)).all();
  const now = new Date();
  const end = `${now.getUTCFullYear()}-${String(now.getUTCMonth() + 1).padStart(2, "0")}-01`;
  let cursor = "2026-12-01";
  for (const checkin of checkins) {
    const start = monthStart(checkin.year, checkin.month);
    if (start < cursor) cursor = start;
  }
  const months: { year: number; month: number; due_on: string; status: string; submitted_at: Date | null; checkin_id: string | null }[] =
    [];
  while (cursor <= end) {
    const [yearText, monthText] = cursor.split("-");
    const year = Number(yearText);
    const month = Number(monthText);
    const checkin = checkins.find((row) => row.year === year && row.month === month) ?? null;
    const answers = checkin ? await actor.db.orm.portal.CheckinAnswer.where((row) => row.checkinId.eq(checkin.id)).all() : [];
    const photos = checkin
      ? (await actor.db.orm.portal.ReportPhoto.where((row) => row.checkinId.eq(checkin.id)).all()).filter((row) => !row.removedAt)
      : [];
    months.push({
      year,
      month,
      due_on: dueOn(year, month),
      status: statusOf(checkin, year, month, answers.length + photos.length > 0),
      submitted_at: checkin?.submittedAt ?? null,
      checkin_id: checkin?.id ?? null,
    });
    const next = new Date(Date.UTC(year, month, 1));
    cursor = next.toISOString().slice(0, 10);
  }
  return months.reverse();
}

async function checkinNumbers(actorId: string | null, args: Row) {
  const actor = await context(actorId);
  const organizationId = String(args.p_org ?? "");
  const year = integer(args.p_year) ?? 0;
  const month = integer(args.p_month) ?? 0;
  await requireReports(actor, organizationId, "see");
  const start = monthStart(year, month);
  const end = monthEnd(year, month);
  const items = (await actor.db.orm.portal.ProgramItem.where((row) => row.organizationId.eq(organizationId)).all()).filter(
    (row) => !row.removedAt && !row.cancelledAt && dayString(row.itemDate) >= start && dayString(row.itemDate) <= end,
  );
  const events = items.filter((row) => row.kind === "event" && row.activityType !== "audition");
  const rehearsals = items.filter((row) => row.kind === "rehearsal");
  const volunteers = (await aggregateHandlers.volunteer_totals(actorId, { p_org: organizationId, p_from: start, p_to: end })) as {
    hours: number;
    unique_volunteers: number;
  };
  return {
    events: events.length,
    attendance: null,
    attendance_events: 0,
    attendance_estimate: false,
    rehearsals: rehearsals.length,
    volunteer_hours: volunteers.hours,
    volunteers: volunteers.unique_volunteers,
  };
}

function dayString(value: unknown) {
  if (value instanceof Date) return value.toISOString().slice(0, 10);
  return String(value ?? "").slice(0, 10);
}

async function myCheckinReminders(actorId: string | null) {
  await context(actorId);
  const organizations = await myCheckinOrgs(actorId);
  const reminders: { organization_id: string; slug: string; short_name: string; year: number; month: number; due_on: string; status: string }[] = [];
  for (const organization of organizations) {
    const months = await checkinMonths(actorId, { p_org: organization.id });
    for (const month of months) {
      const dueDistance = dateDistance(month.due_on, today());
      if (
        month.status === "overdue" ||
        ((month.status === "not_started" || month.status === "draft") && dueDistance >= 0 && dueDistance <= 7)
      ) {
        reminders.push({
          organization_id: organization.id,
          slug: organization.slug,
          short_name: organization.short_name,
          year: month.year,
          month: month.month,
          due_on: month.due_on,
          status: month.status,
        });
      }
    }
  }
  return reminders;
}

function dateDistance(left: string, right: string) {
  return Math.round((Date.parse(left) - Date.parse(right)) / 86400000);
}

export const checkinHandlers: Record<string, Handler> = {
  save_checkin_answer: saveCheckinAnswer,
  add_checkin_photo: addCheckinPhoto,
  add_annual_photo: addAnnualPhoto,
  save_photo_details: savePhotoDetails,
  remove_photo: removePhoto,
  submit_checkin: submitCheckin,
  reopen_checkin: reopenCheckin,
  checkin_people: checkinPeople,
  my_checkin_orgs: myCheckinOrgs,
  checkin_months: checkinMonths,
  checkin_numbers: checkinNumbers,
  my_checkin_reminders: myCheckinReminders,
};
