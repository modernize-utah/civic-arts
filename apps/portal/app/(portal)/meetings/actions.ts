"use server";

import { redirect } from "next/navigation";
import { callProcedure, currentActorId, ProcedureError } from "@/lib/data/client";
import { errorCode } from "@mc/portal-core/admin/messages";
import {
  checkMinutes, cleanText, isDate, isHttpsUrl, isVoteChoice, MAX_DETAILS, MAX_MINUTES_TEXT, MAX_NOTE, MAX_TITLE, meetingProblem,
} from "@mc/portal-core/meetings/format";
import { UUID } from "@mc/portal-core/validation";

// Task 5.1: every change goes through a database function that checks who may do it, the row version, and
// writes the history (migration 20261115000001). These actions only tidy the input and report the result.

const str = (f: FormData, k: string) => String(f.get(k) ?? "").trim();
const uuidOrNull = (f: FormData, k: string) => (UUID.test(str(f, k)) ? str(f, k) : null);
const int = (f: FormData, k: string) => (/^\d+$/.test(str(f, k)) ? Number(str(f, k)) : null);

type PgError = Parameters<typeof errorCode>[0];
const code = (error: PgError) => {
  const k = meetingProblem(`${error?.message ?? ""} ${error?.details ?? ""}`);
  return k ? `meeting-${k}` : errorCode(error);
};

function asPgError(error: unknown): PgError {
  if (error instanceof ProcedureError) return error;
  if (error instanceof Error) return { message: error.message };
  return { message: "failed" };
}

