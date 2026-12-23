import Form from "next/form";
import { cardClass, fieldClass, filtersClass, hintClass, inlineFormClass, tableWrapClass, selectClass, inputClass, sectionHeadClass, coverClass, messageClass, tableClass, confirmClass, historyClass, thanksClass, reportExtraClass, detailsSummaryClass } from "@mc/portal-core/ui-classes";
import { flagFillClass } from "@mc/portal-core/ui-misc";
import {
  ackClass,
  annualClass,
  besideClass,
  coverArtClass,
  coverDaysLeftSoonClass,
  coverDueClass,
  coverInnerClass,
  coverKickerClass,
  coverNoteClass,
  coverOrgClass,
  coverTitleClass,
  factClass,
  factorImpactClass,
  factorWellnessClass,
  flagClass,
  inlineFormFieldClass,
  progressClass,
  questionClass,
  questionMetaClass,
  questionNeedsClass,
  railClass,
  railDotApprovedClass,
  railDotAttentionClass,
  railDotDraftClass,
  railDotEmptyClass,
  railHeadClass,
  railLinkClass,
  railListClass,
  railNameClass,
  railNavClass,
  railScrimClass,
  railStateClass,
  railTitleClass,
  reportSectionClass,
  thanksArtClass,
  trackingClass,
} from "@mc/portal-core/ui-annual";
import { railCountClass } from "@mc/portal-core/ui-board";
import { buttonVariants } from "@mc/ui";
import { Fragment } from "react";
import { DrawnCheck } from "@mc/portal-core/components/DrawnCheck";
import Link from "next/link";
import { Breadcrumb } from "@mc/portal-core/components/Breadcrumb";
import { Notice, ProblemMessage, Badge } from "@mc/portal-core/components/Notice";
import { SubmitButton } from "@mc/portal-core/components/SubmitButton";
import { AnswerField, type AnswerHistory } from "@/components/AnswerField";
import { ApproveSection } from "@/components/ApproveSection";
import type { RichDoc } from "@mc/portal-core/annual/rich-text";
import { ConfirmSubmit } from "@/components/ConfirmSubmit";
import { PhotoPanel, type PanelPhoto } from "@/components/PhotoPanel";
import { CommentThreads } from "@/components/CommentThreads";
import { TrackedNumbers } from "@/components/TrackedNumbers";
import { loadComments, type ReportComment } from "@/lib/annual/report-data";
import { ProfileView } from "@/components/ProfileView";
import { reportProfile } from "@mc/portal-core/annual/profile-data";
import { FOLLOW_UP, needsFollowUp, type ProfileSnap } from "@mc/portal-core/annual/org-profile";
import { callProcedure, currentActorId, getAccess, serverStorage } from "@/lib/data/client";
import { findOrgByRoute, orgRouteKey } from "@mc/portal-core/org-slug";
import { getDb } from "@mc/db";
import { and, or } from "@prisma/orm-postgres/orm-client";
import { daysLeft, daysLeftText } from "@/lib/annual/review";
import { budgetSummary } from "@/lib/finance/budgets";
import {
  annualDraftKey,
  fiscalYearText,
  fillPrompt,
  volunteersText,
  SECTION_STATUS,
  SECTIONS,
  utahDate,
  utahDateTime,
  type AnswerType,
  type AnswerValue,
  type ReportWindow,
  type SectionKey,
  type SectionStatus,
} from "@mc/portal-core/annual/format";
import { approveSection, reopenAnnual, savePriorReportUrl, submitAnnual, unlockSection } from "../actions";

export const metadata = { title: "Annual report" };

type Search = { org?: string; year?: string; msg?: string };
type Org = { id: string; name: string; short_name: string; slug?: string; can_enter: boolean; can_approve: boolean; window_state: ReportWindow };
type Year = { id: string; year: number; opens_at: string | null; deadline_at: string | null; board_review_starts_on: string | null; board_review_ends_on: string | null };
type Question = {
  id: string; key: string; version: number; section: string; position: number; label: string | null; title: string | null; prompt: string;
  factors: string[]; answer_type: AnswerType; max_entries: number | null; required: boolean; shows: string | null; retired_at: string | null;
};
type Answer = { id: string; question_key: string; question_id: string; text_value: string | null; text_doc: RichDoc | null; number_value: number | null; list_value: unknown; row_version: number; updated_by: string; updated_at: string };

function asIso(value: Date | string | null | undefined) {
  if (value == null) return null;
  return value instanceof Date ? value.toISOString() : String(value);
}
function asDay(value: Date | string | null | undefined) {
  const iso = asIso(value);
  return iso ? iso.slice(0, 10) : null;
}

