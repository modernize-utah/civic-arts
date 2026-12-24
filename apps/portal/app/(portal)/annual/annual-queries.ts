"use server";

import { callProcedure, currentActorId, getAccess, serverStorage } from "@/lib/data/client";
import { getDb } from "@mc/db";
import { tenantReportYears } from "@/lib/annual/years";
import { and, or } from "@prisma/orm-postgres/orm-client";
import { budgetSummary } from "@/lib/finance/budgets";
import { loadComments, type ReportComment } from "@/lib/annual/report-data";
import { reportProfile } from "@mc/portal-core/annual/profile-data";
import type { ProfileSnap } from "@mc/portal-core/annual/org-profile";
import type { RichDoc } from "@mc/portal-core/annual/rich-text";
import type { AnswerType, ReportWindow, SectionKey, SectionStatus } from "@mc/portal-core/annual/format";
import { findOrgByRoute, orgRouteKey } from "@mc/portal-core/org-slug";
import { listMetrics } from "@/lib/admin/metrics";
import { periodsFor, type OrgLite } from "@/lib/reporting/reporting";
import { loadTotals } from "@/lib/reporting/totals";
import type { PanelPhoto } from "@/components/PhotoPanel";

export type Org = { id: string; name: string; short_name: string; slug?: string; can_enter: boolean; can_approve: boolean; window_state: ReportWindow };
export type Year = { id: string; year: number; opens_at: string | null; deadline_at: string | null; board_review_starts_on: string | null; board_review_ends_on: string | null };
export type Question = {
  id: string; key: string; version: number; section: string; position: number; label: string | null; title: string | null; prompt: string;
  factors: string[]; answer_type: AnswerType; max_entries: number | null; required: boolean; shows: string | null; retired_at: string | null;
};
export type Answer = { id: string; question_key: string; question_id: string; text_value: string | null; text_doc: RichDoc | null; number_value: number | null; list_value: unknown; row_version: number; updated_by: string; updated_at: string };

function asIso(value: Date | string | null | undefined) {
  if (value == null) return null;
  return value instanceof Date ? value.toISOString() : String(value);
}
function asDay(value: Date | string | null | undefined) {
  const iso = asIso(value);
  return iso ? iso.slice(0, 10) : null;
}

export async function annualYears(): Promise<Year[]> {
  const yearRows = await tenantReportYears();
  return [...yearRows]
    .sort((a, b) => b.year - a.year)
    .map((y) => ({
      id: y.id,
      year: y.year,
      opens_at: asIso(y.opensAt),
      deadline_at: asIso(y.deadlineAt),
      board_review_starts_on: asDay(y.boardReviewStartsOn),
      board_review_ends_on: asDay(y.boardReviewEndsOn),
    }));
}

export async function annualOrgsFor(year: number): Promise<Org[]> {
  return (((await callProcedure(await currentActorId(), "my_annual_orgs", { p_year: year }).catch(() => [])) ?? []) as Org[]);
}

