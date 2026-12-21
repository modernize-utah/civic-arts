import { and } from "@prisma/orm-postgres/orm-client";
import type { Actor, Handler, Row } from "./procedure-context";
import {
  ProcedureError,
  blank,
  canSeeReports,
  context,
  day,
  organizationFor,
  permissionKeys,
  requireAdmin,
  requireReports,
  requireTenant,
  today,
} from "./procedure-context";

const itemRoles = ["attendance", "west_jordan", "other_residents", "free_used", "sold", "complimentary", "checked_in"] as const;
const budgetCategories = ["earned", "public", "private", "expense", "inkind"] as const;
const officerNames = new Set(["President", "Vice President", "Secretary", "Treasurer"]);

type NameRow = { id: string; display_name: string };

function amount(value: unknown) {
  if (value == null || value === "") return null;
  const number = Number(value);
  return Number.isFinite(number) ? number : null;
}

function openOn(startsOn: unknown, endsOn: unknown, on: string) {
  const starts = day(startsOn);
  const ends = day(endsOn);
  return Boolean(starts && starts <= on && (!ends || ends >= on));
}

async function displayName(actor: Actor, userId: string) {
  const profile = await actor.db.orm.platform.UserProfile.where((row) => row.userId.eq(userId)).first();
  if (profile?.displayName) return String(profile.displayName);
  const user = await actor.db.orm.auth.User.where((row) => row.id.eq(userId)).first();
  return user?.name ?? "";
}

async function namesFor(actor: Actor, ids: Iterable<string>) {
  const rows: NameRow[] = [];
  for (const id of ids) {
    if (!id) continue;
    const user = await actor.db.orm.auth.User.where((row) => row.id.eq(id)).first();
    if (!user) continue;
    rows.push({ id: user.id, display_name: await displayName(actor, user.id) });
  }
  return rows.sort((left, right) => left.display_name.localeCompare(right.display_name) || left.id.localeCompare(right.id));
}

async function holdings(actor: Actor, userId: string, on: string) {
  const rows = await actor.db.orm.portal.PersonPosition.where((row) => row.userId.eq(userId)).all();
  const open: { position: { name: string; boardSeat: boolean }; organization: { id: string; kind: string } }[] = [];
  for (const holding of rows.filter((row) => openOn(row.startsOn, row.endsOn, on))) {
    const position = await actor.db.orm.portal.Position.where((row) => row.id.eq(holding.positionId)).first();
    const organization = await actor.db.orm.platform.Organization.where((row) => row.id.eq(holding.organizationId)).first();
    if (!position?.active || !organization?.active) continue;
    open.push({ position, organization });
  }
  return open;
}

async function hasPortalAccess(actor: Actor, userId: string) {
  const memberships = await actor.db.orm.platform.OrganizationMembership.where((row) => row.userId.eq(userId)).all();
  if (memberships.some((row) => !row.suspendedAt && openOn(row.startsOn, row.endsOn, today()))) return true;
  const tenant = await actor.db.orm.platform.TenantMembership.where((row) => and(row.userId.eq(userId), row.isActive.eq(true))).first();
  if (tenant) return true;
  const user = await actor.db.orm.auth.User.where((row) => row.id.eq(userId)).first();
  return Boolean(user?.isSuperAdmin);
}

async function canManageMeetings(actor: Actor) {
  if (!(await hasPortalAccess(actor, actor.actorId))) return false;
  if (actor.isAdmin) return true;
  const seats = await holdings(actor, actor.actorId, today());
  return seats.some((row) => row.organization.kind === "society" && officerNames.has(row.position.name));
}

async function canReadMeetings(actor: Actor) {
  if (await canManageMeetings(actor)) return true;
  if (!(await hasPortalAccess(actor, actor.actorId))) return false;
  const seats = await holdings(actor, actor.actorId, today());
  return seats.some((row) => row.organization.kind === "society" && row.position.boardSeat);
}

async function canSeeFinance(actor: Actor, organizationId: string) {
  if (actor.isAdmin) return true;
  if ((await permissionKeys(actor, organizationId)).has("finance.read")) return true;
  const seats = await holdings(actor, actor.actorId, today());
  return seats.some((row) => row.organization.id === organizationId && row.position.name === "Treasurer");
}

async function canSeeCalendar(actor: Actor) {
  if (actor.isAdmin) return true;
  return hasPortalAccess(actor, actor.actorId);
}

