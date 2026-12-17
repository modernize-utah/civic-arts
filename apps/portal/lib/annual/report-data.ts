import "server-only";
import { callProcedure, currentActorId, serverStorage } from "@/lib/data/client";
import { getDb } from "@mc/db";
import { and } from "@prisma/orm-postgres/orm-client";
import type { AnswerType } from "@mc/portal-core/annual/format";
import type { RichDoc } from "@mc/portal-core/annual/rich-text";
import type { RubricCriterion } from "./review";
import type { ProfileSnap } from "@mc/portal-core/annual/org-profile";
import { reportProfile } from "@mc/portal-core/annual/profile-data";

// Tasks 4.5 and 4.6: one shape for a report shown read only. A finalized report's snapshot (built by
// app.build_snapshot in the database) has exactly this shape; the board screen builds the same shape from
// live data, so both screens and the PDF draw the report the same way.

export type SnapQuestion = {
  key: string; version: number; section: string; position: number; label: string | null; title: string | null; prompt: string;
  factors: string[]; answer_type: AnswerType; max_entries: number | null; required: boolean;
};
// doc: FLD-15 formatted answer; absent in snapshots finalized before Step 12 (shown as plain text).
export type SnapAnswer = { text: string | null; doc?: RichDoc | null; number: number | null; list: unknown; question_id?: string; updated_at?: string };
export type BoardResults = {
  members_counted: number; criteria: Record<string, number>; wellness: number | null; impact: number | null; overall: number | null;
};
export type ReportData = {
  organization: { id: string; name: string; short_name: string };
  year: number;
  dates: { opens_at: string | null; deadline_at: string | null; board_review_starts_on: string | null; board_review_ends_on: string | null; board_meeting_on?: string | null; finalized_on?: string | null } | null;
  report: { locked: boolean; submitted_at: string | null; ack_name: string | null; ack_role: string | null; ack_date: string | null; prior_report_url: string | null } | null;
  // Step 13: the Organization profile (frozen at submit); absent in snapshots finalized before Step 13.
  profile?: ProfileSnap | null;
  questions: SnapQuestion[];
  answers: Record<string, SnapAnswer>;
  venues: { id: string; name: string; capacity: number | null }[];
  sections: Record<string, { approved: boolean; approved_at: string | null; approved_by: string | null }>;
  photos: { path: string; type: string; photographer: string | null; caption: string | null }[];
  tracking: { volunteer_hours_imported: boolean; events: number; events_with_attendance: number; events_with_location: number; next_year_events: number; committee_roles: number } | null;
  numbers: { events: number; attendance: number | null; attendance_events: number; volunteer_hours: number | null; volunteers: number | null } | null;
  compliance: { name: string; item: string; state: string }[];
  rubric: RubricCriterion[];
  board?: { results: BoardResults | null; feedback: string | null; funding_percent: number | null };
};

function asIso(value: Date | string | null | undefined) {
  if (value == null) return null;
  return value instanceof Date ? value.toISOString() : String(value);
}

function asDay(value: Date | string | null | undefined) {
  const iso = asIso(value);
  return iso ? iso.slice(0, 10) : null;
}

