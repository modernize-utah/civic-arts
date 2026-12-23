// Task 5.1 (docs/tasks/task-5-1-criteria.md): board meeting labels, agenda times, vote counts, and input checks.
// No server code.

import { SECTIONS } from "../annual/format.ts";
import { feedbackRef } from "../feedback.ts";

export const ITEM_TYPES = [
  { key: "report", label: "Report" },
  { key: "decision", label: "Decision" },
  { key: "discussion", label: "Discussion" },
  { key: "consent", label: "Consent" },
] as const;
export type ItemType = (typeof ITEM_TYPES)[number]["key"];
export const itemTypeLabel = (t: string) => ITEM_TYPES.find((x) => x.key === t)?.label ?? t;

export const MAX_TITLE = 200;
export const MAX_DETAILS = 2000;
export const MAX_NOTE = 500;
export const MAX_MINUTES_TEXT = 100000;

// "19:00" or "19:00:00" to minutes after midnight; null if not a time.
export function timeToMinutes(t: string | null | undefined): number | null {
  const m = /^(\d{1,2}):(\d{2})(?::\d{2})?$/.exec(t ?? "");
  if (!m) return null;
  const h = Number(m[1]);
  const min = Number(m[2]);
  return h < 24 && min < 60 ? h * 60 + min : null;
}

// 1140 -> "7:00 pm"; past midnight wraps to the next day's clock.
export function clockText(total: number): string {
  const day = ((total % 1440) + 1440) % 1440;
  const h = Math.floor(day / 60);
  const m = day % 60;
  const h12 = h % 12 === 0 ? 12 : h % 12;
  return `${h12}:${String(m).padStart(2, "0")} ${h < 12 ? "am" : "pm"}`;
}

// Criterion 4: each item's planned start is the meeting start plus the lengths before it. After an item with no
// length, later items have no time. The end is known only when every item has a length.
export function agendaTimes(start: string | null, lengths: (number | null)[]): { starts: (string | null)[]; end: string | null } {
  let at = timeToMinutes(start);
  const starts: (string | null)[] = [];
  for (const len of lengths) {
    starts.push(at === null ? null : clockText(at));
    at = at === null || len === null ? null : at + len;
  }
  return { starts, end: at === null || lengths.length === 0 ? null : clockText(at) };
}

export const sectionTitle = (key: string) => SECTIONS.find((s) => s.key === key)?.title ?? key;

export type Source = {
  source_kind: string | null;
  source_org_id: string | null;
  source_year: number | null;
  source_section: string | null;
  source_feedback_id: string | null;
};

// Criterion 6: readers see a link to the report section; feedback shows its reference only.
export function sourceLink(s: Source, orgName: string | undefined, orgRoute?: string | null): { text: string; href: string | null } | null {
  if (s.source_kind === "report_section" && s.source_org_id && s.source_year && s.source_section) {
    return {
      text: `From ${orgName ?? "an AO"}'s ${s.source_year} annual report: ${sectionTitle(s.source_section)}`,
      href: `/annual?org=${orgRoute || s.source_org_id}&year=${s.source_year}#s-${s.source_section}`,
    };
  }
  if (s.source_kind === "feedback" && s.source_feedback_id) return { text: `From feedback ${feedbackRef(s.source_feedback_id)}`, href: null };
  return null;
}

// Plain-text checks before a save. The database checks again.
export function cleanText(v: FormDataEntryValue | null, max: number): string | null | false {
  const t = String(v ?? "").trim();
  if (t === "") return null;
  return t.length > max ? false : t;
}

export function checkMinutes(v: FormDataEntryValue | null): number | null | false {
  const t = String(v ?? "").trim();
  if (t === "") return null;
  const n = Number(t);
  return Number.isInteger(n) && n >= 1 && n <= 600 ? n : false;
}