// History rows stay plain text (FLD-15 C.4), so only the current answer brings its document.
const valueOf = (a: { text_value: string | null; text_doc?: RichDoc | null; number_value: number | null; list_value: unknown }): AnswerValue => ({
  text: a.text_value,
  doc: a.text_doc ?? null,
  number: a.number_value,
  entries: Array.isArray(a.list_value) ? (a.list_value as string[]) : null,
  venues: a.list_value && !Array.isArray(a.list_value) ? (a.list_value as Record<string, string>) : null,
});

const Dot = ({ status }: { status: SectionStatus }) => {
  const cls = status === "approved" ? railDotApprovedClass : status === "draft" ? railDotDraftClass : status === "needs_attention" ? railDotAttentionClass : railDotEmptyClass;
  return (
    <span className={cls} aria-hidden="true">
      {status === "approved" && (
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round"><rect width="18" height="11" x="3" y="11" rx="2" ry="2" /><path d="M7 11V7a5 5 0 0 1 10 0v4" /></svg>
      )}
      {status === "draft" && (
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="4" strokeLinecap="round"><circle cx="12" cy="12" r="1" /><circle cx="19" cy="12" r="1" /><circle cx="5" cy="12" r="1" /></svg>
      )}
      {status === "needs_attention" && (
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3.2" strokeLinecap="round"><path d="M12 5v8" /><path d="M12 18.5h.01" /></svg>
      )}
    </span>
  );
};

const Flag = () => (
  <span className={flagClass}>
    <svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
      <path d="M4 15s1-1 4-1 5 2 8 2 4-1 4-1V3s-1 1-4 1-5-2-8-2-4 1-4 1z" className={flagFillClass} />
      <line x1="4" x2="4" y1="22" y2="15" />
    </svg>
    Needs attention
  </span>
);

const Factors = ({ list }: { list: readonly string[] }) => (
  <>
    {list.includes("wellness") && <span className={factorWellnessClass}>Wellness factor</span>}
    {list.includes("impact") && <span className={factorImpactClass}>Impact factor</span>}
  </>
);

// Tasks 4.2 and 4.3: an AO's annual report, in the approved design. Answers save on their own; the chair
// approves and locks each section, then signs the acknowledgment and submits.
export default async function AnnualPage({ searchParams }: { searchParams: Promise<Search> }) {
  const s = await searchParams;
  const access = await getAccess();
  const actorId = await currentActorId();
  const yearRows = await getDb().orm.portal.ReportYear.all();
  const years: Year[] = [...yearRows]
    .sort((a, b) => b.year - a.year)
    .map((y) => ({
      id: y.id,
      year: y.year,
      opens_at: asIso(y.opensAt),
      deadline_at: asIso(y.deadlineAt),
      board_review_starts_on: asDay(y.boardReviewStartsOn),
      board_review_ends_on: asDay(y.boardReviewEndsOn),
    }));
  const year = years.find((y) => String(y.year) === s.year) ?? years[0];
  const orgs = year ? (((await callProcedure(actorId, "my_annual_orgs", { p_year: year.year }).catch(() => [])) ?? []) as Org[]) : [];
  const org = findOrgByRoute(orgs, s.org) ?? (orgs.length === 1 ? orgs[0] : undefined);

  return (
    <>
      <Breadcrumb items={[{ label: "Annual report" }]} />
      <h1>Annual report</h1>
      <p data-ui="hint" className={hintClass}>
        Each organization&apos;s annual report, answered in the portal. Answers save on their own as you type. The Chair or Vice Chair
        approves each section, then signs and submits.
        {access?.is_admin && <> Administrators set each year&apos;s dates and questions on <Link href="/annual/years">Report years</Link>.</>}
      </p>
      <Notice msg={s.msg} />
      {years.length === 0 ? (
        <p>No report years yet.</p>
      ) : orgs.length === 0 ? (
        <p>You do not have access to any organization&apos;s annual report.</p>
      ) : (
        <Form prefetch={false} action="/annual" key={JSON.stringify(s)} data-ui="filters" className={filtersClass} aria-label="Choose a report">
          <div data-ui="field" className={fieldClass}>
            <label htmlFor="ar-org">Organization</label>
            <select id="ar-org" name="org" defaultValue={org ? orgRouteKey(org) : ""} required className={selectClass}>
              {!org && <option value="">Choose</option>}
              {orgs.map((o) => <option key={o.id} value={orgRouteKey(o)}>{o.name}</option>)}
            </select>
          </div>
          <div data-ui="field" className={fieldClass}>
            <label htmlFor="ar-year">Report year</label>
            <select id="ar-year" name="year" defaultValue={year?.year} className={selectClass}>
              {years.map((y) => <option key={y.year} value={y.year}>{y.year}</option>)}
            </select>
          </div>
          <SubmitButton label="Open" pendingLabel="Opening…" />
        </Form>
      )}
      {org && year && access && (
        <Report org={org} year={year} personName={access.display_name} isAdmin={access.is_admin} personId={access.person_id} staff={Boolean(access.sees_staff_review)} />
      )}
    </>
  );
}