// Live data for the board screen (the database decides whether this person may read it).
export async function loadReportData(org: { id: string; name: string; short_name: string }, year: number): Promise<ReportData> {
  const db = getDb();
  const actorId = await currentActorId();
  const yearRow = await db.orm.portal.ReportYear.where((row) => row.year.eq(year)).first();

  const [questionRows, reportRow, sectionRows, answerRows, venues, tracking, compliance, numbers, photoRows, rubricRows] = await Promise.all([
    yearRow
      ? db.orm.portal.ReportQuestion.where((row) => row.yearId.eq(yearRow.id)).all()
      : Promise.resolve([]),
    yearRow
      ? db.orm.portal.AnnualReport.where((row) => and(row.organizationId.eq(org.id), row.yearId.eq(yearRow.id))).first()
      : Promise.resolve(null),
    callProcedure(actorId, "report_sections_status", { p_org: org.id, p_year: year }).catch(() => []),
    db.orm.portal.ReportAnswer.where((row) => and(row.organizationId.eq(org.id), row.year.eq(year))).all(),
    callProcedure(actorId, "report_venues", { p_org: org.id, p_year: year }).catch(() => []),
    callProcedure(actorId, "report_tracking", { p_org: org.id, p_year: year }).catch(() => null),
    callProcedure(actorId, "report_compliance", { p_org: org.id, p_year: year }).catch(() => []),
    callProcedure(actorId, "report_numbers", { p_org: org.id, p_year: year }).catch(() => null),
    db.orm.portal.ReportPhoto.where((row) => and(row.organizationId.eq(org.id), row.reportYear.eq(year))).all(),
    yearRow
      ? db.orm.portal.RubricCriterion.where((row) => row.yearId.eq(yearRow.id)).all()
      : Promise.resolve([]),
  ]);

  type Q = SnapQuestion & { id: string; retired_at: string | null };
  const all: Q[] = questionRows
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
      retired_at: asIso(q.retiredAt),
    }))
    .sort((a, b) => b.version - a.version);
  // The newest version of each question, not retired, in order.
  const current = Object.values(Object.fromEntries([...all].reverse().map((q) => [q.key, q])))
    .filter((q) => !q.retired_at)
    .sort((a, b) => a.section.localeCompare(b.section) || a.position - b.position);

  const sections = Object.fromEntries(
    ((sectionRows ?? []) as { section: string; status?: string; approved?: boolean; approved_at?: string | null; approvedAt?: Date | string | null }[]).map(
      (s) => [
        s.section,
        {
          approved: s.status === "approved" || Boolean(s.approved),
          approved_at: asIso(s.approved_at ?? s.approvedAt),
          approved_by: null,
        },
      ],
    ),
  );

  const frozen = (reportRow?.organizationSnapshot ?? null) as ProfileSnap | null;
  const report = reportRow
    ? {
        locked: reportRow.locked,
        submitted_at: asIso(reportRow.submittedAt),
        ack_name: reportRow.ackName,
        ack_role: reportRow.ackRole,
        ack_date: asDay(reportRow.ackDate),
        prior_report_url: reportRow.priorReportUrl,
      }
    : null;

  const dates = yearRow
    ? {
        opens_at: asIso(yearRow.opensAt),
        deadline_at: asIso(yearRow.deadlineAt),
        board_review_starts_on: asDay(yearRow.boardReviewStartsOn),
        board_review_ends_on: asDay(yearRow.boardReviewEndsOn),
        board_meeting_on: asDay(yearRow.boardMeetingOn),
        finalized_on: asDay(yearRow.finalizedOn),
      }
    : null;

  return {
    organization: org,
    year,
    dates,
    report,
    profile: await reportProfile(org.id, frozen),
    questions: current.map(({ id: _id, retired_at: _r, ...q }) => {
      void _id;
      void _r;
      return q;
    }),
    answers: Object.fromEntries(
      answerRows.map((a) => [
        a.questionKey,
        {
          text: a.textValue,
          doc: a.textDoc as RichDoc | null,
          number: a.numberValue,
          list: a.listValue,
          question_id: a.questionId,
          updated_at: asIso(a.updatedAt) ?? undefined,
        },
      ]),
    ),
    venues: (venues ?? []) as ReportData["venues"],
    sections,
    photos: [...photoRows]
      .sort((left, right) => asIso(left.addedAt)!.localeCompare(asIso(right.addedAt)!))
      .map((p) => ({ path: p.storagePath, type: p.contentType, photographer: p.photographer, caption: p.caption })),
    tracking: (tracking ?? null) as ReportData["tracking"],
    numbers: (numbers ?? null) as ReportData["numbers"],
    compliance: ((compliance ?? []) as { display_name: string; item: string; state: string }[]).map((c) => ({
      name: c.display_name,
      item: c.item,
      state: c.state,
    })),
    rubric: [...rubricRows]
      .sort((left, right) => String(right.score).localeCompare(String(left.score)) || left.position - right.position)
      .map((k) => ({
        key: k.key,
        score: k.score as RubricCriterion["score"],
        position: k.position,
        title: k.title,
        prompt: k.prompt,
      })),
  };
}

// Signed links for a report's photos (one hour). Only photos this person may read are signed.
export async function photoLinks(paths: string[]): Promise<Record<string, string>> {
  if (paths.length === 0) return {};
  const { data } = await serverStorage("report-photos").createSignedUrls(paths, 3600);
  return Object.fromEntries(
    ((data ?? []) as { path: string | null; signedUrl: string }[])
      .filter((d) => d.signedUrl && d.path)
      .map((d) => [d.path as string, d.signedUrl]),
  );
}

// Staff comments on one report, with names (Task 4.4).
export type ReportComment = {
  id: string; section: string; question_key: string | null; reply_to: string | null; body: string; is_staff: boolean;
  row_version: number; author_id: string; author: string; created_at: string; updated_at: string; resolved_at: string | null; resolved_by: string | null;
};
export async function loadComments(org: string, year: number): Promise<ReportComment[]> {
  const db = getDb();
  const actorId = await currentActorId();
  const [commentRows, people] = await Promise.all([
    db.orm.portal.ReportComment.where((row) => and(row.organizationId.eq(org), row.year.eq(year))).all(),
    callProcedure(actorId, "review_people", { p_org: org }).catch(() => [] as { id: string; display_name: string }[]),
  ]);
  const names = Object.fromEntries(((people ?? []) as { id: string; display_name: string }[]).map((p) => [p.id, p.display_name]));
  return [...commentRows]
    .sort((left, right) => asIso(left.createdAt)!.localeCompare(asIso(right.createdAt)!))
    .map((c) => ({
      id: c.id,
      section: c.section,
      question_key: c.questionKey,
      reply_to: c.replyToId,
      body: c.body,
      is_staff: c.isStaff,
      row_version: c.rowVersion,
      author_id: c.authorId,
      author: names[c.authorId] ?? "Someone",
      created_at: asIso(c.createdAt)!,
      updated_at: asIso(c.updatedAt)!,
      resolved_at: asIso(c.resolvedAt),
      resolved_by: c.resolvedById ? (names[c.resolvedById] ?? "someone") : null,
    }));
}
