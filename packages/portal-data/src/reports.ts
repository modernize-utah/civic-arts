import { and } from "@prisma/orm-postgres/orm-client";
import type { Actor, Handler, Row } from "./procedure-context";
import { ProcedureError, blank, canEnterReports, canSeeReports, canSubmitReports, context, integer, organizationFor, requireAdmin, requireReports, requireTenant, today } from "./procedure-context";

async function reportYear(actor: Actor, year: number) {
  const tenantId = requireTenant(actor);
  let row = await actor.db.orm.portal.ReportYear.where((item) => and(item.tenantId.eq(tenantId), item.year.eq(year))).first();
  if (!row) {
    row = await actor.db.orm.portal.ReportYear.create({ tenantId, year, createdOn: today(), updatedById: actor.actorId });
  }
  return row;
}

async function annualReport(actor: Actor, organizationId: string, year: number) {
  const organization = await organizationFor(actor, organizationId);
  const yearRow = await reportYear(actor, year);
  let report = await actor.db.orm.portal.AnnualReport.where((row) => and(row.organizationId.eq(organizationId), row.yearId.eq(yearRow.id))).first();
  if (!report) {
    report = await actor.db.orm.portal.AnnualReport.create({ tenantId: organization.tenantId, organizationId, yearId: yearRow.id });
  }
  return { organization, yearRow, report };
}

function valueOf(input: unknown) {
  const value = (input ?? {}) as Row;
  return {
    textValue: blank(value.text),
    textDoc: (value.doc ?? null) as never,
    numberValue: value.number == null || value.number === "" ? null : Number(value.number),
    listValue: (value.entries ?? value.venues ?? value.list ?? null) as never,
  };
}

async function saveReportAnswer(actorId: string | null, args: Row) {
  const actor = await context(actorId);
  const organizationId = String(args.p_org ?? "");
  const year = integer(args.p_year);
  const key = String(args.p_key ?? "");
  if (year == null || !key) throw new ProcedureError("bad_question");
  await requireReports(actor, organizationId, "enter");
  const { report, yearRow } = await annualReport(actor, organizationId, year);
  if (report.locked) throw new ProcedureError("report_locked");
  const question = await actor.db.orm.portal.ReportQuestion.where((row) => and(row.yearId.eq(yearRow.id), row.key.eq(key))).first();
  if (!question || question.retiredAt) throw new ProcedureError("bad_question");
  const expected = integer(args.p_expected) ?? 0;
  const current = await actor.db.orm.portal.ReportAnswer.where((row) => and(row.reportId.eq(report.id), row.questionKey.eq(key))).first();
  if ((!current && expected !== 0) || (current && current.rowVersion !== expected)) throw new ProcedureError("report_conflict");
  const fields = valueOf(args.p_value);
  const saved = current
    ? await actor.db.orm.portal.ReportAnswer.where((row) => row.id.eq(current.id)).update({ ...fields, rowVersion: current.rowVersion + 1, updatedById: actor.actorId })
    : await actor.db.orm.portal.ReportAnswer.create({
        tenantId: report.tenantId,
        reportId: report.id,
        organizationId,
        year,
        questionKey: key,
        questionId: question.id,
        ...fields,
        createdById: actor.actorId,
        updatedById: actor.actorId,
      });
  if (!saved) throw new ProcedureError("report_conflict");
  await actor.db.orm.portal.ReportAnswerHistory.create({
    tenantId: report.tenantId,
    answerId: saved.id,
    organizationId,
    rowVersion: saved.rowVersion,
    questionId: question.id,
    textValue: saved.textValue,
    textDoc: saved.textDoc,
    numberValue: saved.numberValue,
    listValue: saved.listValue,
    changedById: actor.actorId,
  });
  return {
    id: saved.id,
    row_version: saved.rowVersion,
    updated_at: saved.updatedAt,
    text_value: saved.textValue,
    text_doc: saved.textDoc,
    number_value: saved.numberValue,
    list_value: saved.listValue,
  };
}