export async function loadAnnualReport(orgSlug: string, yearParam: string) {
  const access = await getAccess();
  if (!access) return null;
  const years = await annualYears();
  const year = years.find((y) => String(y.year) === yearParam);
  if (!year) return { missing: "year" as const };
  const orgs = await annualOrgsFor(year.year);
  const org = orgs.find((o) => orgRouteKey({ id: o.id, slug: o.slug }) === orgSlug || o.id === orgSlug || o.slug === orgSlug);
  if (!org) return { missing: "org" as const };

  const actorId = await currentActorId();
  const db = getDb();
  const y = year.year;
  const [
    questionRows, reportRow, sectionsRaw, answerRows, historyRows, peopleRaw, venuesRaw, trackingRaw, complianceRaw, numbersRaw,
    photoRaw, eventRows, periodRows,
  ] = await Promise.all([
    db.orm.portal.ReportQuestion.where((row) => row.yearId.eq(year.id)).all(),
    db.orm.portal.AnnualReport.where((row) => and(row.organizationId.eq(org.id), row.yearId.eq(year.id))).first(),
    callProcedure(actorId, "report_sections_status", { p_org: org.id, p_year: y }).catch(() => []),
    db.orm.portal.ReportAnswer.where((row) => and(row.organizationId.eq(org.id), row.year.eq(y))).all(),
    db.orm.portal.ReportAnswerHistory.where((row) => row.organizationId.eq(org.id)).all(),
    callProcedure(actorId, "annual_people", { p_org: org.id }).catch(() => []),
    callProcedure(actorId, "report_venues", { p_org: org.id, p_year: y }).catch(() => []),
    callProcedure(actorId, "report_tracking", { p_org: org.id, p_year: y }).catch(() => null),
    callProcedure(actorId, "report_compliance", { p_org: org.id, p_year: y }).catch(() => []),
    callProcedure(actorId, "report_numbers", { p_org: org.id, p_year: y }).catch(() => null),
    db.orm.portal.ReportPhoto.where((row) => and(row.organizationId.eq(org.id), row.reportYear.eq(y))).all(),
    db.orm.portal.AnnualReportEvent.where((row) => row.organizationId.eq(org.id)).all(),
    db.orm.platform.ReportingPeriod.where((row) =>
      or(row.kind.eq("calendar_year"), row.kind.eq("fiscal_year")),
    ).all(),
  ]);
  const frozen = (reportRow?.organizationSnapshot as ProfileSnap | null | undefined) ?? null;
  const [comments, finalRows, profile] = await Promise.all([
    loadComments(org.id, y),
    db.orm.portal.AnnualFinal.where((row) => and(row.organizationId.eq(org.id), row.yearId.eq(year.id))).all(),
    reportProfile(org.id, frozen),
  ]);
  const latestFinal = [...finalRows]
    .sort((a, b) => b.version - a.version)
    .slice(0, 1)
    .map((f) => ({ version: f.version, status: f.status, finalized_at: asIso(f.finalizedAt)! }))[0];

  const allQ: Question[] = [...questionRows]
    .sort((a, b) => b.version - a.version)
    .map((q) => ({
      id: q.id,
      key: q.key,
      version: q.version,
      section: q.section,
      position: q.position,
      label: q.label,
      title: q.title,
      prompt: q.prompt,
      factors: [...q.factors],
      answer_type: q.answerType as AnswerType,
      max_entries: q.maxEntries,
      required: q.required,
      shows: q.shows,
      retired_at: asIso(q.retiredAt),
    }));
  const byId = Object.fromEntries(allQ.map((q) => [q.id, q]));
  const current = Object.values(Object.fromEntries([...allQ].reverse().map((q) => [q.key, q]))).filter((q) => !q.retired_at)
    .sort((a, b) => a.section.localeCompare(b.section) || a.position - b.position);
  const report = reportRow
    ? {
        id: reportRow.id,
        locked: reportRow.locked,
        open_after_deadline: reportRow.openAfterDeadline,
        submitted_by: reportRow.submittedById,
        submitted_at: asIso(reportRow.submittedAt),
        ack_name: reportRow.ackName,
        ack_role: reportRow.ackRole,
        ack_date: asDay(reportRow.ackDate),
        prior_report_url: reportRow.priorReportUrl,
      }
    : null;
  const statuses = Object.fromEntries(((sectionsRaw ?? []) as { section: SectionKey; status: SectionStatus; missing: number; approved_by: string | null; approved_at: string | null }[]).map((x) => [x.section, x]));
  const answers: Answer[] = answerRows.map((a) => ({
    id: a.id,
    question_key: a.questionKey,
    question_id: a.questionId,
    text_value: a.textValue,
    text_doc: a.textDoc as RichDoc | null,
    number_value: a.numberValue,
    list_value: a.listValue,
    row_version: a.rowVersion,
    updated_by: a.updatedById,
    updated_at: asIso(a.updatedAt)!,
  }));
  const history = [...historyRows]
    .sort((a, b) => b.rowVersion - a.rowVersion)
    .map((h) => ({
      answer_id: h.answerId,
      row_version: h.rowVersion,
      question_id: h.questionId,
      text_value: h.textValue,
      number_value: h.numberValue,
      list_value: h.listValue,
      changed_by: h.changedById,
      changed_at: asIso(h.changedAt)!,
    }));
  const names = Object.fromEntries(((peopleRaw ?? []) as { id: string; display_name: string }[]).map((p) => [p.id, p.display_name]));
  const venues = (venuesRaw ?? []) as { id: string; name: string; capacity: number | null }[];
  const tracking = trackingRaw as null | { volunteer_hours_imported: boolean; events: number; events_with_attendance: number; events_with_location: number; next_year_events: number; committee_roles: number };
  const compliance = (complianceRaw ?? []) as { person_id: string; display_name: string; item: string; state: string }[];
  const numbers = numbersRaw as null | { events: number; attendance: number | null; attendance_events: number; volunteer_hours: number | null; volunteers: number | null };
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
  const signed = photoRows.length ? (await serverStorage("report-photos").createSignedUrls(photoRows.map((p) => p.storage_path), 3600)).data ?? [] : [];
  const photos: PanelPhoto[] = photoRows.map((p, i) => ({ id: p.id, url: signed[i]?.signedUrl ?? null, photographer: p.photographer, caption: p.caption, row_version: p.row_version, content_type: p.content_type, added_by: names[p.added_by] ?? "someone" }));
  const events = [...eventRows]
    .sort((a, b) => asIso(a.createdAt)!.localeCompare(asIso(b.createdAt)!))
    .map((e) => ({
      action: e.action,
      section: e.section,
      reason: e.reason,
      actor_person_id: e.actorUserId,
      created_at: asIso(e.createdAt)!,
    }));
  const periods = periodRows
    .map((p) => ({ id: p.id, kind: p.kind, name: p.name, slug: String(p.slug), starts_on: asDay(p.startsOn)! }))
    .filter((p) => [`${y}-01-01`, `${y}-07-01`, `${y + 1}-07-01`].includes(p.starts_on));
  const calendar = periods.find((p) => p.kind === "calendar_year" && p.starts_on === `${y}-01-01`) ?? null;
  const nextFy = periods.find((p) => p.kind === "fiscal_year" && p.starts_on === `${y + 1}-07-01`) ?? null;
  const nextBudget = nextFy ? await budgetSummary(org.id, nextFy.id) : null;

  return {
    missing: null,
    org,
    year,
    personName: access.display_name,
    isAdmin: access.is_admin,
    personId: access.person_id,
    staff: Boolean(access.sees_staff_review),
    current,
    byId,
    report,
    statuses,
    answers,
    history,
    names,
    venues,
    tracking,
    compliance,
    numbers,
    photos,
    events,
    calendar,
    nextFy,
    nextBudget,
    comments: comments as ReportComment[],
    latestFinal: latestFinal ?? null,
    profile,
    frozen,
  };
}

export async function loadTrackedNumbers(org: OrgLite, year: number) {
  const periods = await periodsFor(org.id);
  const calendar = periods.find((p) => p.kind === "calendar_year" && p.starts_on === `${year}-01-01`) ?? null;
  if (!calendar) return { calendar: null, totals: null };
  const metrics = await listMetrics();
  const totals = await loadTotals(org, calendar, periods, metrics);
  return { calendar, totals };
}

export async function annualPickerData() {
  const years = await annualYears();
  const year = years[0];
  const orgs = year ? await annualOrgsFor(year.year) : [];
  return { years, orgs };
}

export { findOrgByRoute };