function dates(args: Row) {
  const from = day(args.p_from);
  const to = day(args.p_to);
  if (!from || !to || to < from) throw new ProcedureError("bad_dates");
  return { from, to };
}

type VolunteerRow = {
  id: string;
  date: string;
  minutes: number;
  userId: string | null;
  categoryId: string | null;
  projectId: string | null;
  participants: number | null;
};

function hoursFromMinutes(minutes: number) {
  return Math.round((minutes * 100000) / 60) / 100000;
}

function inRange(value: unknown, from: string, to: string) {
  const date = day(value);
  return Boolean(date && date >= from && date <= to);
}

async function volunteerRateIds(actor: Actor, tenantId: string) {
  const rates = await actor.db.orm.timetrack.HourlyRate.where((row) => row.tenantId.eq(tenantId)).all();
  return new Set(rates.filter((rate) => rate.type === "Volunteer").map((rate) => rate.id));
}

function countsAsVolunteer(rateId: string | null, volunteerRates: Set<string>) {
  return rateId == null || volunteerRates.has(rateId);
}

async function volunteerRows(actor: Actor, organizationId: string, from: string, to: string) {
  const tenantId = requireTenant(actor);
  const volunteerRates = await volunteerRateIds(actor, tenantId);
  const userEntries = await actor.db.orm.timetrack.UserTimeEntry.where((row) =>
    and(row.tenantId.eq(tenantId), row.organizationId.eq(organizationId)),
  ).all();
  const collectiveEntries = await actor.db.orm.timetrack.CollectiveTimeEntry.where((row) =>
    and(row.tenantId.eq(tenantId), row.organizationId.eq(organizationId)),
  ).all();
  const rows: VolunteerRow[] = [];
  for (const entry of userEntries) {
    if (!countsAsVolunteer(entry.hourlyRateId, volunteerRates) || !inRange(entry.occurredOn, from, to)) continue;
    rows.push({
      id: entry.id,
      date: day(entry.occurredOn) ?? from,
      minutes: entry.durationMinutes ?? 0,
      userId: entry.userId,
      categoryId: entry.taskCategoryId,
      projectId: entry.projectId,
      participants: null,
    });
  }
  for (const entry of collectiveEntries) {
    if (!countsAsVolunteer(entry.hourlyRateId, volunteerRates) || !inRange(entry.startedAt, from, to)) continue;
    rows.push({
      id: entry.id,
      date: day(entry.startedAt) ?? from,
      minutes: Math.max(0, Math.round((entry.endedAt.getTime() - entry.startedAt.getTime()) / 60000)),
      userId: null,
      categoryId: entry.taskCategoryId,
      projectId: entry.projectId,
      participants: entry.participantCount,
    });
  }
  return rows;
}

async function canSeeVolunteerNames(actor: Actor, organizationId: string) {
  if (actor.isAdmin) return true;
  if ((await permissionKeys(actor, organizationId)).has("volunteers.names")) return true;
  const tenantId = actor.tenantId;
  if (!tenantId) return false;
  const organizations = await actor.db.orm.platform.Organization.where((row) => row.tenantId.eq(tenantId)).all();
  for (const organization of organizations.filter((row) => row.active && row.kind === "society")) {
    if ((await permissionKeys(actor, organization.id)).has("volunteers.names")) return true;
  }
  return false;
}

