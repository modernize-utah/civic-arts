import "server-only";
import { createClient } from "@/lib/data/client";
import type { AnswerType } from "./format";
import type { RichDoc } from "./rich-text";
import type { RubricCriterion } from "./review";
import type { ProfileSnap } from "./org-profile";
import { reportProfile } from "./profile-data";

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

// Live data for the board screen (the database decides whether this person may read it).
export async function loadReportData(org: { id: string; name: string; short_name: string }, year: number): Promise<ReportData> {
  const db = await createClient();
  const [yRes, qRes, rRes, sRes, aRes, vRes, tRes, cRes, nRes, phRes, kRes] = await Promise.all([
    db.from("report_years").select("opens_at, deadline_at, board_review_starts_on, board_review_ends_on, board_meeting_on, finalized_on").eq("year", year).maybeSingle(),
    db.from("report_questions").select("id, key, version, section, position, label, title, prompt, factors, answer_type, max_entries, required, retired_at").eq("year", year).order("version", { ascending: false }),
    db.from("annual_reports").select("locked, submitted_at, ack_name, ack_role, ack_date, prior_report_url, organization_snapshot").eq("organization_id", org.id).eq("year", year).maybeSingle(),
    db.rpc("report_sections_status", { p_org: org.id, p_year: year }),
    db.from("report_answers").select("question_key, question_id, text_value, text_doc, number_value, list_value, updated_at").eq("organization_id", org.id).eq("year", year),
    db.rpc("report_venues", { p_org: org.id, p_year: year }),
    db.rpc("report_tracking", { p_org: org.id, p_year: year }),
    db.rpc("report_compliance", { p_org: org.id, p_year: year }),
    db.rpc("report_numbers", { p_org: org.id, p_year: year }),
    db.from("report_photos").select("storage_path, content_type, photographer, caption").eq("organization_id", org.id).eq("report_year", year).order("added_at"),
    db.from("rubric_criteria").select("key, score, position, title, prompt").eq("year", year).order("score", { ascending: false }).order("position"),
  ]);
  type Q = SnapQuestion & { id: string; retired_at: string | null };
  const all = (qRes.data ?? []) as Q[];
  // The newest version of each question, not retired, in order.
  const current = Object.values(Object.fromEntries([...all].reverse().map((q) => [q.key, q]))).filter((q) => !q.retired_at)
    .sort((a, b) => a.section.localeCompare(b.section) || a.position - b.position);
  const sections = Object.fromEntries(((sRes.data ?? []) as { section: string; status: string; approved_at: string | null }[])
    .map((s) => [s.section, { approved: s.status === "approved", approved_at: s.approved_at, approved_by: null }]));
  const { organization_snapshot: frozen, ...report } = (rRes.data ?? {}) as NonNullable<ReportData["report"]> & { organization_snapshot?: ProfileSnap | null };
  return {
    organization: org,
    year,
    dates: yRes.data ?? null,
    report: rRes.data ? report : null,
    profile: await reportProfile(org.id, frozen),
    questions: current.map(({ id: _id, retired_at: _r, ...q }) => { void _id; void _r; return q; }),
    answers: Object.fromEntries(((aRes.data ?? []) as { question_key: string; question_id: string; text_value: string | null; text_doc: RichDoc | null; number_value: number | null; list_value: unknown; updated_at: string }[])
      .map((a) => [a.question_key, { text: a.text_value, doc: a.text_doc, number: a.number_value, list: a.list_value, question_id: a.question_id, updated_at: a.updated_at }])),
    venues: (vRes.data ?? []) as ReportData["venues"],
    sections,
    photos: ((phRes.data ?? []) as { storage_path: string; content_type: string; photographer: string | null; caption: string | null }[])
      .map((p) => ({ path: p.storage_path, type: p.content_type, photographer: p.photographer, caption: p.caption })),
    tracking: (tRes.data ?? null) as ReportData["tracking"],
    numbers: (nRes.data ?? null) as ReportData["numbers"],
    compliance: ((cRes.data ?? []) as { display_name: string; item: string; state: string }[]).map((c) => ({ name: c.display_name, item: c.item, state: c.state })),
    rubric: (kRes.data ?? []) as RubricCriterion[],
  };
}

// Signed links for a report's photos (one hour). Only photos this person may read are signed.
export async function photoLinks(paths: string[]): Promise<Record<string, string>> {
  if (paths.length === 0) return {};
  const db = await createClient();
  const { data } = await db.storage.from("report-photos").createSignedUrls(paths, 3600);
  return Object.fromEntries((data ?? []).filter((d) => d.signedUrl && d.path).map((d) => [d.path as string, d.signedUrl as string]));
}

// Staff comments on one report, with names (Task 4.4).
export type ReportComment = {
  id: string; section: string; question_key: string | null; reply_to: string | null; body: string; is_staff: boolean;
  row_version: number; author_id: string; author: string; created_at: string; updated_at: string; resolved_at: string | null; resolved_by: string | null;
};
export async function loadComments(org: string, year: number): Promise<ReportComment[]> {
  const db = await createClient();
  const [cRes, pRes] = await Promise.all([
    db.from("report_comments").select("id, section, question_key, reply_to, body, is_staff, row_version, author_id, created_at, updated_at, resolved_at, resolved_by")
      .eq("organization_id", org).eq("year", year).order("created_at"),
    db.rpc("review_people", { p_org: org }),
  ]);
  const names = Object.fromEntries(((pRes.data ?? []) as { id: string; display_name: string }[]).map((p) => [p.id, p.display_name]));
  return ((cRes.data ?? []) as Omit<ReportComment, "author">[]).map((c) => ({
    ...c,
    author: names[c.author_id] ?? "Someone",
    resolved_by: c.resolved_by ? (names[c.resolved_by] ?? "someone") : null,
  }));
}