async function Report({ org, year, personName, isAdmin, personId, staff }: { org: Org; year: Year; personName: string; isAdmin: boolean; personId: string; staff: boolean }) {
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
  // Task 4.4: staff comments and replies; Task 4.6: finalized versions.
  // Step 13: the Organization profile (frozen at submit). Step 15: finance forms moved to the Finance forms page.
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

  // The current version of each question (the newest), not retired, in order.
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
    .map((p) => ({ id: p.id, kind: p.kind, name: p.name, starts_on: asDay(p.startsOn)! }))
    .filter((p) => [`${y}-01-01`, `${y}-07-01`, `${y + 1}-07-01`].includes(p.starts_on));
  const calendar = periods.find((p) => p.kind === "calendar_year" && p.starts_on === `${y}-01-01`);
  const nextFy = periods.find((p) => p.kind === "fiscal_year" && p.starts_on === `${y + 1}-07-01`);
  const nextBudget = nextFy ? await budgetSummary(org.id, nextFy.id) : null;

  const win = org.window_state;
  const locked = Boolean(report?.locked);
  const canWrite = org.can_enter && win === "open" && !locked;
  const store = annualDraftKey(org.id, y);
  const approvedCount = SECTIONS.filter((x) => statuses[x.key]?.status === "approved").length;
  const sectionTitle = (k: string) => SECTIONS.find((x) => x.key === k)?.title ?? k;
  const sectionLocked = (k: string) => statuses[k]?.status === "approved";
  // Comments: staff write them once the report is submitted; the AO's members reply.
  const canReply = staff || org.can_enter || org.can_approve;
  const openComments = comments.filter((c) => !c.reply_to && !c.resolved_at);
  const openBySection = openComments.reduce<Record<string, number>>((acc, c) => ({ ...acc, [c.section]: (acc[c.section] ?? 0) + 1 }), {});
  const threads = (section: string, question: string | null, title: string) => {
    const list: ReportComment[] = comments.filter((c) => c.section === section && (c.question_key ?? null) === question);
    return (
      <CommentThreads org={org.id} year={y} section={section} question={question} title={title} comments={list} me={personId}
        canComment={staff && locked} canReply={canReply} />
    );
  };
  const fact = (v: number | null | undefined, word: string) => (v === null || v === undefined ? "Not entered" : `${Number(v).toLocaleString("en-US")}${word}`);

  const beside = (q: Question) => {
    if (!q.shows || !numbers) return null;
    if (q.shows === "attendance") {
      return (
        <div className={besideClass}>
          <p className={factClass}><b>{fact(numbers.attendance, "")}</b>Attendance in the portal ({numbers.attendance_events} of {numbers.events} events counted)</p>
        </div>
      );
    }
    if (q.shows === "volunteer_hours") {
      return <div className={besideClass}><p className={factClass}><b>{fact(numbers.volunteer_hours, " hours")}</b>Volunteer hours in the portal{numbers.volunteers ? `, ${volunteersText(numbers.volunteers)}` : ""}</p></div>;
    }
    if (q.shows === "goals") {
      return <p data-ui="hint" className={hintClass}>{calendar ? <Link href={`/summary?org=${orgRouteKey(org)}&period=${calendar.id}`}>See {y} goals and results on the Annual summary</Link> : `No ${y} reporting period yet.`}</p>;
    }
    if (q.shows === "budget") return <p data-ui="hint" className={hintClass}><Link href="/budgets">See the budget figures on Budgets</Link> (finance readers only).</p>;
    return null;
  };

  const questionBlock = (q: Question) => {
    const a = answers.find((x) => x.question_key === q.key);
    const older = a && a.question_id !== q.id ? byId[a.question_id] : undefined;
    const h: AnswerHistory[] = a
      ? history.filter((x) => x.answer_id === a.id).map((x) => ({ row_version: x.row_version, value: valueOf(x), by: names[x.changed_by] ?? "someone", at: x.changed_at }))
      : [];
    const empty = !a || (q.answer_type === "text" && !a.text_value) || (q.answer_type === "number" && a.number_value === null) ||
      (q.answer_type === "entries" && !(Array.isArray(a.list_value) && a.list_value.length)) ||
      (q.answer_type === "venue_capacity" && venues.some((v) => !(a.list_value as Record<string, string> | null)?.[v.id]));
    const needs = q.required && empty && (statuses[q.section]?.status === "needs_attention");
    return (
      <div key={q.key} className={needs ? questionNeedsClass : questionClass} id={`q-${q.key}`}>
        {q.title && <h4>{q.label ? `${q.label}. ` : ""}{fillPrompt(q.title, y)}</h4>}
        <p>{fillPrompt(q.prompt, y)}{!q.required && <span data-ui="hint" className={hintClass}> (optional)</span>}</p>
        {(q.factors.length > 0 || needs) && <p className={questionMetaClass}><Factors list={q.factors} />{needs && <Flag />}</p>}
        {older && <p data-ui="hint" className={hintClass}>Answered when the question read: &ldquo;{fillPrompt(older.prompt, y)}&rdquo;</p>}
        {beside(q)}
        <AnswerField
          kind="annual"
          org={org.id}
          year={y}
          qkey={q.key}
          type={q.answer_type}
          maxEntries={q.max_entries ?? 3}
          label={fillPrompt(q.title ?? q.prompt, y)}
          prompt={q.prompt}
          hint={["q11", "q12", "q13", "q16"].includes(q.key) ? "Do not name youth participants." : undefined}
          venues={venues}
          saved={{ value: a ? valueOf(a) : null, row_version: a?.row_version ?? 0, at: a?.updated_at ?? null, by: a ? (names[a.updated_by] ?? null) : null }}
          history={h}
          locked={!canWrite || sectionLocked(q.section)}
          personName={personName}
          storeKey={store}
        />
        {threads(q.section, q.key, q.label ? `question ${q.label}` : fillPrompt(q.title ?? q.prompt, y).slice(0, 60))}
      </div>
    );
  };

  const head = (key: SectionKey, factors: readonly string[]) => {
    const st = statuses[key]?.status ?? "not_started";
    return (
      <div data-ui="section-head" className={sectionHeadClass}>
        <h3>{sectionTitle(key)}</h3>
        <Factors list={factors} />
        {st === "needs_attention" ? <Flag /> : <Badge tone={st === "approved" ? "good" : st === "draft" ? "warn" : "muted"}>{SECTION_STATUS[st]}</Badge>}
        {/* Email reminders Part 1 (criterion 11): administrators send a reminder about a section not yet approved. */}
        {isAdmin && !locked && st !== "approved" && (
          <Link href={`/reminders/send?type=annual&ref=${encodeURIComponent(JSON.stringify({ org: org.id, year: year.year, section: key }))}`}>Send a reminder</Link>
        )}
      </div>
    );
  };
  const headWithComments = (key: SectionKey, factors: readonly string[]) => (
    <>
      {head(key, factors)}
      {threads(key, null, sectionTitle(key))}
    </>
  );

  const foot = (key: SectionKey) => {
    const st = statuses[key];
    const reason = win !== "open" ? (win === "closed" ? "the report is closed" : "the report is not open yet")
      : locked ? "the report is submitted"
      : st && st.missing > 0 ? `${st.missing} required ${st.missing === 1 ? "answer" : "answers"} missing`
      : key === "photos" && photos.some((p) => !p.photographer) ? "a photo needs the photographer's name"
      : undefined;
    return (
      <ApproveSection
        approveAction={approveSection}
        unlockAction={unlockSection}
        org={org.id}
        year={y}
        section={key}
        title={sectionTitle(key)}
        approved={st?.status === "approved"}
        approvedText={st?.approved_at ? `Approved and locked by ${names[st.approved_by ?? ""] ?? "the chair"}, ${utahDate(st.approved_at)}` : "Approved and locked"}
        canApprove={org.can_approve && win === "open" && !locked}
        blockedReason={reason}
      />
    );
  };

  const complianceBy = compliance.reduce<Record<string, { name: string; items: { item: string; state: string }[] }>>((acc, c) => {
    (acc[c.person_id] ??= { name: c.display_name, items: [] }).items.push({ item: c.item, state: c.state });
    return acc;
  }, {});
  const complianceDone = compliance.length > 0 && compliance.every((c) => c.state === "done");
  const notApproved = SECTIONS.filter((x) => statuses[x.key]?.status !== "approved").map((x) => x.title);

  return (
    <div className={annualClass}>
      <nav className={railClass} data-ui="rail" aria-label="Report sections">
        <div className={railNavClass}>
          <div className={railHeadClass} tabIndex={0} aria-label="Report sections menu">
            <svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="m3 17 2 2 4-4" /><path d="m3 7 2 2 4-4" /><path d="M13 6h8" /><path d="M13 12h8" /><path d="M13 18h8" /></svg>
            <span className={railTitleClass}>Report sections</span>
          </div>
          <ol className={railListClass}>
            {SECTIONS.map((x) => {
              const st = statuses[x.key]?.status ?? "not_started";
              return (
                <Fragment key={x.key}>
                  <li>
                    <a className={railLinkClass} href={`#s-${x.key}`}>
                      <Dot status={st} /><span className={railNameClass}>{x.title}</span>
                      {openBySection[x.key] ? <span className={railCountClass} aria-label={`${openBySection[x.key]} open ${openBySection[x.key] === 1 ? "comment" : "comments"}`}>{openBySection[x.key]}</span> : null}
                      <span className={railStateClass}>{SECTION_STATUS[st]}</span>
                    </a>
                  </li>
                  {x.key === "data_tracking" && (
                    <li><a className={railLinkClass} href="#s-tracked"><Dot status="not_started" /><span className={railNameClass}>Numbers tracked</span><span className={railStateClass}>For reading</span></a></li>
                  )}
                </Fragment>
              );
            })}
            <li><a className={railLinkClass} href="#s-agreement"><Dot status={locked ? "approved" : "not_started"} /><span className={railNameClass}>Agreement and submit</span><span className={railStateClass}>{locked ? "Submitted" : "Not submitted"}</span></a></li>
          </ol>
        </div>
      </nav>

      {/* Dims everything but the section menu while it is open (Dillon 2026-11-10). */}
      <div className={railScrimClass} data-ui="rail-scrim" aria-hidden="true" />
      <div>
      <section className={coverClass} aria-labelledby="cover-h" data-ui="cover">
        <div className={coverArtClass}>
          { }
          <img src="/brand/caswj_text_white_transparent.svg" alt="Cultural Arts Society of West Jordan" />
        </div>
        <div className={coverInnerClass}>
          <p className={coverKickerClass}>Annual report</p>
          <h2 className={coverTitleClass} id="cover-h">{y} Annual Report</h2>
          <p className={coverOrgClass}>{org.name}</p>
          <div className={coverDueClass}>
            <span>Opens <strong>{year.opens_at ? utahDateTime(year.opens_at) : "date not set"}</strong></span>
            <span>Deadline <strong>{year.deadline_at ? utahDateTime(year.deadline_at) : "date not set"}</strong></span>
            {/* Step 16: days left, only while open and not submitted; gold in the last 7 days. */}
            {(() => {
              if (!year.opens_at || !year.deadline_at || locked || report?.open_after_deadline) return null;
              const now = new Date();
              if (now.getTime() < Date.parse(year.opens_at)) return null;
              const n = daysLeft(year.deadline_at, now);
              return n === null ? null : <strong className={n <= 7 ? coverDaysLeftSoonClass : "days-left"}>{daysLeftText(n)}</strong>;
            })()}
            <span>{approvedCount} of {SECTIONS.length} sections approved</span>
          </div>
          <div className={progressClass} aria-hidden="true"><span style={{ width: `${(approvedCount / SECTIONS.length) * 100}%` }} /></div>
          <p className={coverNoteClass}><em>Failure to submit the Annual Report by this deadline may result in a reduction of awarded funds.</em></p>
        </div>
      </section>

      {/* Dillon 2026-11-11: administrators work outside the dates until a final report exists (the database
          says the report is open for them); say so, so the dates do not look wrong. */}
      {isAdmin && win === "open" && !locked && !latestFinal && (() => {
        // Request-time snapshot for the outside-dates admin note (server render).
        // eslint-disable-next-line react-hooks/purity -- intentional request clock
        const now = Date.now();
        const outside = !year.opens_at || !year.deadline_at
          ? "this year's dates are not set"
          : now < Date.parse(year.opens_at)
            ? "the report has not opened yet"
            : now >= Date.parse(year.deadline_at) && !report?.open_after_deadline
              ? "the deadline has passed"
              : null;
        return outside ? (
          <div className={messageClass} role="status" data-ui="message">
            <p>Administrator: {outside}, but administrators can make changes until a final report exists. Organization leaders follow the dates.</p>
          </div>
        ) : null;
      })()}
      {win === "unset" && <div className={messageClass} role="status" data-ui="message"><p>An administrator has not set this year&apos;s dates yet. The questions can be read, but not answered.</p></div>}
      {win === "preview" && <div className={messageClass} role="status" data-ui="message"><p>Preview: the report opens {year.opens_at ? utahDateTime(year.opens_at) : "soon"}. Until then the questions can be read, but not answered.</p></div>}
      {win === "closed" && !locked && <ProblemMessage><p>Not submitted by the deadline. The report is closed; only a CASWJ administrator can reopen it.</p></ProblemMessage>}
      {latestFinal && (
        <div className={messageClass} role="status" data-ui="message">
          <p>
            {latestFinal.status === "final" ? "Final" : "Finalized as not submitted"}, version {latestFinal.version}, {utahDate(latestFinal.finalized_at)}.{" "}
            <Link href={`/annual/final?org=${orgRouteKey(org)}&year=${y}`}>Open the final report</Link>
          </p>
        </div>
      )}
      {openComments.length > 0 && (
        <div className={messageClass} role="status" data-ui="message">
          <p>CASWJ staff left {openComments.length} open {openComments.length === 1 ? "comment" : "comments"} on this report. Comments and replies never change an answer.</p>
        </div>
      )}
      {locked && <div className={messageClass} role="status" data-ui="message"><p>Submitted by {report?.ack_name}, {report?.ack_role}, on {report?.ack_date ? utahDate(`${report.ack_date}T12:00:00Z`) : ""}. The report is read-only.</p></div>}

      <section data-ui="card" className={cardClass} aria-labelledby="intro-h">
        <h3 id="intro-h">Introduction</h3>
        <p>
          <em>
            As part of the Cultural Arts Society of West Jordan&apos;s commitment to fostering growth, transparency, and impactful programming,
            the Board of Directors will carefully review your responses in this {y} Annual Report. Utilizing a standardized rubric, we will
            evaluate each organization&apos;s submissions to assess growth, impact, and the effective use of allocated funds.
          </em>
        </p>
        <p data-ui="hint" className={hintClass}>A pink flag marks something that needs attention. Wellness and Impact tags show which score a question supports.</p>
        {report?.prior_report_url ? (
          <p><a href={report.prior_report_url} target="_blank" rel="noopener noreferrer">{org.short_name}&apos;s earlier annual report (Google Doc, opens in a new tab)</a></p>
        ) : null}
        {isAdmin && (
          <form action={savePriorReportUrl} data-ui="inline-form" className={inlineFormClass}>
            <input type="hidden" name="org" value={org.id} />
            <input type="hidden" name="year" value={y} />
            <div data-ui="field" className={`${fieldClass} ${inlineFormFieldClass}`}>
              <label htmlFor="prior-url">Link to {org.short_name}&apos;s earlier report (administrators)</label>
              <input id="prior-url" name="url" type="url" defaultValue={report?.prior_report_url ?? ""} placeholder="https://docs.google.com/..." className={inputClass} />
            </div>
            <SubmitButton label="Save link" pendingLabel="Saving…" variant="outline" />
          </form>
        )}
      </section>

      <section data-ui="card" className={`${cardClass} ${reportSectionClass}`} id="s-organization" aria-label={sectionTitle("organization")}>
        {headWithComments("organization", [])}
        <p>
          {org.name}&apos;s Organization profile: mission, communication and documents. It carries over from year to year.
          {locked && frozen ? " This is the copy kept when the report was submitted."
            : locked ? " This report was submitted before the Organization section existed, so the profile is shown as it is now."
            : " It is shown here as it is now, and a copy is kept when the report is submitted."}
        </p>
        {!locked && org.can_approve && (
          <p><Link className={buttonVariants({ variant: "outline" })} href={`/organizations/${orgRouteKey(org)}/profile`}>Edit on the Profile page</Link></p>
        )}
        {needsFollowUp(profile.channels, profile.other_channel) && <ProblemMessage as="p">{FOLLOW_UP}</ProblemMessage>}
        <ProfileView profile={profile} />
        {foot("organization")}
      </section>

      <section data-ui="card" className={`${cardClass} ${reportSectionClass}`} id="s-data_tracking" aria-label={sectionTitle("data_tracking")}>
        {headWithComments("data_tracking", ["wellness"])}
        <p>The records this report relies on for January to December {y}, with their state in the portal.</p>
        {tracking ? (
          <ul className={trackingClass}>
            <li><strong>Volunteer hours:</strong> Logged in Time Track{numbers?.volunteer_hours != null ? ` (${fact(numbers.volunteer_hours, " hours")}${numbers.volunteers ? `, ${volunteersText(numbers.volunteers)}` : ""})` : ""}. <Link href="/volunteers">Volunteer hours</Link></li>
            <li><strong>Event attendance</strong> <span className={factorImpactClass}>Impact factor</span>: {tracking.events_with_attendance} of {tracking.events} events have attendance entered. <Link href={`/reporting?org=${orgRouteKey(org)}`}>Reporting</Link></li>
            <li><strong>Committee roles</strong> as of January 31, {y + 1}: {tracking.committee_roles} positions recorded.</li>
            <li><strong>Event locations:</strong> {tracking.events_with_location} of {tracking.events} events have a venue.</li>
            <li><strong>{y + 1} events:</strong> {tracking.next_year_events} entered so far.</li>
            <li><strong>CASWJ Corner building requests:</strong> confirm every building use request was submitted. <a href="https://wjarts.org/portal#building-use-request-form" target="_blank" rel="noopener noreferrer">Building use request form (wjarts.org, opens in a new tab)</a></li>
          </ul>
        ) : <p data-ui="hint" className={hintClass}>Not available.</p>}
        {foot("data_tracking")}
      </section>

      <section data-ui="card" className={`${cardClass} ${reportSectionClass}`} id="s-tracked" aria-labelledby="tracked-h">
        <div data-ui="section-head" className={sectionHeadClass}>
          <h3 id="tracked-h">Numbers tracked for {org.short_name}, {y}</h3>
        </div>
        <p>Every other number the portal tracks for {org.name} this year, by area. For reading only; nothing here needs approval.</p>
        <TrackedNumbers org={{ id: org.id, name: org.name, short_name: org.short_name, slug: org.slug, kind: "ao", can_submit: false }} year={y} />
      </section>

      <section data-ui="card" className={`${cardClass} ${reportSectionClass}`} id="s-compliance" aria-label={sectionTitle("compliance")}>
        {headWithComments("compliance", ["wellness"])}
        <p>
          Key volunteers and committee members, with their compliance items, as of January 31, {y + 1}. CASWJ administrators update these on
          the onboarding checklists; everyone else reads them here.
        </p>
        <p><strong>Compliance status for {org.short_name}:</strong> {compliance.length === 0 ? "No key volunteers or committee members listed yet" : complianceDone ? "Complete" : "In progress"}</p>
        {compliance.length > 0 && (
          <div data-ui="table-wrap" className={tableWrapClass}>
            <table className={tableClass} data-ui="table">
              <thead><tr><th scope="col">Person</th><th scope="col">Items</th></tr></thead>
              <tbody>
                {Object.entries(complianceBy).map(([id, p]) => (
                  <tr key={id}>
                    <td>{p.name}</td>
                    <td>{p.items.map((i) => `${i.item}: ${i.state === "done" ? "done" : i.state === "due" ? "due" : i.state === "late" ? "late" : "not done"}`).join("; ")}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        {foot("compliance")}
      </section>

      {(["reflection", "financial_compliance", "financial_planning"] as const).map((key) => (
        <section key={key} data-ui="card" className={`${cardClass} ${reportSectionClass}`} id={`s-${key}`} aria-label={sectionTitle(key)}>
          {headWithComments(key, SECTIONS.find((x) => x.key === key)!.factors)}
          {key === "reflection" && <p>Please respond on behalf of your organization as a whole. These questions give context for the Wellness and Impact scores.</p>}
          {key === "financial_planning" && (
            <div className={questionClass}>
              <h4>1. Budget Completion Status</h4>
              <p>Has your organization completed a proposed budget for the {fiscalYearText(y + 1)} fiscal year? Please note that increases to program funding are unlikely, except under special circumstances.</p>
              <p>
                <strong>{nextFy ? (nextBudget === null ? "Visible to finance readers only" : nextBudget.imported ? "Complete" : "Incomplete") : `No ${fiscalYearText(y + 1)} period yet`}</strong>
                {" "}<Link href="/budgets">Budgets</Link>
              </p>
            </div>
          )}
          {current.filter((q) => q.section === key).map(questionBlock)}
          {foot(key)}
        </section>
      ))}

      <section data-ui="card" className={`${cardClass} ${reportSectionClass}`} id="s-photos" aria-label={sectionTitle("photos")}>
        {headWithComments("photos", [])}
        <p>Photos from the year. Each needs the photographer&apos;s name; the credit shows as &ldquo;Photo: [photographer]&rdquo;.</p>
        <PhotoPanel target={{ org: org.id, kind: "annual", year: y }} photos={photos} canEdit={canWrite && !sectionLocked("photos")} />
        {foot("photos")}
      </section>

      <section data-ui="card" className={`${cardClass} ${reportSectionClass}`} id="s-agreement" aria-labelledby="agree-h">
        <div data-ui="section-head" className={sectionHeadClass}><h3 id="agree-h">Final agreement and acknowledgment</h3></div>
        <p>
          By submitting this Annual Report, we confirm that the information provided is accurate and complete to the best of our knowledge and
          reflects a good-faith effort to report honestly on our organization&apos;s activities, operations, and impact.
        </p>
        <p>
          We acknowledge and understand CASWJ&apos;s reporting and marketing requirements, including the expectation that all events have complete
          details and required promotional materials submitted at least 45 days in advance using the designated{" "}
          <a href="https://docs.google.com/forms/d/e/1FAIpQLSedPDuUoiKls1XXwxcPRuErQlLNlfpmbavH5JA3bZU5BHSBXA/viewform" target="_blank" rel="noopener noreferrer">event submission form (opens in a new tab)</a>.
          Events with incomplete information or missing promotional graphics by the 45-day deadline may not receive social media promotion or
          distribution through CASWJ marketing channels.
        </p>
        <dl className={ackClass}>
          <div><dt>Authorized representative</dt><dd>{locked ? report?.ack_name : org.can_approve ? personName : "Filled in when the Chair or Vice Chair submits"}</dd></div>
          <div><dt>Role or title</dt><dd>{locked ? report?.ack_role : "Filled in from their position"}</dd></div>
          <div><dt>Date</dt><dd>{locked && report?.ack_date ? utahDate(`${report.ack_date}T12:00:00Z`) : "The day it is submitted"}</dd></div>
        </dl>
        {!locked && org.can_approve && win === "open" && (
          <ConfirmSubmit
            action={submitAnnual}
            fields={{ org: org.id, year: String(y) }}
            label="Sign and submit"
            question={`Submit the ${y} annual report for ${org.short_name}? It cannot be changed after this unless a CASWJ administrator reopens it.`}
            disabledReason={notApproved.length ? `Approve every section first. Not approved yet: ${notApproved.join(", ")}.` : undefined}
          />
        )}
        {!locked && !org.can_approve && <p data-ui="hint" className={hintClass}>The AO&apos;s Chair or Vice Chair signs and submits the report.</p>}
        {isAdmin && (locked || win === "closed") && (
          <form action={reopenAnnual} className={confirmClass} data-ui="confirm">
            <input type="hidden" name="org" value={org.id} />
            <input type="hidden" name="year" value={y} />
            <div data-ui="field" className={fieldClass}>
              <label htmlFor="ar-reason">Reason for reopening {org.short_name}&apos;s report</label>
              <input id="ar-reason" name="reason" required maxLength={1000} className={inputClass} />
            </div>
            <SubmitButton label="Reopen" pendingLabel="Reopening…" variant="outline" />
          </form>
        )}
        {events.length > 0 && (
          <details className={reportExtraClass}>
            <summary className={detailsSummaryClass}>History ({events.length})</summary>
            <ol className={historyClass}>
              {events.map((e, i) => (
                <li key={`${e.created_at}-${i}`}>
                  {e.action === "approved" ? `Approved ${sectionTitle(e.section ?? "")}` : e.action === "unlocked" ? `Unlocked ${sectionTitle(e.section ?? "")}` : e.action === "submitted" ? "Submitted" : "Reopened"}
                  {" "}by {names[e.actor_person_id] ?? "someone"}, {utahDateTime(e.created_at)}{e.reason ? `. Reason: ${e.reason}` : ""}
                </li>
              ))}
            </ol>
          </details>
        )}
      </section>

      {locked && (
        <section className={thanksClass} aria-labelledby="thanks-h" data-ui="thanks">
          <div className={thanksArtClass} aria-hidden="true" />
          <div className="inner">
            <DrawnCheck size={64} />
            <h3 id="thanks-h">Thank you</h3>
            <p>
              Thank you for the time, care, and thoughtfulness invested in completing this report. Your work supports transparency, strengthens
              collaboration, and helps ensure that the Cultural Arts Society of West Jordan can continue to steward resources responsibly while
              promoting and sustaining meaningful arts programming throughout our community.
            </p>
            <p><strong>Submitted by {report?.ack_name}, {report?.ack_role}, on {report?.ack_date ? utahDate(`${report.ack_date}T12:00:00Z`) : ""}.</strong></p>
          </div>
        </section>
      )}
      </div>
    </div>
  );
}