async function volunteerTotals(actorId: string | null, args: Row) {
  const actor = await context(actorId);
  const organizationId = String(args.p_org ?? "");
  const { from, to } = dates(args);
  await requireReports(actor, organizationId, "see");
  const rows = await volunteerRows(actor, organizationId, from, to);
  const categories = await actor.db.orm.timetrack.TaskCategory.where((row) => row.tenantId.eq(requireTenant(actor))).all();
  const projects = await actor.db.orm.timetrack.Project.where((row) => row.tenantId.eq(requireTenant(actor))).all();
  const categoryName = new Map(categories.map((row) => [row.id, String(row.name)]));
  const projectName = new Map(projects.map((row) => [row.id, String(row.title)]));
  const people = new Set<string>();
  const months = new Map<string, number>();
  const byCategory = new Map<string, number>();
  const byProject = new Map<string, number>();
  let minutes = 0;
  for (const row of rows) {
    minutes += row.minutes;
    if (row.userId) people.add(row.userId);
    const month = row.date.slice(0, 7);
    months.set(month, (months.get(month) ?? 0) + row.minutes);
    const category = row.categoryId ? (categoryName.get(row.categoryId) ?? "Unclassified") : "Unclassified";
    byCategory.set(category, (byCategory.get(category) ?? 0) + row.minutes);
    const project = row.projectId ? (projectName.get(row.projectId) ?? "No project given") : "No project given";
    byProject.set(project, (byProject.get(project) ?? 0) + row.minutes);
  }
  return {
    imported: true,
    hours: hoursFromMinutes(minutes),
    entries: rows.length,
    unique_volunteers: people.size,
    youth_entries: 0,
    by_month: [...months.entries()]
      .sort(([left], [right]) => left.localeCompare(right))
      .map(([month, total]) => ({ month, hours: hoursFromMinutes(total) })),
    by_category: [...byCategory.entries()]
      .map(([name, total]) => ({ name, hours: hoursFromMinutes(total) }))
      .sort((left, right) => left.name.localeCompare(right.name)),
    by_project: [...byProject.entries()]
      .map(([name, total]) => ({ name, hours: hoursFromMinutes(total) }))
      .sort((left, right) => right.hours - left.hours || left.name.localeCompare(right.name)),
    sources: [] as { period_id: string; kind: string; imported_at: string; imported_by: string }[],
  };
}

async function volunteerEntryList(actorId: string | null, args: Row) {
  const actor = await context(actorId);
  const organizationId = String(args.p_org ?? "");
  const { from, to } = dates(args);
  await requireReports(actor, organizationId, "see");
  if (!(await canSeeVolunteerNames(actor, organizationId))) return [];
  const rows = await volunteerRows(actor, organizationId, from, to);
  const categories = await actor.db.orm.timetrack.TaskCategory.where((row) => row.tenantId.eq(requireTenant(actor))).all();
  const projects = await actor.db.orm.timetrack.Project.where((row) => row.tenantId.eq(requireTenant(actor))).all();
  const categoryName = new Map(categories.map((row) => [row.id, String(row.name)]));
  const projectName = new Map(projects.map((row) => [row.id, String(row.title)]));
  const listed: {
    id: string;
    entry_date: string;
    project: string | null;
    hours: number;
    volunteer_name: string | null;
    volunteer_email: string | null;
    youth_label: string | null;
    task: { name: string } | null;
  }[] = [];
  for (const row of rows.sort((left, right) => left.date.localeCompare(right.date) || left.id.localeCompare(right.id))) {
    const userId = row.userId;
    const user = userId ? await actor.db.orm.auth.User.where((item) => item.id.eq(userId)).first() : null;
    const category = row.categoryId ? categoryName.get(row.categoryId) : null;
    listed.push({
      id: row.id,
      entry_date: row.date,
      project: row.projectId ? (projectName.get(row.projectId) ?? null) : null,
      hours: hoursFromMinutes(row.minutes),
      volunteer_name: user ? await displayName(actor, user.id) : row.participants ? `Group session (${row.participants})` : "Group session",
      volunteer_email: user?.email ? String(user.email) : null,
      youth_label: null,
      task: category ? { name: category } : null,
    });
  }
  return listed;
}

