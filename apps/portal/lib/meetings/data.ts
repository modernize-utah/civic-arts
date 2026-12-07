import "server-only";
import { createClient } from "@/lib/data/client";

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

const MEETING_COLS =
  "id, title, meeting_on, start_time, location, notes, cancelled_at, agenda_approved_on, agenda_approved_by, agenda_approved_for_president, minutes_version, minutes_approved, row_version";
const NO_ACCESS: MeetingAccess = { reads: false, manages: false, approves_agenda: false, for_president: false, feedback_source: false };

export async function meetingAccess(): Promise<MeetingAccess> {
  const db = await createClient();
  const { data } = await db.rpc("my_meeting_access");
  return (data as MeetingAccess | null) ?? NO_ACCESS;
}

export async function listMeetings(): Promise<(Meeting & { items: number })[]> {
  const db = await createClient();
  const { data } = await db.from("board_meetings").select(`${MEETING_COLS}, board_agenda_items(count)`).is("board_agenda_items.removed_at", null);
  return ((data ?? []) as (Meeting & { board_agenda_items: { count: number }[] })[]).map(({ board_agenda_items, ...m }) => ({
    ...m,
    items: board_agenda_items?.[0]?.count ?? 0,
  }));
}

export async function myActions(): Promise<MyAction[]> {
  const db = await createClient();
  const { data } = await db.rpc("my_board_actions");
  return (data ?? []) as MyAction[];
}

// Everything on one meeting's page. Names of people on the meeting come from meeting_names; managers also get
// the picker list of people with portal access and the roll call for rollCallOn (the minutes vote date).
export async function loadMeeting(id: string, manages: boolean, rollCallOn?: string) {
  const db = await createClient();
  const { data: meeting } = await db.from("board_meetings").select(MEETING_COLS).eq("id", id).maybeSingle();
  if (!meeting) return null;
  const [items, docs, minutes, actions, history, people, named, orgs, votes, rollCall] = await Promise.all([
    db.from("board_agenda_items").select("id, position, title, item_type, presenter_id, presenter_name, minutes, details, source_kind, source_org_id, source_year, source_section, source_feedback_id, row_version").eq("meeting_id", id).is("removed_at", null).order("position"),
    db.from("board_meeting_documents").select("id, agenda_item_id, label, url").eq("meeting_id", id).is("removed_at", null).order("added_at"),
    db.from("board_minutes_versions").select("version, body, saved_by, saved_at, approved_on").eq("meeting_id", id).order("version", { ascending: false }),
    db.from("board_action_items").select("id, title, owner_id, owner_name, due_on, done_at, agenda_item_id, row_version").eq("meeting_id", id).is("removed_at", null).order("due_on"),
    db.from("board_meeting_history").select("id, action, note, details, changed_by, changed_at").eq("meeting_id", id).order("changed_at", { ascending: false }),
    manages ? db.rpc("meeting_people") : Promise.resolve({ data: [] }),
    db.rpc("meeting_names", { p_meeting: id }),
    db.from("organizations").select("id, name, kind, active").order("name"),
    db.from("board_minutes_votes")
      .select("id, version, voted_on, motion, mover_id, seconder_id, result, recorded_by, recorded_at, members:board_minutes_vote_members(person_id, vote)")
      .eq("meeting_id", id).order("recorded_at", { ascending: false }),
    manages && rollCallOn ? db.rpc("board_roll_call", { p_on: rollCallOn }) : Promise.resolve({ data: [] }),
  ]);
  type Named = { id: string; display_name: string };
  const roll = ((rollCall.data ?? []) as { person_id: string; display_name: string }[]).map((r) => ({ id: r.person_id, display_name: r.display_name }));
  const names = new Map<string, string>([...((named.data ?? []) as Named[]), ...((people.data ?? []) as Named[]), ...roll].map((p) => [p.id, p.display_name]));
  return {
    meeting: meeting as Meeting,
    items: (items.data ?? []) as AgendaItem[],
    docs: (docs.data ?? []) as MeetingDocument[],
    minutes: (minutes.data ?? []) as MinutesVersion[],
    actions: (actions.data ?? []) as ActionItem[],
    history: (history.data ?? []) as HistoryRow[],
    people: ((people.data ?? []) as { id: string; display_name: string }[]),
    votes: (votes.data ?? []) as MinutesVote[],
    rollCall: roll,
    name: (pid: string | null) => (pid ? names.get(pid) ?? "A portal person" : null),
    orgs: (orgs.data ?? []) as { id: string; name: string; kind: string; active: boolean }[],
  };
}

// Choices for "Start an item from" (criterion 6). Feedback only for administrators.
export async function sourceChoices(feedback: boolean) {
  const db = await createClient();
  const [years, fb] = await Promise.all([
    db.from("report_years").select("year").order("year", { ascending: false }),
    feedback
      ? db.from("feedback").select("id, created_at, directed_to, status").order("created_at", { ascending: false }).limit(50)
      : Promise.resolve({ data: [] }),
  ]);
  return {
    years: ((years.data ?? []) as { year: number }[]).map((y) => y.year),
    feedback: (fb.data ?? []) as { id: string; created_at: string; directed_to: string; status: string }[],
  };
}
