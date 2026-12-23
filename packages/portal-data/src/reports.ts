import { and } from "@prisma/orm-postgres/orm-client";
import { aggregateHandlers, budgetFigures } from "./aggregates";
import type { Actor, Handler, Row } from "./procedure-context";
import {
  ProcedureError,
  blank,
  canEnterReports,
  canSeeReports,
  canSubmitReports,
  context,
  day,
  integer,
  organizationFor,
  permissionKeys,
  requireAdmin,
  requireReports,
  requireTenant,
  today,
} from "./procedure-context";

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
  let report = await actor.db.orm.portal.AnnualReport.where((row) =>
    and(row.organizationId.eq(organizationId), row.yearId.eq(yearRow.id)),
  ).first();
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
    ? await actor.db.orm.portal.ReportAnswer.where((row) => row.id.eq(current.id)).update({
        ...fields,
        rowVersion: current.rowVersion + 1,
        updatedById: actor.actorId,
      })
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
    return (
      await actor.db.orm.portal.ReportQuestion.create({
        tenantId: yearRow.tenantId,
        yearId: yearRow.id,
        key,
        ...fields,
        createdById: actor.actorId,
      })
    ).id;
  }
  await actor.db.orm.portal.ReportQuestion.where((row) => row.id.eq(current.id)).update(fields);
  return current.id;
}