async function itemTotals(actorId: string | null, args: Row) {
  const actor = await context(actorId);
  const organizationId = String(args.p_org ?? "");
  const { from, to } = dates(args);
  if (!(await canSeeReports(actor, organizationId))) throw new ProcedureError("not_allowed", "42501");
  const items = (await actor.db.orm.portal.ProgramItem.where((row) => row.organizationId.eq(organizationId)).all()).filter((item) => {
    const date = day(item.itemDate);
    return !item.removedAt && date && date >= from && date <= to;
  });
  const activities = items.filter((item) => item.kind === "event" && item.activityType !== "audition" && !item.cancelledAt);
  const metrics = await actor.db.orm.portal.ItemMetric.all();
  const roleOf = new Map(metrics.map((row) => [row.metricId, row.role]));
  const values = (await actor.db.orm.portal.ItemValue.where((row) => row.organizationId.eq(organizationId)).all()).filter((row) =>
    activities.some((item) => item.id === row.itemId),
  );
  type Figure = { value: number | null; estimate: boolean };
  const perActivity = activities.map((item) => {
    const figures = new Map<string, Figure>();
    for (const role of itemRoles) figures.set(role, { value: null, estimate: false });
    for (const entry of values.filter((row) => row.itemId === item.id)) {
      const role = roleOf.get(entry.metricId);
      if (!role || !itemRoles.includes(role as (typeof itemRoles)[number])) continue;
      const current = figures.get(role)!;
      const next = amount(entry.value);
      if (next != null && (current.value == null || next > current.value)) current.value = next;
      if (entry.value != null && entry.isEstimate) current.estimate = true;
    }
    const attendance = figures.get("attendance")!;
    const west = figures.get("west_jordan")!;
    const other = figures.get("other_residents")!;
    const sold = figures.get("sold")!;
    const complimentary = figures.get("complimentary")!;
    return {
      month: day(item.itemDate)?.slice(0, 7) ?? "",
      figures,
      unknown: attendance.value != null && west.value != null && other.value != null ? attendance.value - west.value - other.value : null,
      unknownEstimate: attendance.estimate || west.estimate || other.estimate,
      issued: sold.value != null && complimentary.value != null ? sold.value + complimentary.value : null,
      issuedEstimate: sold.estimate || complimentary.estimate,
    };
  });
  const countOf = (itemsInRange: typeof items, kind: string, cancelled: boolean, audition = false) =>
    itemsInRange.filter(
      (item) =>
        item.kind === kind &&
        Boolean(item.cancelledAt) === cancelled &&
        (audition ? item.activityType === "audition" : item.activityType !== "audition" || kind !== "event"),
    ).length;
  const sums: Record<string, { value: number | null; entered: number; missing: number; estimates: number }> = {};
  const addSum = (role: string, valuesForRole: Array<number | null>, estimates: number) => {
    const entered = valuesForRole.filter((value) => value != null);
    sums[role] = {
      value: entered.length ? entered.reduce((total, value) => total + (value ?? 0), 0) : null,
      entered: entered.length,
      missing: activities.length - entered.length,
      estimates,
    };
  };
  for (const role of itemRoles) {
    addSum(
      role,
      perActivity.map((row) => row.figures.get(role)?.value ?? null),
      perActivity.filter((row) => row.figures.get(role)?.value != null && row.figures.get(role)?.estimate).length,
    );
  }
  addSum(
    "unknown",
    perActivity.map((row) => row.unknown),
    perActivity.filter((row) => row.unknown != null && row.unknownEstimate).length,
  );
  addSum(
    "issued",
    perActivity.map((row) => row.issued),
    perActivity.filter((row) => row.issued != null && row.issuedEstimate).length,
  );
  const monthTotals = new Map<string, { attendance: number; events: number }>();
  for (const row of perActivity) {
    const current = monthTotals.get(row.month) ?? { attendance: 0, events: 0 };
    current.events += 1;
    current.attendance += row.figures.get("attendance")?.value ?? 0;
    monthTotals.set(row.month, current);
  }
  return {
    activities: activities.length,
    free_activities: activities.filter((item) => item.isFree === true).length,
    free_unknown: activities.filter((item) => item.isFree == null).length,
    rehearsals: countOf(items, "rehearsal", false),
    cancelled_events: items.filter((item) => item.kind === "event" && item.cancelledAt).length,
    cancelled_rehearsals: items.filter((item) => item.kind === "rehearsal" && item.cancelledAt).length,
    auditions: items.filter((item) => item.kind === "event" && item.activityType === "audition" && !item.cancelledAt).length,
    sums,
    months: [...monthTotals.entries()]
      .sort(([left], [right]) => left.localeCompare(right))
      .map(([month, total]) => ({ month, attendance: total.attendance, events: total.events })),
  };
}

