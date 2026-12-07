"use server";

import { redirect } from "next/navigation";
import { createClient, getAccess } from "@/lib/data/client";
import { errorCode } from "@/lib/admin/messages";
import { checkFeedback, checkIssueNumber, checkPageComment, checkReply, cleanPagePath, isFeedbackStatus } from "@/lib/feedback";
import { release } from "@/lib/release";

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

// What the form shows again after a refusal. The typed text comes back in the response,
// never in the address bar.
export type FeedbackState = { msg?: string; values?: { directed_to: string; body: string; page_path: string } };

export async function sendFeedback(_prev: FeedbackState, formData: FormData): Promise<FeedbackState> {
  const rawBody = String(formData.get("body") ?? "");
  const rawTo = String(formData.get("directed_to") ?? "");
  const pagePath = cleanPagePath(formData.get("page_path"));
  const values = { directed_to: rawTo, body: rawBody, page_path: pagePath ?? "" };

  const check = checkFeedback(rawTo, rawBody);
  if (!check.ok) return { msg: check.msg, values };

  const access = await getAccess();
  if (!access) return { msg: "not-allowed", values };

  const db = await createClient();
  // The person, page, and release are attached here, not taken from the form as typed values.
  const { error } = await db.from("feedback").insert({
    submitted_by: access.person_id,
    directed_to: check.directedTo,
    body: check.body,
    page_path: pagePath,
    release_version: `${release.version} (${release.commit})`,
  });
  if (error) return { msg: errorCode(error), values };
  redirect("/feedback?msg=feedback-sent");
}

// Replies and status changes keep the typed text after a refusal (R6), so they return it.
export type ReplyState = { msg?: string; body?: string; status?: string };

// R3: an administrator changes the status and can add a note in the same step.
export async function setFeedbackStatus(_prev: ReplyState, formData: FormData): Promise<ReplyState> {
  const id = String(formData.get("id") ?? "");
  const status = formData.get("status");
  const rawNote = String(formData.get("note") ?? "");
  const kept = { body: rawNote, status: typeof status === "string" ? status : undefined };
  if (!UUID.test(id) || !isFeedbackStatus(status)) return { msg: "invalid", ...kept };
  let note: string | null = null;
  if (rawNote.trim()) {
    const check = checkReply(rawNote);
    if (!check.ok) return { msg: check.msg, ...kept };
    note = check.body;
  }
  const db = await createClient();
  const { data, error } = await db.rpc("set_feedback_status", { p_feedback: id, p_status: status, p_note: note });
  if (error) return { msg: errorCode(error), ...kept };
  const msg = data === "note_saved" ? "note-saved" : data === "no_change" ? "no-change" : "status-saved";
  redirect(`/feedback?msg=${msg}&at=${id}#fb-${id}`);
}

// R1, R2: the sender while the item is not closed, or an administrator. The database decides.
export async function sendReply(_prev: ReplyState, formData: FormData): Promise<ReplyState> {
  const id = String(formData.get("id") ?? "");
  const raw = String(formData.get("body") ?? "");
  if (!UUID.test(id)) return { msg: "invalid", body: raw };
  const check = checkReply(raw);
  if (!check.ok) return { msg: check.msg, body: raw };
  const access = await getAccess();
  if (!access) return { msg: "not-allowed", body: raw };
  const db = await createClient();
  const { error } = await db.from("feedback_replies").insert({ feedback_id: id, author: access.person_id, body: check.body });
  if (error) return { msg: errorCode(error), body: raw };
  redirect(`/feedback?msg=reply-sent&at=${id}#fb-${id}`);
}

// Page comments from the comment tool. The person, release, and page are attached here; the page
// path is cleaned so query strings (which could hold names or emails) are never stored.
export type CommentState = { msg?: string; sent?: boolean };

export async function sendPageComment(_prev: CommentState, formData: FormData): Promise<CommentState> {
  const pagePath = cleanPagePath(formData.get("page_path"));
  const check = checkPageComment({
    type: formData.get("comment_type"),
    body: formData.get("body"),
    label: formData.get("target_label"),
    text: formData.get("target_text"),
    locator: formData.get("target_locator"),
    width: formData.get("viewport_width"),
  });
  if (!check.ok) return { msg: check.msg };
  if (!pagePath) return { msg: "invalid" };

  const access = await getAccess();
  if (!access) return { msg: "not-allowed" };

  const db = await createClient();
  const { error } = await db.from("feedback").insert({
    submitted_by: access.person_id,
    directed_to: "admin",
    kind: "page_comment",
    comment_type: check.type,
    body: check.body,
    page_path: pagePath,
    release_version: `${release.version} (${release.commit})`,
    target_label: check.label,
    target_text: check.text,
    target_locator: check.locator,
    viewport_width: check.width,
  });
  if (error) return { msg: errorCode(error) };
  return { sent: true };
}

// Task 7b, criterion 4: an administrator records, changes, or clears the GitHub issue number.
// The database refuses anyone else. The status is not touched (criterion 6).
export type IssueState = { msg?: string; issue?: string };

export async function setFeedbackIssue(_prev: IssueState, formData: FormData): Promise<IssueState> {
  const id = String(formData.get("id") ?? "");
  const raw = String(formData.get("issue") ?? "");
  if (!UUID.test(id)) return { msg: "invalid", issue: raw };
  const check = checkIssueNumber(raw);
  if (!check.ok) return { msg: check.msg, issue: raw };
  const db = await createClient();
  const { data, error } = await db.rpc("set_feedback_issue", { p_feedback: id, p_issue: check.issue });
  if (error) return { msg: errorCode(error), issue: raw };
  const msg = data === "issue_cleared" ? "issue-cleared" : data === "no_change" ? "issue-no-change" : "issue-saved";
  redirect(`/feedback?msg=${msg}&at=${id}#fb-${id}`);
}
