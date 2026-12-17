"use server";

import { redirect } from "next/navigation";
import { callProcedure, currentActorId, getAccess, ProcedureError } from "@/lib/data/client";
import { getDb } from "@mc/db";
import { and } from "@prisma/orm-postgres/orm-client";
import { errorCode } from "@mc/portal-core/admin/messages";
import { checkFeedback, checkIssueNumber, checkPageComment, checkReply, cleanPagePath, isFeedbackStatus } from "@mc/portal-core/feedback";
import { release } from "@/lib/release";
import { UUID } from "@mc/portal-core/validation";

// What the form shows again after a refusal. The typed text comes back in the response,
// never in the address bar.
export type FeedbackState = { msg?: string; values?: { directed_to: string; body: string; page_path: string } };

function asPgError(error: unknown): Parameters<typeof errorCode>[0] {
  if (error instanceof ProcedureError) return error;
  if (error instanceof Error) return { message: error.message };
  return { message: "failed" };
}

async function actorTenantId(personId: string) {
  const membership = await getDb()
    .orm.platform.TenantMembership.where((row) => and(row.userId.eq(personId), row.isActive.eq(true)))
    .first();
  return membership?.tenantId ?? null;
}

export async function sendFeedback(_prev: FeedbackState, formData: FormData): Promise<FeedbackState> {
  const rawBody = String(formData.get("body") ?? "");
  const rawTo = String(formData.get("directed_to") ?? "");
  const pagePath = cleanPagePath(formData.get("page_path"));
  const values = { directed_to: rawTo, body: rawBody, page_path: pagePath ?? "" };

  const check = checkFeedback(rawTo, rawBody);
  if (!check.ok) return { msg: check.msg, values };

  const access = await getAccess();
  if (!access) return { msg: "not-allowed", values };
  const tenantId = await actorTenantId(access.person_id);
  if (!tenantId) return { msg: "not-allowed", values };

  try {
    // The person, page, and release are attached here, not taken from the form as typed values.
    await getDb().orm.portal.PortalFeedback.create({
      tenantId,
      submittedById: access.person_id,
      directedTo: check.directedTo,
      body: check.body,
      pagePath,
      releaseVersion: `${release.version} (${release.commit})`,
    });
  } catch (error) {
    return { msg: errorCode(asPgError(error)), values };
  }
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
  try {
    const data = await callProcedure(await currentActorId(), "set_feedback_status", { p_feedback: id, p_id: id, p_status: status, p_note: note });
    const msg = data === "note_saved" ? "note-saved" : data === "no_change" ? "no-change" : "status-saved";
    redirect(`/feedback?msg=${msg}&at=${id}#fb-${id}`);
  } catch (error) {
    return { msg: errorCode(asPgError(error)), ...kept };
  }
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
  const tenantId = await actorTenantId(access.person_id);
  if (!tenantId) return { msg: "not-allowed", body: raw };
  try {
    await getDb().orm.portal.PortalFeedbackReply.create({
      tenantId,
      feedbackId: id,
      authorId: access.person_id,
      body: check.body,
    });
  } catch (error) {
    return { msg: errorCode(asPgError(error)), body: raw };
  }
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
  const tenantId = await actorTenantId(access.person_id);
  if (!tenantId) return { msg: "not-allowed" };

  try {
    await getDb().orm.portal.PortalFeedback.create({
      tenantId,
      submittedById: access.person_id,
      directedTo: "admin",
      kind: "page_comment",
      commentType: check.type,
      body: check.body,
      pagePath,
      releaseVersion: `${release.version} (${release.commit})`,
      targetLabel: check.label,
      targetText: check.text,
      targetLocator: check.locator,
      viewportWidth: check.width,
    });
  } catch (error) {
    return { msg: errorCode(asPgError(error)) };
  }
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
  try {
    const data = await callProcedure(await currentActorId(), "set_feedback_issue", { p_feedback: id, p_id: id, p_issue: check.issue });
    const msg = data === "issue_cleared" ? "issue-cleared" : data === "no_change" ? "issue-no-change" : "issue-saved";
    redirect(`/feedback?msg=${msg}&at=${id}#fb-${id}`);
  } catch (error) {
    return { msg: errorCode(asPgError(error)), issue: raw };
  }
}