export async function budgetFigures(actor: Actor, organizationId: string, periodId: string) {
  const imports = (
    await actor.db.orm.portal.BudgetImport.where((row) => and(row.organizationId.eq(organizationId), row.periodId.eq(periodId))).all()
  ).sort((left, right) => Number(right.seq) - Number(left.seq));
  const imported = imports[0];
  if (!imported) return { imported: false };
  const approvals = (
    await actor.db.orm.portal.BudgetApproval.where((row) => and(row.organizationId.eq(organizationId), row.periodId.eq(periodId))).all()
  ).sort((left, right) => right.number - left.number);
  const approval = approvals[0] ?? null;
  const lines = await actor.db.orm.portal.BudgetLine.all();
  const lineById = new Map(lines.map((row) => [row.id, row]));
  const importLines = await actor.db.orm.portal.BudgetImportLine.where((row) => row.importId.eq(imported.id)).all();
  const approvalLines = approval ? await actor.db.orm.portal.BudgetApprovalLine.where((row) => row.approvalId.eq(approval.id)).all() : [];
  const bucket = () =>
    Object.fromEntries(budgetCategories.map((category) => [category, null])) as Record<(typeof budgetCategories)[number], number | null>;
  const proposed = bucket();
  const projected = bucket();
  const actual = bucket();
  const missing = Object.fromEntries(budgetCategories.map((category) => [category, 0])) as Record<
    (typeof budgetCategories)[number],
    number
  >;
  const budget = bucket();
  for (const category of budgetCategories) {
    const matching = importLines.filter((row) => lineById.get(row.lineId)?.category === category);
    const sum = (pick: (row: (typeof matching)[number]) => unknown) => {
      const numbers = matching.map((row) => amount(pick(row))).filter((value): value is number => value != null);
      return numbers.length ? numbers.reduce((total, value) => total + value, 0) : null;
    };
    proposed[category] = sum((row) => row.proposed);
    projected[category] = sum((row) => row.projected);
    actual[category] = sum((row) => row.actual);
    missing[category] = matching.filter((row) => row.actual == null).length;
    if (approval) {
      const approved = approvalLines.filter((row) => lineById.get(row.lineId)?.category === category);
      const numbers = approved.map((row) => amount(row.amount)).filter((value): value is number => value != null);
      budget[category] = numbers.length ? numbers.reduce((total, value) => total + value, 0) : null;
    }
  }
  const fundingLines = (source: "import" | "approval") =>
    (source === "import" ? importLines : approvalLines).filter((row) => {
      const line = lineById.get(row.lineId);
      return line?.category === "public" && line.name === "CASWJ Funding";
    });
  const fundingSum = (rows: { proposed?: unknown; actual?: unknown; amount?: unknown }[], field: "proposed" | "actual" | "amount") => {
    const numbers = rows.map((row) => amount(row[field])).filter((value): value is number => value != null);
    return numbers.length ? numbers.reduce((total, value) => total + value, 0) : null;
  };
  return {
    imported: true,
    imported_at: imported.createdAt,
    budget_kind: approval?.kind ?? "proposed",
    budget_number: approval?.number ?? null,
    proposed,
    projected,
    actual,
    actual_missing: missing,
    budget: approval ? budget : proposed,
    caswj_funding: {
      budget: approval ? fundingSum(fundingLines("approval"), "amount") : fundingSum(fundingLines("import"), "proposed"),
      actual: fundingSum(fundingLines("import"), "actual"),
    },
  };
}

async function orgBudgetSummary(actorId: string | null, args: Row) {
  const actor = await context(actorId);
  const organizationId = String(args.p_org ?? "");
  const periodId = String(args.p_period ?? "");
  await organizationFor(actor, organizationId);
  if (!(await canSeeFinance(actor, organizationId))) throw new ProcedureError("not_allowed", "42501");
  return budgetFigures(actor, organizationId, periodId);
}

async function boardRollCall(actorId: string | null, args: Row) {
  const actor = await context(actorId);
  if (!(await canManageMeetings(actor))) throw new ProcedureError("not_allowed", "42501");
  const on = day(args.p_on) ?? today();
  const tenantId = requireTenant(actor);
  const positions = (await actor.db.orm.portal.Position.where((row) => row.tenantId.eq(tenantId)).all()).filter(
    (row) => row.active && row.boardSeat,
  );
  const positionIds = new Set(positions.map((row) => row.id));
  const organizations = await actor.db.orm.platform.Organization.where((row) => row.tenantId.eq(tenantId)).all();
  const society = new Set(organizations.filter((row) => row.active && row.kind === "society").map((row) => row.id));
  const holders = await actor.db.orm.portal.PersonPosition.where((row) => row.tenantId.eq(tenantId)).all();
  const ids = new Set(
    holders
      .filter((row) => positionIds.has(row.positionId) && society.has(row.organizationId) && openOn(row.startsOn, row.endsOn, on))
      .map((row) => row.userId),
  );
  const rows: { person_id: string; display_name: string }[] = [];
  for (const id of ids) rows.push({ person_id: id, display_name: await displayName(actor, id) });
  return rows.sort((left, right) => left.display_name.localeCompare(right.display_name) || left.person_id.localeCompare(right.person_id));
}