async function saveReportYear(actorId: string | null, args: Row) {
  const actor = await context(actorId);
  requireAdmin(actor);
  const year = integer(args.p_year);
  if (year == null) throw new ProcedureError("invalid");
  const row = await reportYear(actor, year);
  const opens = args.p_opens_at ? String(args.p_opens_at) : null;
  const deadline = args.p_deadline_at ? String(args.p_deadline_at) : null;
  if (opens && deadline && opens > deadline) throw new ProcedureError("dates_order");
  const boardStarts = args.p_board_starts ? String(args.p_board_starts) : null;
  const boardEnds = args.p_board_ends ? String(args.p_board_ends) : null;
  if (boardStarts && boardEnds && boardStarts > boardEnds) throw new ProcedureError("board_order");
  await actor.db.orm.portal.ReportYear.where((item) => item.id.eq(row.id)).update({
    opensAt: opens ? new Date(opens) : null,
    deadlineAt: deadline ? new Date(deadline) : null,
    boardReviewStartsOn: boardStarts,
    boardReviewEndsOn: boardEnds,
    boardMeetingOn: args.p_meeting ? String(args.p_meeting) : null,
    finalizedOn: args.p_finalized ? String(args.p_finalized) : null,
    updatedById: actor.actorId,
  });
  return row.id;
}

async function saveReportQuestion(actorId: string | null, args: Row) {
  const actor = await context(actorId);
  requireAdmin(actor);
  const year = integer(args.p_year);
  const key = String(args.p_key ?? "");
  if (year == null || !key) throw new ProcedureError("bad_question");
  const yearRow = await reportYear(actor, year);
  const prompt = blank(args.p_prompt);
  if (!prompt) throw new ProcedureError("bad_question");
  const current = await actor.db.orm.portal.ReportQuestion.where((row) => and(row.yearId.eq(yearRow.id), row.key.eq(key))).first();
  const fields = {
    section: String(args.p_section ?? "reflection"),
    position: integer(args.p_position) ?? 0,
    label: blank(args.p_label),
    title: blank(args.p_title),
    prompt,
    factors: Array.isArray(args.p_factors) ? args.p_factors.map(String) : [],
    answerType: String(args.p_answer_type ?? "text"),
    maxEntries: integer(args.p_max_entries),
    required: args.p_required == null ? true : Boolean(args.p_required),
    shows: blank(args.p_shows),
    retiredAt: args.p_retire ? new Date() : null,
  };
  if (!current) {
    return (await actor.db.orm.portal.ReportQuestion.create({ tenantId: yearRow.tenantId, yearId: yearRow.id, key, ...fields, createdById: actor.actorId })).id;
  }
  await actor.db.orm.portal.ReportQuestion.where((row) => row.id.eq(current.id)).update(fields);
  return current.id;
}

async function sectionGate(actor: Actor, organizationId: string, year: number, section: string) {
  await requireReports(actor, organizationId, "submit");
  const { report } = await annualReport(actor, organizationId, year);
  if (report.locked) throw new ProcedureError("report_locked");
  const approval = (await actor.db.orm.portal.ReportSectionApproval.where((row) => row.reportId.eq(report.id)).all()).find((row) => row.section === section && row.approved);
  return { report, approval };
}

async function approveReportSection(actorId: string | null, args: Row) {
  const actor = await context(actorId);
  const section = String(args.p_section ?? "");
  const { report, approval } = await sectionGate(actor, String(args.p_org ?? ""), integer(args.p_year) ?? 0, section);
  if (approval) throw new ProcedureError("already_approved");
  const created = await actor.db.orm.portal.ReportSectionApproval.create({
    tenantId: report.tenantId,
    reportId: report.id,
    organizationId: report.organizationId,
    section,
    approved: true,
    approvedById: actor.actorId,
    approvedAt: new Date(),
  });
  return created.id;
}

async function unlockReportSection(actorId: string | null, args: Row) {
  const actor = await context(actorId);
  requireAdmin(actor);
  const { approval } = await sectionGate(actor, String(args.p_org ?? ""), integer(args.p_year) ?? 0, String(args.p_section ?? ""));
  if (!approval) throw new ProcedureError("not_approved");
  await actor.db.orm.portal.ReportSectionApproval.where((row) => row.id.eq(approval.id)).update({ approved: false });
  return null;
}