export const isHttpsUrl = (v: string) => /^https:\/\/\S+$/.test(v) && v.length <= 500;
export const isDate = (v: string) => /^\d{4}-\d{2}-\d{2}$/.test(v) && !Number.isNaN(Date.parse(`${v}T12:00:00Z`));

export type Status = { text: string; tone: "good" | "warn" | "muted" | "bad" };

// Readers who do not manage meetings cannot see draft items (20261115000002), so they get no item count.
export function agendaStatus(m: { cancelled_at: string | null; agenda_approved_on: string | null }, items: number, manages = true): Status {
  if (m.cancelled_at) return { text: "Cancelled", tone: "muted" };
  if (m.agenda_approved_on) return { text: "Agenda approved", tone: "good" };
  if (!manages) return { text: "Agenda not approved yet", tone: "muted" };
  return items === 0 ? { text: "No agenda yet", tone: "muted" } : { text: "Agenda draft", tone: "warn" };
}

export function minutesStatus(m: { minutes_version: number; minutes_approved: boolean }): Status {
  if (m.minutes_approved) return { text: "Minutes approved", tone: "good" };
  return m.minutes_version === 0 ? { text: "No minutes yet", tone: "muted" } : { text: "Minutes draft", tone: "warn" };
}

// Criterion 13: due before Utah today and not done.
export const isOverdue = (due: string, done: string | null, today: string) => !done && due < today;

// Criterion 2: upcoming soonest first, then past latest first.
export function splitMeetings<T extends { meeting_on: string }>(list: T[], today: string): { upcoming: T[]; past: T[] } {
  const upcoming = list.filter((m) => m.meeting_on >= today).sort((a, b) => a.meeting_on.localeCompare(b.meeting_on));
  const past = list.filter((m) => m.meeting_on < today).sort((a, b) => b.meeting_on.localeCompare(a.meeting_on));
  return { upcoming, past };
}

export const HISTORY_LABELS: Record<string, string> = {
  created: "Meeting added",
  changed: "Meeting details changed",
  cancelled: "Meeting cancelled",
  restored: "Meeting restored",
  item_added: "Agenda item added",
  item_changed: "Agenda item changed",
  item_removed: "Agenda item removed",
  item_moved: "Agenda item moved",
  document_added: "Document added",
  document_removed: "Document removed",
  action_added: "Action item added",
  action_changed: "Action item changed",
  action_removed: "Action item removed",
  action_done: "Action item done",
  action_reopened: "Action item opened again",
  agenda_approved: "Agenda approved",
  agenda_reopened: "Agenda reopened",
  minutes_saved: "Minutes saved",
  vote_recorded: "Minutes vote recorded",
  minutes_reopened: "Minutes reopened",
};
export const APPROVAL_ACTIONS = ["agenda_approved", "agenda_reopened", "vote_recorded", "minutes_reopened"];

// Criterion 10: "Approved <date> by <name>", or "by <administrator> for the President".
export function agendaApprovalText(on: string, by: string | null, forPresident: boolean, day: (d: string) => string): string {
  return `Approved ${day(on)} by ${by ?? "a portal person"}${forPresident ? " for the President" : ""}.`;
}

// Criterion 12: each seat holder votes Yes, No, Abstain, or Absent.
export const VOTE_CHOICES = [
  { key: "yes", label: "Yes" },
  { key: "no", label: "No" },
  { key: "abstain", label: "Abstain" },
  { key: "absent", label: "Absent" },
] as const;
export type VoteChoice = (typeof VOTE_CHOICES)[number]["key"];
export const voteLabel = (v: string) => VOTE_CHOICES.find((x) => x.key === v)?.label ?? v;
export const isVoteChoice = (v: string): v is VoteChoice => VOTE_CHOICES.some((x) => x.key === v);