function back(path: string, msg: string, anchor?: string): never {
  redirect(`${path}?msg=${msg}${anchor ? `#${anchor}` : ""}`);
}

async function run(path: string, anchor: string, ok: string, fn: string, args: Record<string, unknown>): Promise<never> {
  try {
    await callProcedure(await currentActorId(), fn, args);
    back(path, ok, anchor);
  } catch (error) {
    back(path, code(asPgError(error)), anchor);
  }
}

function meetingPath(f: FormData) {
  const id = str(f, "meeting_id");
  if (!UUID.test(id)) back("/meetings", "invalid");
  return { id, path: `/meetings/${id}` };
}

export async function saveMeeting(f: FormData) {
  const id = uuidOrNull(f, "meeting_id");
  const title = cleanText(f.get("title"), MAX_TITLE);
  const date = str(f, "meeting_on");
  const start = str(f, "start_time");
  const location = cleanText(f.get("location"), 200);
  const notes = cleanText(f.get("notes"), 2000);
  const path = id ? `/meetings/${id}` : "/meetings";
  if (!title) back(path, "meeting-title_required", "details");
  if (!isDate(date)) back(path, "meeting-meeting_date_required", "details");
  if ((start && !/^\d{2}:\d{2}$/.test(start)) || location === false || notes === false) back(path, "invalid", "details");
  try {
    const data = await callProcedure(await currentActorId(), "save_board_meeting", {
      p_id: id, p_expected: int(f, "row_version"), p_title: title, p_date: date, p_start: start || null, p_location: location, p_notes: notes,
    });
    back(`/meetings/${data as string}`, id ? "meeting-saved" : "meeting-added", "details");
  } catch (error) {
    back(path, code(asPgError(error)), "details");
  }
}

export async function setCancelled(f: FormData) {
  const { id, path } = meetingPath(f);
  const cancel = str(f, "cancel") === "true";
  const reason = cleanText(f.get("reason"), MAX_NOTE);
  if (reason === false) back(path, "meeting-note_too_long", "details");
  await run(path, "details", cancel ? "meeting-cancelled" : "meeting-restored", "set_board_meeting_cancelled",
    { p_id: id, p_expected: int(f, "row_version"), p_cancel: cancel, p_reason: reason });
}

export async function saveItem(f: FormData) {
  const { id, path } = meetingPath(f);
  const title = cleanText(f.get("title"), MAX_TITLE);
  const details = cleanText(f.get("details"), MAX_DETAILS);
  const minutes = checkMinutes(f.get("minutes"));
  const presenterName = cleanText(f.get("presenter_name"), 120);
  if (!title) back(path, "meeting-title_required", "agenda");
  if (minutes === false) back(path, "meeting-item_minutes_invalid", "agenda");
  if (details === false || presenterName === false) back(path, "invalid", "agenda");
  const source = str(f, "source_kind");
  await run(path, "agenda", "meeting-item-saved", "save_agenda_item", {
    p_meeting: id, p_item: uuidOrNull(f, "item_id"), p_expected: int(f, "row_version"), p_title: title, p_type: str(f, "item_type"),
    p_presenter: uuidOrNull(f, "presenter_id"), p_presenter_name: presenterName, p_minutes: minutes, p_details: details,
    p_source_kind: source === "report_section" || source === "feedback" ? source : null,
    p_source_org: source === "report_section" ? uuidOrNull(f, "source_org_id") : null,
    p_source_year: source === "report_section" ? int(f, "source_year") : null,
    p_source_section: source === "report_section" ? str(f, "source_section") || null : null,
    p_source_feedback: source === "feedback" ? uuidOrNull(f, "source_feedback_id") : null,
  });
}

export async function moveItem(f: FormData) {
  const { path } = meetingPath(f);
  const item = uuidOrNull(f, "item_id");
  if (!item) back(path, "invalid", "agenda");
  await run(path, `item-${item}`, "meeting-item-saved", "move_agenda_item", { p_item: item, p_expected: int(f, "row_version"), p_up: str(f, "up") === "true" });
}

export async function removeItem(f: FormData) {
  const { path } = meetingPath(f);
  await run(path, "agenda", "meeting-item-removed", "remove_agenda_item", { p_item: uuidOrNull(f, "item_id"), p_expected: int(f, "row_version") });
}

export async function addDocument(f: FormData) {
  const { id, path } = meetingPath(f);
  const label = cleanText(f.get("label"), 120);
  const url = str(f, "url");
  if (!label) back(path, "meeting-label_required", "documents");
  if (!isHttpsUrl(url)) back(path, "meeting-url_invalid", "documents");
  await run(path, "documents", "meeting-document-added", "add_meeting_document",
    { p_meeting: id, p_item: uuidOrNull(f, "item_id"), p_label: label, p_url: url });
}

export async function removeDocument(f: FormData) {
  const { path } = meetingPath(f);
  await run(path, "documents", "meeting-document-removed", "remove_meeting_document", { p_document: uuidOrNull(f, "document_id") });
}

// Criterion 10: the President, or an administrator for the President. The database checks who.
export async function approveAgenda(f: FormData) {
  const { id, path } = meetingPath(f);
  if (!isDate(str(f, "approved_on"))) back(path, "meeting-agenda_date_invalid", "approval");
  await run(path, "approval", "meeting-agenda-approved", "approve_agenda",
    { p_meeting: id, p_expected: int(f, "row_version"), p_on: str(f, "approved_on") });
}

export async function reopenAgenda(f: FormData) {
  const { id, path } = meetingPath(f);
  const reason = cleanText(f.get("reason"), MAX_NOTE);
  if (!reason) back(path, reason === false ? "meeting-note_too_long" : "meeting-reason_required", "approval");
  await run(path, "approval", "meeting-agenda-reopened", "reopen_agenda", { p_meeting: id, p_expected: int(f, "row_version"), p_reason: reason });
}

export async function saveMinutes(f: FormData) {
  const { id, path } = meetingPath(f);
  const body = String(f.get("body") ?? "").trim();
  if (!body) back(path, "meeting-minutes_required", "minutes");
  if (body.length > MAX_MINUTES_TEXT) back(path, "meeting-minutes_too_long", "minutes");
  await run(path, "minutes", "meeting-minutes-saved", "save_minutes", { p_meeting: id, p_expected_version: int(f, "version"), p_body: body });
}

// Criterion 12: the roll-call vote. Each seat holder has a "vote_<person id>" field; the database checks that the
// list is exactly the seat holders on the vote date.
export async function recordVote(f: FormData) {
  const { id, path } = meetingPath(f);
  const on = str(f, "voted_on");
  const motion = cleanText(f.get("motion"), MAX_NOTE);
  const result = str(f, "result");
  if (!isDate(on)) back(path, "meeting-vote_date_invalid", "minutes");
  if (!motion) back(path, "meeting-motion_required", "minutes");
  if (result !== "passed" && result !== "failed") back(path, "meeting-result_required", "minutes");
  const votes: Record<string, string> = {};
  for (const [k, v] of f.entries()) {
    const pid = k.startsWith("vote_") ? k.slice(5) : "";
    if (!pid) continue;
    if (!UUID.test(pid) || !isVoteChoice(String(v))) back(path, "meeting-votes_invalid", "minutes");
    votes[pid] = String(v);
  }
  try {
    await callProcedure(await currentActorId(), "record_minutes_vote", {
      p_meeting: id, p_version: int(f, "version"), p_on: on, p_motion: motion, p_mover: uuidOrNull(f, "mover_id"),
      p_seconder: uuidOrNull(f, "seconder_id"), p_votes: votes, p_result: result,
    });
    back(path, result === "passed" ? "meeting-minutes-approved" : "meeting-vote-failed", "minutes");
  } catch (error) {
    back(path, code(asPgError(error)), "minutes");
  }
}

export async function reopenMinutes(f: FormData) {
  const { id, path } = meetingPath(f);
  const reason = cleanText(f.get("reason"), MAX_NOTE);
  if (!reason) back(path, reason === false ? "meeting-note_too_long" : "meeting-reason_required", "minutes");
  await run(path, "minutes", "meeting-minutes-reopened", "reopen_minutes", { p_meeting: id, p_version: int(f, "version"), p_reason: reason });
}

export async function saveAction(f: FormData) {
  const { id, path } = meetingPath(f);
  const title = cleanText(f.get("title"), 300);
  if (!title) back(path, title === false ? "meeting-title_too_long" : "meeting-title_required", "actions");
  if (!isDate(str(f, "due_on"))) back(path, "meeting-due_required", "actions");
  // Criterion 15: an account holder or a typed name, not both.
  const owner = uuidOrNull(f, "owner_id");
  const ownerName = cleanText(f.get("owner_name"), 120);
  if (ownerName === false || (owner === null) === (ownerName === null)) back(path, "meeting-owner_required", "actions");
  await run(path, "actions", "meeting-action-saved", "save_action_item", {
    p_meeting: id, p_action: uuidOrNull(f, "action_id"), p_expected: int(f, "row_version"), p_title: title,
    p_owner: owner, p_owner_name: ownerName, p_due: str(f, "due_on"), p_agenda_item: uuidOrNull(f, "agenda_item_id"),
  });
}

export async function removeAction(f: FormData) {
  const { path } = meetingPath(f);
  await run(path, "actions", "meeting-action-removed", "remove_action_item", { p_action: uuidOrNull(f, "action_id"), p_expected: int(f, "row_version") });
}

// Owners use this from /meetings too, so the page to return to comes with the form.
export async function setActionDone(f: FormData) {
  const done = str(f, "done") === "true";
  const path = str(f, "return") === "list" ? "/meetings" : meetingPath(f).path;
  await run(path, path === "/meetings" ? "my-actions" : "actions", done ? "meeting-action-done" : "meeting-action-reopened", "set_action_done",
    { p_action: uuidOrNull(f, "action_id"), p_expected: int(f, "row_version"), p_done: done });
}