async function submitAnnualReport(actorId: string | null, args: Row) {
  const actor = await context(actorId);
  const year = integer(args.p_year) ?? 0;
  const { report } = await annualReport(actor, String(args.p_org ?? ""), year);
  await requireReports(actor, report.organizationId, "submit");
  if (report.locked) throw new ProcedureError("already_submitted");
  const saved = await actor.db.orm.portal.AnnualReport.where((row) => row.id.eq(report.id)).update({
    locked: true,
    submittedById: actor.actorId,
    submittedAt: new Date(),
  });
  await actor.db.orm.portal.AnnualReportEvent.create({
    tenantId: report.tenantId,
    reportId: report.id,
    organizationId: report.organizationId,
    action: "submitted",
    actorUserId: actor.actorId,
  });
  return saved?.submittedAt ?? new Date();
}

async function reopenAnnualReport(actorId: string | null, args: Row) {
  const actor = await context(actorId);
  requireAdmin(actor);
  const reason = blank(args.p_reason);
  if (!reason) throw new ProcedureError("reason_required");
  const { report } = await annualReport(actor, String(args.p_org ?? ""), integer(args.p_year) ?? 0);
  if (!report.locked) throw new ProcedureError("not_submitted");
  await actor.db.orm.portal.AnnualReport.where((row) => row.id.eq(report.id)).update({ locked: false });
  await actor.db.orm.portal.AnnualReportEvent.create({
    tenantId: report.tenantId,
    reportId: report.id,
    organizationId: report.organizationId,
    action: "reopened",
    reason,
    actorUserId: actor.actorId,
  });
  return null;
}

async function orgChoices(actor: Actor) {
  const tenantId = actor.tenantId;
  if (!tenantId) return [];
  const organizations = (await actor.db.orm.platform.Organization.where((row) => row.tenantId.eq(tenantId)).all()).filter((row) => row.active);
  const visible: { id: string; name: string; short_name: string; can_enter: boolean; can_approve: boolean; can_submit: boolean; window_state: string }[] = [];
  for (const organization of organizations) {
    if (!(await canSeeReports(actor, organization.id))) continue;
    visible.push({
      id: organization.id,
      name: String(organization.name),
      short_name: organization.shortName,
      can_enter: await canEnterReports(actor, organization.id),
      can_approve: await canSubmitReports(actor, organization.id),
      can_submit: await canSubmitReports(actor, organization.id),
      window_state: "open",
    });
  }
  return visible.sort((left, right) => left.name.localeCompare(right.name));
}

async function people(actor: Actor, organizationId: string) {
  await requireReports(actor, organizationId, "see");
  const memberships = await actor.db.orm.platform.OrganizationMembership.where((row) => row.organizationId.eq(organizationId)).all();
  const rows: { id: string; display_name: string; email: string }[] = [];
  for (const membership of memberships) {
    const user = await actor.db.orm.auth.User.where((row) => row.id.eq(membership.userId)).first();
    if (user) rows.push({ id: user.id, display_name: user.name, email: user.email });
  }
  return rows;
}