export type VoteCounts = { yes: number; no: number; abstain: number; absent: number };
export function voteCounts(votes: { vote: string }[]): VoteCounts {
  const c: VoteCounts = { yes: 0, no: 0, abstain: 0, absent: 0 };
  for (const v of votes) if (isVoteChoice(v.vote)) c[v.vote] += 1;
  return c;
}
// "Yes 7, No 0, Abstain 0, Absent 1"
export const countsText = (c: VoteCounts) => `Yes ${c.yes}, No ${c.no}, Abstain ${c.abstain}, Absent ${c.absent}`;
// "The motion passed 7-0." The result is what the manager recorded; the portal checks no voting rule (decision 7).
export const resultLine = (result: string, c: VoteCounts) => `The motion ${result === "passed" ? "passed" : "failed"} ${c.yes}-${c.no}.`;
// Criterion 14: "Approved <date>. Motion by <name>, seconded by <name>. The motion passed 7-0."
export function voteSummary(v: { voted_on: string; result: string; mover: string; seconder: string; counts: VoteCounts }, day: (d: string) => string): string {
  const head = v.result === "passed" ? `Approved ${day(v.voted_on)}.` : `Vote on ${day(v.voted_on)}.`;
  return `${head} Motion by ${v.mover}, seconded by ${v.seconder}. ${resultLine(v.result, v.counts)}`;
}

// Database refusals (raised by the functions in 20261115000001) to plain-language messages.
export const MEETING_PROBLEMS: Record<string, string> = {
  meeting_not_found: "That meeting was not found.",
  meeting_cancelled: "This meeting is cancelled. Restore it before changing it.",
  agenda_locked: "The agenda is approved and locked. Reopen it, with a reason, to change it.",
  agenda_empty: "Add at least one agenda item before recording the agenda's approval.",
  title_required: "Not saved. A title is needed (up to 200 characters).",
  title_too_long: "Not saved. The title is too long.",
  meeting_date_required: "Not saved. Choose the meeting date.",
  item_type_invalid: "Not saved. Choose the item type.",
  item_minutes_invalid: "Not saved. The length must be a whole number of minutes from 1 to 600.",
  item_not_found: "That agenda item was not found.",
  person_invalid: "Not saved. Choose a person who has portal access.",
  source_invalid: "Not saved. Choose an AO, a report year, and a section that exist.",
  label_required: "Not saved. Give the document a label (up to 120 characters).",
  url_invalid: "Not saved. The link must start with https:// (up to 500 characters).",
  document_not_found: "That document was not found.",
  agenda_date_invalid: "Not saved. The approval date cannot be in the future or after the meeting date.",
  vote_date_invalid: "Not saved. The vote date cannot be in the future or before the meeting date.",
  motion_required: "Not saved. Write the motion (up to 500 characters).",
  result_required: "Not saved. Choose whether the motion passed or failed.",
  mover_invalid: "Not saved. Choose a mover and a different seconder, both holding a board seat on the vote date.",
  votes_invalid: "Not saved. Choose Yes, No, Abstain, or Absent for every board member.",
  roll_call_mismatch:
    "Not saved. The roll call does not match the people holding a board seat on the vote date. Show the roll call for the vote date, then record the vote again.",
  no_board_seats: "Not saved. Nobody holds a CASWJ board seat on the vote date. Check positions on the People page.",
  owner_required: "Not saved. Choose an owner with portal access, or type a name (up to 120 characters), not both.",
  note_too_long: "Not saved. The note is longer than 500 characters.",
  reason_required: "Not saved. Give a reason.",
  not_approved: "That is not approved, so there is nothing to reopen.",
  minutes_locked: "The minutes are approved and locked. Reopen them, with a reason, to change them.",
  minutes_required: "Not saved. The minutes are empty.",
  minutes_unchanged: "This version is already approved. Save the corrected minutes as a new version first.",
  minutes_too_long: "Not saved. The minutes are longer than 100,000 characters.",
  due_required: "Not saved. Choose a due date.",
  action_not_found: "That action item was not found.",
};

export function meetingProblem(message: string | undefined): string | null {
  if (!message) return null;
  return Object.keys(MEETING_PROBLEMS).find((k) => message.includes(k)) ?? null;
}
