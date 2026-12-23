import "server-only";
import { callProcedure, currentActorId } from "@/lib/data/client";
import { getDb } from "@mc/db";
import { and } from "@prisma/orm-postgres/orm-client";

// Task 5.1: reads for the Board meetings pages. Row-level security decides what comes back.

export type MeetingAccess = { reads: boolean; manages: boolean; approves_agenda: boolean; for_president: boolean; feedback_source: boolean };
export type Meeting = {
  id: string; title: string; meeting_on: string; start_time: string | null; location: string | null; notes: string | null;
  cancelled_at: string | null; agenda_approved_on: string | null; agenda_approved_by: string | null; agenda_approved_for_president: boolean;
  minutes_version: number; minutes_approved: boolean; row_version: number;
};
export type AgendaItem = {
  id: string; position: number; title: string; item_type: string; presenter_id: string | null; presenter_name: string | null;
  minutes: number | null; details: string | null; source_kind: string | null; source_org_id: string | null;
  source_year: number | null; source_section: string | null; source_feedback_id: string | null; row_version: number;
};
export type MeetingDocument = { id: string; agenda_item_id: string | null; label: string; url: string };
export type MinutesVersion = {
  version: number; body: string; saved_by: string; saved_at: string; approved_on: string | null;
};
export type ActionItem = {
  id: string; title: string; owner_id: string | null; owner_name: string | null; due_on: string; done_at: string | null; agenda_item_id: string | null; row_version: number;
};
export type MinutesVote = {
  id: string; version: number; voted_on: string; motion: string; mover_id: string; seconder_id: string; result: string;
  recorded_by: string; recorded_at: string; members: { person_id: string; vote: string }[];
};
export type HistoryRow = { id: string; action: string; note: string | null; details: Record<string, unknown>; changed_by: string; changed_at: string };
export type MyAction = { id: string; title: string; due_on: string; done_at: string | null; row_version: number; meeting_id: string; meeting_title: string; meeting_on: string };

const NO_ACCESS: MeetingAccess = { reads: false, manages: false, approves_agenda: false, for_president: false, feedback_source: false };

function asIso(value: Date | string) {
  return value instanceof Date ? value.toISOString() : String(value);
}

function asDay(value: Date | string | null | undefined) {
  if (value == null) return null;
  return asIso(value).slice(0, 10);
}

function asTime(value: unknown) {
  if (value == null) return null;
  if (value instanceof Date) return value.toISOString().slice(11, 19);
  const text = String(value);
  return text.length >= 8 ? text.slice(0, 8) : text;
}

function mapMeeting(row: {
  id: string;
  title: string;
  meetingOn: Date | string;
  startTime: unknown;
  location: string | null;
  notes: string | null;
  cancelledAt: Date | string | null;
  agendaApprovedOn: Date | string | null;
  agendaApprovedById: string | null;
  agendaApprovedForPresident: boolean;
  minutesVersion: number;
  minutesApproved: boolean;
  rowVersion: number;
}): Meeting {
  return {
    id: row.id,
    title: row.title,
    meeting_on: asDay(row.meetingOn)!,
    start_time: asTime(row.startTime),
    location: row.location,
    notes: row.notes,
    cancelled_at: row.cancelledAt ? asIso(row.cancelledAt) : null,
    agenda_approved_on: asDay(row.agendaApprovedOn),
    agenda_approved_by: row.agendaApprovedById,
    agenda_approved_for_president: row.agendaApprovedForPresident,
    minutes_version: row.minutesVersion,
    minutes_approved: row.minutesApproved,
    row_version: row.rowVersion,
  };
}

export async function meetingAccess(): Promise<MeetingAccess> {
  try {
    const data = await callProcedure(await currentActorId(), "my_meeting_access");
    return (data as MeetingAccess | null) ?? NO_ACCESS;
  } catch {
    return NO_ACCESS;
  }
}

export async function listMeetings(): Promise<(Meeting & { items: number })[]> {
  const db = getDb();
  const [meetings, agendaItems] = await Promise.all([
    db.orm.portal.BoardMeeting.all(),
    db.orm.portal.BoardAgendaItem.where((row) => row.removedAt.isNull()).all(),
  ]);
  const counts = new Map<string, number>();
  for (const item of agendaItems) counts.set(item.meetingId, (counts.get(item.meetingId) ?? 0) + 1);
  return meetings.map((meeting) => ({ ...mapMeeting(meeting), items: counts.get(meeting.id) ?? 0 }));
}

export async function myActions(): Promise<MyAction[]> {
  try {
    const data = await callProcedure(await currentActorId(), "my_board_actions");
    return (data ?? []) as MyAction[];
  } catch {
    return [];
  }
}