async function sectionGate(actor: Actor, organizationId: string, year: number, section: string) {
  await requireReports(actor, organizationId, "submit");
  const { report } = await annualReport(actor, organizationId, year);
  if (report.locked) throw new ProcedureError("report_locked");
  const approval = (await actor.db.orm.portal.ReportSectionApproval.where((row) => row.reportId.eq(report.id)).all()).find(
    (row) => row.section === section && row.approved,
  );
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
  const organizations = (await actor.db.orm.platform.Organization.where((row) => row.tenantId.eq(tenantId)).all()).filter(
    (row) => row.active,
  );
  const visible: {
    id: string;
    name: string;
    short_name: string;
    slug: string;
    can_enter: boolean;
    can_approve: boolean;
    can_submit: boolean;
    window_state: string;
  }[] = [];
  for (const organization of organizations) {
    if (!(await canSeeReports(actor, organization.id))) continue;
    visible.push({
      id: organization.id,
      name: String(organization.name),
      short_name: organization.shortName,
      slug: String(organization.slug),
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

const complianceGroups = new Set(["ao committee member", "key volunteer"]);
const complianceItems = new Set([
  "background check consent",
  "code of conduct and ethics policy signed",
  "conflict of interest form signed",
]);

function numberOf(value: unknown) {
  if (value == null || value === "") return null;
  const number = Number(value);
  return Number.isFinite(number) ? number : null;
}

function covers(startsOn: unknown, endsOn: unknown, on: string) {
  const starts = day(startsOn);
  const ends = day(endsOn);
  return Boolean(starts && starts <= on && (!ends || ends >= on));
}

function inYear(value: unknown, year: number) {
  const date = day(value);
  return Boolean(date && date >= `${year}-01-01` && date <= `${year}-12-31`);
}

async function yearEvents(actor: Actor, organizationId: string, year: number, auditions: "exclude" | "include") {
  const items = await actor.db.orm.portal.ProgramItem.where((row) => row.organizationId.eq(organizationId)).all();
  return items.filter((item) => {
    if (item.kind !== "event" || item.removedAt || item.cancelledAt) return false;
    if (auditions === "exclude" && item.activityType === "audition") return false;
    return inYear(item.itemDate, year);
  });
}

async function attendanceMetricIds(actor: Actor) {
  const metrics = await actor.db.orm.portal.ItemMetric.all();
  return new Set(metrics.filter((row) => row.role === "attendance").map((row) => row.metricId));
}

async function reportVenues(actorId: string | null, args: Row) {
  const actor = await context(actorId);
  const organizationId = String(args.p_org ?? "");
  const year = integer(args.p_year) ?? 0;
  await requireReports(actor, organizationId, "see");
  const events = await yearEvents(actor, organizationId, year, "exclude");
  const ids = [...new Set(events.map((item) => item.venueId).filter((id): id is string => Boolean(id)))];
  const venues: { id: string; name: string; capacity: number | null }[] = [];
  for (const id of ids) {
    const venue = await actor.db.orm.platform.Venue.where((row) => row.id.eq(id)).first();
    if (venue) venues.push({ id: venue.id, name: venue.name, capacity: venue.capacity });
  }
  return venues.sort((left, right) => left.name.localeCompare(right.name));
}

async function reportTracking(actorId: string | null, args: Row) {
  const actor = await context(actorId);
  const organizationId = String(args.p_org ?? "");
  const year = integer(args.p_year) ?? 0;
  await requireReports(actor, organizationId, "see");
  const events = await yearEvents(actor, organizationId, year, "exclude");
  const nextEvents = await yearEvents(actor, organizationId, year + 1, "include");
  const attendance = await attendanceMetricIds(actor);
  const values = await actor.db.orm.portal.ItemValue.where((row) => row.organizationId.eq(organizationId)).all();
  const withAttendance = new Set(values.filter((row) => attendance.has(row.metricId) && row.value != null).map((row) => row.itemId));
  const periods = await actor.db.orm.platform.ReportingPeriod.where((row) => row.tenantId.eq(requireTenant(actor))).all();
  const calendar = periods.find((row) => row.kind === "calendar_year" && !row.archivedAt && day(row.startsOn) === `${year}-01-01`);
  const current = calendar
    ? await actor.db.orm.portal.VolunteerCurrent.where((row) =>
        and(row.organizationId.eq(organizationId), row.periodId.eq(calendar.id)),
      ).first()
    : null;
  const asOf = `${year + 1}-01-31`;
  const holdings = await actor.db.orm.portal.PersonPosition.where((row) => row.organizationId.eq(organizationId)).all();
  return {
    volunteer_hours_imported: Boolean(current),
    events: events.length,
    events_with_attendance: events.filter((item) => withAttendance.has(item.id)).length,
    events_with_location: events.filter((item) => item.venueId || item.venueOther).length,
    next_year_events: nextEvents.length,
    committee_roles: holdings.filter((row) => covers(row.startsOn, row.endsOn, asOf)).length,
  };
}

function onboardingState(everyYear: boolean, lastDone: string | null, asOf: string) {
  if (!lastDone) return "not_done";
  if (!everyYear) return "done";
  if (lastDone.slice(0, 4) === asOf.slice(0, 4)) return "done";
  return Number(asOf.slice(5, 7)) <= 2 ? "due" : "late";
}

async function reportCompliance(actorId: string | null, args: Row) {
  const actor = await context(actorId);
  const organizationId = String(args.p_org ?? "");
  const year = integer(args.p_year) ?? 0;
  await requireReports(actor, organizationId, "see");
  const tenantId = requireTenant(actor);
  const groups = (await actor.db.orm.portal.OnboardingGroup.where((row) => row.tenantId.eq(tenantId)).all()).filter((row) =>
    complianceGroups.has(row.name.trim().toLowerCase()),
  );
  const groupIds = new Set(groups.map((row) => row.id));
  const assignments = (await actor.db.orm.portal.PersonOnboardingGroup.where((row) => row.organizationId.eq(organizationId)).all()).filter(
    (row) => groupIds.has(row.groupId),
  );
  const peopleIds = [...new Set(assignments.map((row) => row.userId))];
  const items = (await actor.db.orm.portal.OnboardingItem.where((row) => row.tenantId.eq(tenantId)).all()).filter((row) => {
    const name = row.name.trim().toLowerCase();
    return row.active && (complianceItems.has(name) || name.startsWith("volunteer leader survey"));
  });
  const asOf = today() < `${year + 1}-01-31` ? today() : `${year + 1}-01-31`;
  const rows: { person_id: string; display_name: string; item: string; state: string }[] = [];
  for (const userId of peopleIds) {
    const profile = await actor.db.orm.platform.UserProfile.where((row) => row.userId.eq(userId)).first();
    const user = await actor.db.orm.auth.User.where((row) => row.id.eq(userId)).first();
    const name = profile?.displayName || user?.name || "";
    const completions = (
      await actor.db.orm.portal.OnboardingCompletion.where((row) => and(row.userId.eq(userId), row.tenantId.eq(tenantId))).all()
    ).filter((row) => !row.undoneAt);
    for (const item of items) {
      const done =
        completions
          .filter((row) => row.itemId === item.id && day(row.doneOn) && day(row.doneOn)! <= asOf)
          .map((row) => day(row.doneOn)!)
          .sort()
          .at(-1) ?? null;
      rows.push({ person_id: userId, display_name: name, item: item.name, state: onboardingState(item.everyYear, done, asOf) });
    }
  }
  return rows.sort((left, right) => left.display_name.localeCompare(right.display_name) || left.item.localeCompare(right.item));
}

async function reportNumbers(actorId: string | null, args: Row) {
  const actor = await context(actorId);
  const organizationId = String(args.p_org ?? "");
  const year = integer(args.p_year) ?? 0;
  await requireReports(actor, organizationId, "see");
  const events = await yearEvents(actor, organizationId, year, "exclude");
  const attendance = await attendanceMetricIds(actor);
  const eventIds = new Set(events.map((item) => item.id));
  const values = (await actor.db.orm.portal.ItemValue.where((row) => row.organizationId.eq(organizationId)).all()).filter(
    (row) => eventIds.has(row.itemId) && attendance.has(row.metricId) && row.value != null,
  );
  const attendanceTotal = values.reduce((total, row) => total + (numberOf(row.value) ?? 0), 0);
  const current = await actor.db.orm.portal.VolunteerCurrent.where((row) => row.organizationId.eq(organizationId)).all();
  const currentKeys = new Set(current.map((row) => `${row.importId}:${row.periodId}`));
  const entries = (await actor.db.orm.portal.VolunteerEntry.where((row) => row.organizationId.eq(organizationId)).all()).filter(
    (row) => currentKeys.has(`${row.importId}:${row.periodId}`) && inYear(row.entryDate, year),
  );
  const volunteers = new Set(entries.map((row) => String(row.volunteerEmail ?? row.volunteerName ?? row.youthLabel ?? "")).filter(Boolean));
  const hours = entries.reduce((total, row) => total + (numberOf(row.hours) ?? 0), 0);
  return {
    events: events.length,
    attendance: values.length > 0 ? attendanceTotal : null,
    attendance_events: values.length,
    volunteer_hours: volunteers.size > 0 ? hours : null,
    volunteers: volunteers.size > 0 ? volunteers.size : null,
  };
}

async function canSeeCombined(actor: Actor) {
  if (actor.isAdmin) return true;
  if (!actor.tenantId) return false;
  const memberships = await actor.db.orm.platform.OrganizationMembership.where((row) => row.userId.eq(actor.actorId)).all();
  for (const membership of memberships) {
    if ((await permissionKeys(actor, membership.organizationId)).has("summary.combined")) return true;
  }
  return false;
}

async function combinedSummary(actorId: string | null, args: Row) {
  const actor = await context(actorId);
  if (!(await canSeeCombined(actor))) throw new ProcedureError("not_allowed", "42501");
  const period = await actor.db.orm.platform.ReportingPeriod.where((row) => row.id.eq(String(args.p_year ?? ""))).first();
  if (!period || period.tenantId !== requireTenant(actor) || period.kind !== "calendar_year" || period.archivedAt)
    throw new ProcedureError("summary_calendar_year");
  const periods = (await actor.db.orm.platform.ReportingPeriod.where((row) => row.tenantId.eq(period.tenantId)).all()).filter(
    (row) => row.kind === "fiscal_year" && !row.organizationId && !row.archivedAt,
  );
  const start = day(period.startsOn) ?? "";
  const end = day(period.endsOn) ?? "";
  const fiscal = periods
    .filter((row) => {
      const ends = day(row.endsOn);
      return Boolean(ends && ends >= start && ends <= end);
    })
    .sort((left, right) => String(day(right.endsOn)).localeCompare(String(day(left.endsOn))))[0];
  const nextFiscal = periods
    .filter((row) => {
      const starts = day(row.startsOn);
      return Boolean(starts && starts >= start && starts <= end);
    })
    .sort((left, right) => String(day(left.startsOn)).localeCompare(String(day(right.startsOn))))[0];
  const metrics = await actor.db.orm.portal.Metric.where((row) => row.tenantId.eq(period.tenantId)).all();
  const westJordan = metrics.find((row) => row.name === "Participants who live in West Jordan")?.id;
  const other = metrics.find((row) => row.name === "Participants from other communities")?.id;
  const enrolledMetric = (await actor.db.orm.portal.EnrollmentMetric.all()).find((row) => row.role === "total")?.metricId;
  const organizations = (await actor.db.orm.platform.Organization.where((row) => row.tenantId.eq(period.tenantId)).all())
    .filter((row) => row.active)
    .sort((left, right) => String(right.kind).localeCompare(String(left.kind)) || String(left.name).localeCompare(String(right.name)));
  const orgs: {
    id: string;
    name: string;
    short_name: string;
    slug: string;
    kind: string;
    items: unknown;
    participants: { west_jordan: number | null; other: number | null };
    enrolled: number | null;
    volunteers: { imported: boolean; hours: number | null; entries: number; unique_volunteers: number };
    finance: Awaited<ReturnType<typeof budgetFigures>> | null;
    next_proposed: boolean | null;
  }[] = [];
  for (const organization of organizations) {
    const values = await actor.db.orm.portal.ReportValue.where((row) =>
      and(row.organizationId.eq(organization.id), row.periodId.eq(period.id)),
    ).all();
    const figure = (metricId: string | undefined) => numberOf(values.find((row) => row.metricId === metricId && row.month === 0)?.value);
    const enrolled = enrolledMetric
      ? (
          await actor.db.orm.portal.EnrollmentCount.where((row) =>
            and(row.organizationId.eq(organization.id), row.periodId.eq(period.id)),
          ).all()
        ).find((row) => row.metricId === enrolledMetric && row.category === "all")
      : null;
    const volunteerCurrent = await actor.db.orm.portal.VolunteerCurrent.where((row) =>
      and(row.organizationId.eq(organization.id), row.periodId.eq(period.id)),
    ).first();
    const entries = volunteerCurrent
      ? (await actor.db.orm.portal.VolunteerEntry.where((row) => row.importId.eq(volunteerCurrent.importId)).all()).filter(
          (row) => row.organizationId === organization.id,
        )
      : [];
    const unique = new Set(
      entries
        .map((row) => {
          if (row.volunteerEmail) return String(row.volunteerEmail);
          if (row.volunteerName) return `n:${String(row.volunteerName).toLowerCase()}`;
          return row.youthLabel ? `y:${row.youthLabel}` : "";
        })
        .filter(Boolean),
    );
    let items: unknown = null;
    if (organization.kind === "ao") {
      try {
        items = await aggregateHandlers.item_totals(actorId, { p_org: organization.id, p_from: start, p_to: end });
      } catch (error) {
        if (!(error instanceof ProcedureError)) throw error;
      }
    }
    const finance = fiscal ? await budgetFigures(actor, organization.id, fiscal.id) : null;
    const nextProposed = nextFiscal
      ? Boolean(
          await actor.db.orm.portal.BudgetImport.where((row) =>
            and(row.organizationId.eq(organization.id), row.periodId.eq(nextFiscal.id)),
          ).first(),
        )
      : null;
    orgs.push({
      id: organization.id,
      name: String(organization.name),
      short_name: organization.shortName,
      slug: String(organization.slug),
      kind: organization.kind,
      items,
      participants: { west_jordan: figure(westJordan), other: figure(other) },
      enrolled: numberOf(enrolled?.value),
      volunteers: {
        imported: Boolean(volunteerCurrent),
        hours: entries.length ? entries.reduce((total, row) => total + (numberOf(row.hours) ?? 0), 0) : null,
        entries: entries.length,
        unique_volunteers: unique.size,
      },
      finance,
      next_proposed: nextProposed,
    });
  }
  const periodShape = (row: { id: string; name: string; startsOn: unknown; endsOn: unknown }) => ({
    id: row.id,
    name: row.name,
    starts_on: day(row.startsOn),
    ends_on: day(row.endsOn),
  });
  return {
    year: periodShape(period),
    fiscal_year: fiscal ? periodShape(fiscal) : null,
    next_fiscal_year: nextFiscal ? { id: nextFiscal.id, name: nextFiscal.name } : null,
    orgs,
  };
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
  report_venues: reportVenues,
  report_tracking: reportTracking,
  report_compliance: reportCompliance,
  report_numbers: reportNumbers,
  combined_summary: combinedSummary,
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
    const cards = (await actor.db.orm.portal.BoardScorecard.where((row) => row.organizationId.eq(report.organizationId)).all()).filter(
      (row) => row.yearId === yearRow.id,
    );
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
    const current = (await actor.db.orm.portal.BoardScore.where((row) => row.scorecardId.eq(card.id)).all()).find(
      (row) => row.criterionKey === key,
    );
    if (current) return actor.db.orm.portal.BoardScore.where((row) => row.id.eq(current.id)).update({ score });
    return actor.db.orm.portal.BoardScore.create({ scorecardId: card.id, criterionKey: key, score });
  },
};