async function myBoardActions(actorId: string | null) {
  const actor = await context(actorId);
  if (!(await hasPortalAccess(actor, actor.actorId))) return [];
  const actions = (await actor.db.orm.portal.BoardActionItem.where((row) => row.ownerId.eq(actor.actorId)).all()).filter(
    (row) => !row.removedAt,
  );
  const rows: {
    id: string;
    title: string;
    due_on: string | null;
    done_at: Date | null;
    row_version: number;
    meeting_id: string;
    meeting_title: string;
    meeting_on: string | null;
  }[] = [];
  for (const action of actions) {
    const meeting = await actor.db.orm.portal.BoardMeeting.where((row) => row.id.eq(action.meetingId)).first();
    if (!meeting) continue;
    rows.push({
      id: action.id,
      title: action.title,
      due_on: day(action.dueOn),
      done_at: action.doneAt,
      row_version: action.rowVersion,
      meeting_id: meeting.id,
      meeting_title: meeting.title,
      meeting_on: day(meeting.meetingOn),
    });
  }
  return rows.sort(
    (left, right) =>
      Number(Boolean(left.done_at)) - Number(Boolean(right.done_at)) ||
      String(left.due_on).localeCompare(String(right.due_on)) ||
      left.title.localeCompare(right.title),
  );
}

async function meetingPeople(actorId: string | null) {
  const actor = await context(actorId);
  if (!(await canManageMeetings(actor))) throw new ProcedureError("not_allowed", "42501");
  const tenantId = requireTenant(actor);
  const memberships = (await actor.db.orm.platform.OrganizationMembership.where((row) => row.tenantId.eq(tenantId)).all()).filter(
    (row) => !row.suspendedAt && openOn(row.startsOn, row.endsOn, today()),
  );
  return namesFor(actor, new Set(memberships.map((row) => row.userId)));
}

async function meetingNames(actorId: string | null, args: Row) {
  const actor = await context(actorId);
  if (!(await canReadMeetings(actor))) throw new ProcedureError("not_allowed", "42501");
  const meetingId = String(args.p_meeting ?? "");
  const meeting = await actor.db.orm.portal.BoardMeeting.where((row) => row.id.eq(meetingId)).first();
  if (!meeting) return [];
  const manager = await canManageMeetings(actor);
  const ids = new Set<string>();
  if (meeting.agendaApprovedById) ids.add(meeting.agendaApprovedById);
  const agenda = await actor.db.orm.portal.BoardAgendaItem.where((row) => row.meetingId.eq(meetingId)).all();
  if (manager || meeting.agendaApprovedOn) {
    for (const item of agenda.filter((row) => !row.removedAt)) if (item.presenterId) ids.add(item.presenterId);
  }
  const actions = await actor.db.orm.portal.BoardActionItem.where((row) => row.meetingId.eq(meetingId)).all();
  for (const action of actions) if (action.ownerId) ids.add(action.ownerId);
  const versions = await actor.db.orm.portal.BoardMinutesVersion.where((row) => row.meetingId.eq(meetingId)).all();
  for (const version of versions) {
    ids.add(version.savedById);
    if (version.approvedById) ids.add(version.approvedById);
  }
  const votes = await actor.db.orm.portal.BoardMinutesVote.where((row) => row.meetingId.eq(meetingId)).all();
  for (const vote of votes) {
    ids.add(vote.moverId);
    ids.add(vote.seconderId);
    const members = await actor.db.orm.portal.BoardMinutesVoteMember.where((row) => row.voteId.eq(vote.id)).all();
    for (const member of members) ids.add(member.userId);
  }
  const history = await actor.db.orm.portal.BoardMeetingHistory.where((row) => row.meetingId.eq(meetingId)).all();
  for (const row of history) ids.add(row.changedById);
  return namesFor(actor, ids);
}

async function reviewPeople(actorId: string | null, args: Row) {
  const actor = await context(actorId);
  const organizationId = (await organizationFor(actor, String(args.p_org ?? ""))).id;
  const sees = (await canSeeReports(actor, organizationId)) || actor.isAdmin;
  if (!sees) throw new ProcedureError("not_allowed", "42501");
  const comments = await actor.db.orm.portal.ReportComment.where((row) => row.organizationId.eq(organizationId)).all();
  const ids = new Set<string>();
  for (const comment of comments) {
    ids.add(comment.authorId);
    if (comment.resolvedById) ids.add(comment.resolvedById);
  }
  if (actor.isAdmin) {
    const cards = await actor.db.orm.portal.BoardScorecard.where((row) => row.organizationId.eq(organizationId)).all();
    for (const card of cards) ids.add(card.memberId);
  }
  return namesFor(actor, ids);
}