// Everything on one meeting's page. Names of people on the meeting come from meeting_names; managers also get
// the picker list of people with portal access and the roll call for rollCallOn (the minutes vote date).
export async function loadMeeting(id: string, manages: boolean, rollCallOn?: string) {
  const db = getDb();
  const actorId = await currentActorId();
  const meetingRow = await db.orm.portal.BoardMeeting.where((row) => row.id.eq(id)).first();
  if (!meetingRow) return null;

  const [itemRows, docRows, minuteRows, actionRows, historyRows, people, named, orgRows, voteRows, rollCall] = await Promise.all([
    db.orm.portal.BoardAgendaItem.where((row) => and(row.meetingId.eq(id), row.removedAt.isNull())).all(),
    db.orm.portal.BoardMeetingDocument.where((row) => and(row.meetingId.eq(id), row.removedAt.isNull())).all(),
    db.orm.portal.BoardMinutesVersion.where((row) => row.meetingId.eq(id)).all(),
    db.orm.portal.BoardActionItem.where((row) => and(row.meetingId.eq(id), row.removedAt.isNull())).all(),
    db.orm.portal.BoardMeetingHistory.where((row) => row.meetingId.eq(id)).all(),
    manages ? callProcedure(actorId, "meeting_people").catch(() => []) : Promise.resolve([]),
    callProcedure(actorId, "meeting_names", { p_meeting: id }).catch(() => []),
    db.orm.platform.Organization.all(),
    db.orm.portal.BoardMinutesVote.where((row) => row.meetingId.eq(id)).all(),
    manages && rollCallOn
      ? callProcedure(actorId, "board_roll_call", { p_on: rollCallOn }).catch(() => [])
      : Promise.resolve([]),
  ]);

  const voteIds = voteRows.map((vote) => vote.id);
  const memberRows =
    voteIds.length === 0
      ? []
      : (await Promise.all(voteIds.map((voteId) => db.orm.portal.BoardMinutesVoteMember.where((row) => row.voteId.eq(voteId)).all()))).flat();
  const membersByVote = new Map<string, { person_id: string; vote: string }[]>();
  for (const member of memberRows) {
    const list = membersByVote.get(member.voteId) ?? [];
    list.push({ person_id: member.userId, vote: member.vote });
    membersByVote.set(member.voteId, list);
  }

  type Named = { id: string; display_name: string };
  const roll = ((rollCall ?? []) as { person_id: string; display_name: string }[]).map((row) => ({
    id: row.person_id,
    display_name: row.display_name,
  }));
  const names = new Map<string, string>(
    [...((named ?? []) as Named[]), ...((people ?? []) as Named[]), ...roll].map((person) => [person.id, person.display_name]),
  );

  return {
    meeting: mapMeeting(meetingRow),
    items: itemRows
      .map((row) => ({
        id: row.id,
        position: row.position,
        title: row.title,
        item_type: row.itemType,
        presenter_id: row.presenterId,
        presenter_name: row.presenterName,
        minutes: row.minutes,
        details: row.details,
        source_kind: row.sourceKind,
        source_org_id: row.sourceOrgId,
        source_year: row.sourceYear,
        source_section: row.sourceSection,
        source_feedback_id: row.sourceFeedbackId,
        row_version: row.rowVersion,
      }))
      .sort((left, right) => left.position - right.position) as AgendaItem[],
    docs: docRows
      .map((row) => ({
        id: row.id,
        agenda_item_id: row.agendaItemId,
        label: row.label,
        url: row.url,
        added_at: asIso(row.addedAt),
      }))
      .sort((left, right) => left.added_at.localeCompare(right.added_at))
      .map(({ added_at: _addedAt, ...doc }) => doc) as MeetingDocument[],
    minutes: minuteRows
      .map((row) => ({
        version: row.version,
        body: row.body,
        saved_by: row.savedById,
        saved_at: asIso(row.savedAt),
        approved_on: asDay(row.approvedOn),
      }))
      .sort((left, right) => right.version - left.version) as MinutesVersion[],
    actions: actionRows
      .map((row) => ({
        id: row.id,
        title: row.title,
        owner_id: row.ownerId,
        owner_name: row.ownerName,
        due_on: asDay(row.dueOn)!,
        done_at: row.doneAt ? asIso(row.doneAt) : null,
        agenda_item_id: row.agendaItemId,
        row_version: row.rowVersion,
      }))
      .sort((left, right) => left.due_on.localeCompare(right.due_on)) as ActionItem[],
    history: historyRows
      .map((row) => ({
        id: row.id,
        action: row.action,
        note: row.note,
        details: (row.details ?? {}) as Record<string, unknown>,
        changed_by: row.changedById,
        changed_at: asIso(row.changedAt),
      }))
      .sort((left, right) => right.changed_at.localeCompare(left.changed_at)) as HistoryRow[],
    people: ((people ?? []) as { id: string; display_name: string }[]),
    votes: voteRows
      .map((row) => ({
        id: row.id,
        version: row.version,
        voted_on: asDay(row.votedOn)!,
        motion: row.motion,
        mover_id: row.moverId,
        seconder_id: row.seconderId,
        result: row.result,
        recorded_by: row.recordedById,
        recorded_at: asIso(row.recordedAt),
        members: membersByVote.get(row.id) ?? [],
      }))
      .sort((left, right) => right.recorded_at.localeCompare(left.recorded_at)) as MinutesVote[],
    rollCall: roll,
    name: (pid: string | null) => (pid ? names.get(pid) ?? "A portal person" : null),
    orgs: orgRows
      .map((row) => ({ id: row.id, name: String(row.name), slug: String(row.slug), kind: row.kind, active: row.active }))
      .sort((left, right) => left.name.localeCompare(right.name)),
  };
}

// Choices for "Start an item from" (criterion 6). Feedback only for administrators.
export async function sourceChoices(feedback: boolean) {
  const db = getDb();
  const [yearRows, feedbackRows] = await Promise.all([
    db.orm.portal.ReportYear.all(),
    feedback ? db.orm.portal.PortalFeedback.all() : Promise.resolve([]),
  ]);
  return {
    years: yearRows.map((row) => row.year).sort((left, right) => right - left),
    feedback: feedbackRows
      .map((row) => ({
        id: row.id,
        created_at: asIso(row.createdAt),
        directed_to: row.directedTo,
        status: row.status,
      }))
      .sort((left, right) => right.created_at.localeCompare(left.created_at))
      .slice(0, 50),
  };
}