export const reportHandlers: Record<string, Handler> = {
  save_report_answer: saveReportAnswer,
  save_report_year: saveReportYear,
  save_report_question: saveReportQuestion,
  approve_report_section: approveReportSection,
  unlock_report_section: unlockReportSection,
  submit_annual_report: submitAnnualReport,
  reopen_annual_report: reopenAnnualReport,
  save_prior_report_url: async (actorId, args) => {
    const actor = await context(actorId);
    const { report } = await annualReport(actor, String(args.p_org ?? ""), integer(args.p_year) ?? 0);
    await requireReports(actor, report.organizationId, "enter");
    await actor.db.orm.portal.AnnualReport.where((row) => row.id.eq(report.id)).update({ priorReportUrl: blank(args.p_url) });
    return null;
  },
  set_ready_for_board: async (actorId, args) => {
    const actor = await context(actorId);
    requireAdmin(actor);
    const { report } = await annualReport(actor, String(args.p_org ?? ""), integer(args.p_year) ?? 0);
    await actor.db.orm.portal.AnnualReport.where((row) => row.id.eq(report.id)).update({
      readyForBoard: Boolean(args.p_ready ?? true),
      readyById: actor.actorId,
      readyAt: new Date(),
    });
    return null;
  },
  finalize_annual_report: async (actorId, args) => {
    const actor = await context(actorId);
    requireAdmin(actor);
    const year = await reportYear(actor, integer(args.p_year) ?? 0);
    await actor.db.orm.portal.ReportYear.where((row) => row.id.eq(year.id)).update({ finalizedOn: today(), updatedById: actor.actorId });
    return null;
  },
  my_annual_orgs: async (actorId) => orgChoices(await context(actorId)),
  my_report_orgs: async (actorId) => orgChoices(await context(actorId)),
  my_finance_orgs: async (actorId) => orgChoices(await context(actorId)),
  annual_people: async (actorId, args) => people(await context(actorId), String(args.p_org ?? "")),
  report_people: async (actorId, args) => people(await context(actorId), String(args.p_org ?? "")),
  finance_people: async (actorId, args) => people(await context(actorId), String(args.p_org ?? "")),
  report_sections_status: async (actorId, args) => {
    const actor = await context(actorId);
    const { report } = await annualReport(actor, String(args.p_org ?? ""), integer(args.p_year) ?? 0);
    return actor.db.orm.portal.ReportSectionApproval.where((row) => row.reportId.eq(report.id)).all();
  },
  report_venues: async () => [],
  report_tracking: async () => [],
  report_compliance: async () => [],
  report_numbers: async () => [],
  combined_summary: async () => [],
  staff_review_list: async (actorId) => {
    const actor = await context(actorId);
    requireAdmin(actor);
    return actor.db.orm.portal.AnnualReport.where((row) => row.tenantId.eq(requireTenant(actor))).all();
  },
  board_review_list: async (actorId) => {
    const actor = await context(actorId);
    const reports = await actor.db.orm.portal.AnnualReport.where((row) => row.tenantId.eq(requireTenant(actor))).all();
    return reports.filter((row) => row.readyForBoard);
  },
  board_results: async (actorId, args) => {
    const actor = await context(actorId);
    const { report, yearRow } = await annualReport(actor, String(args.p_org ?? ""), integer(args.p_year) ?? 0);
    const cards = (await actor.db.orm.portal.BoardScorecard.where((row) => row.organizationId.eq(report.organizationId)).all()).filter((row) => row.yearId === yearRow.id);
    const scores: { id: string; updatedAt: Date; criterionKey: string; score: number; scorecardId: string }[] = [];
    for (const card of cards) scores.push(...(await actor.db.orm.portal.BoardScore.where((row) => row.scorecardId.eq(card.id)).all()));
    return { scores, funding_percent: report.fundingPercent };
  },
  save_board_score: async (actorId, args) => {
    const actor = await context(actorId);
    const score = Number(args.p_score);
    if (!Number.isInteger(score) || score < 0 || score > 10) throw new ProcedureError("bad_score");
    const { report, yearRow } = await annualReport(actor, String(args.p_org ?? ""), integer(args.p_year) ?? 0);
    let card = (await actor.db.orm.portal.BoardScorecard.where((row) => row.organizationId.eq(report.organizationId)).all()).find(
      (row) => row.yearId === yearRow.id && row.memberId === actor.actorId,
    );
    if (!card) {
      card = await actor.db.orm.portal.BoardScorecard.create({
        tenantId: report.tenantId,
        organizationId: report.organizationId,
        yearId: yearRow.id,
        memberId: actor.actorId,
        counted: true,
      });
    }
    const key = String(args.p_key ?? "");
    const current = (await actor.db.orm.portal.BoardScore.where((row) => row.scorecardId.eq(card.id)).all()).find((row) => row.criterionKey === key);
    if (current) return actor.db.orm.portal.BoardScore.where((row) => row.id.eq(current.id)).update({ score });
    return actor.db.orm.portal.BoardScore.create({ scorecardId: card.id, criterionKey: key, score });
  },
};