async function seasonEventPeople(actorId: string | null, args: Row) {
  const actor = await context(actorId);
  if (!(await canSeeCalendar(actor))) throw new ProcedureError("not_allowed", "42501");
  const history = await actor.db.orm.portal.SeasonEventHistory.where((row) => row.eventId.eq(String(args.p_event ?? ""))).all();
  return namesFor(actor, new Set(history.map((row) => row.changedById)));
}

async function importSeasonEvents(actorId: string | null, args: Row) {
  const actor = await context(actorId);
  requireAdmin(actor);
  const tenantId = requireTenant(actor);
  const fileName = blank(args.p_file_name);
  if (!fileName || fileName.length > 200) throw new ProcedureError("file_name_invalid");
  if (!Array.isArray(args.p_rows) || !Array.isArray(args.p_failed ?? [])) throw new ProcedureError("import_invalid");
  const rows = args.p_rows as Row[];
  const failed = (args.p_failed ?? []) as unknown[];
  if (rows.length > 500) throw new ProcedureError("import_too_large");
  const problems: unknown[] = [...failed];
  const imported = await actor.db.orm.portal.SeasonEventImport.create({
    tenantId,
    fileName,
    rowsAdded: 0,
    rowsSkipped: 0,
    rowsFailed: failed.length,
    problems: problems as never,
    importedById: actor.actorId,
  });
  const existing = (await actor.db.orm.portal.SeasonEvent.where((row) => row.tenantId.eq(tenantId)).all()).filter((row) => !row.removedAt);
  let added = 0;
  let skipped = 0;
  for (const row of rows) {
    const name = String(row.name ?? "")
      .replace(/\s+/g, " ")
      .trim();
    const status = String(row.status ?? "tentative");
    const start = day(row.start_date);
    const end = day(row.end_date);
    const rowNumber = row.row ?? "?";
    if (!name || !start || !end || end < start || !["tentative", "confirmed"].includes(status)) {
      throw new ProcedureError(`import_row_${rowNumber}_invalid`);
    }
    const organizationId = row.organization_id ? String(row.organization_id) : null;
    if (organizationId) await organizationFor(actor, organizationId);
    const duplicate = existing.some(
      (event) => event.name === name && day(event.startDate) === start && (event.organizationId ?? null) === organizationId,
    );
    if (duplicate) {
      skipped += 1;
      problems.push({ row: row.row ?? null, reason: "duplicate" });
      continue;
    }
    const event = await actor.db.orm.portal.SeasonEvent.create({
      tenantId,
      organizationId,
      partnerId: row.partner_id ? String(row.partner_id) : null,
      name,
      venueId: row.venue_id ? String(row.venue_id) : null,
      venueNote: blank(row.venue_note),
      startDate: start,
      endDate: end,
      status,
      notes: blank(row.notes),
      importId: imported.id,
      createdById: actor.actorId,
      updatedById: actor.actorId,
    });
    await actor.db.orm.portal.SeasonEventHistory.create({
      tenantId,
      eventId: event.id,
      rowVersion: 1,
      action: "imported",
      details: {} as never,
      changedById: actor.actorId,
    });
    existing.push(event);
    added += 1;
  }
  await actor.db.orm.portal.SeasonEventImport.where((row) => row.id.eq(imported.id)).update({
    rowsAdded: added,
    rowsSkipped: skipped,
    problems: problems as never,
  });
  return { id: imported.id, added, skipped, failed: failed.length };
}

export const aggregateHandlers: Record<string, Handler> = {
  volunteer_totals: volunteerTotals,
  volunteer_entries: volunteerEntryList,
  item_totals: itemTotals,
  org_budget_summary: orgBudgetSummary,
  board_roll_call: boardRollCall,
  my_board_actions: myBoardActions,
  meeting_people: meetingPeople,
  meeting_names: meetingNames,
  review_people: reviewPeople,
  season_event_people: seasonEventPeople,
  import_season_events: importSeasonEvents,
};
