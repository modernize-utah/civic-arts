"use server";

import { redirectFresh } from "@mc/portal-core/fresh-redirect";
import { callProcedure, currentActorId, ProcedureError } from "@/lib/data/client";
import { errorCode } from "@mc/portal-core/admin/messages";
import { COMMENT_LIMIT, reviewProblem } from "@/lib/annual/review";
import { UUID, type ActionResult } from "@mc/portal-core/validation";
import { reviewPath } from "@/lib/org-routes";

// Task 4.4 actions. The database checks every rule again (who, submitted, author, replies, version).

const okYear = (y: unknown) => Number.isInteger(y) && (y as number) >= 2020 && (y as number) <= 2100;
const KEY = /^[a-z0-9_]{1,40}$/;

function asPgError(error: unknown): Parameters<typeof errorCode>[0] {
  if (error instanceof ProcedureError) return error;
  if (error instanceof Error) return { message: error.message };
  return { message: "failed" };
}

export type CommentInput = {
  org: string; year: number; section: string; question: string | null; replyTo: string | null;
  // Set once the comment exists: later saves edit it.
  id: string | null; expected: number; body: string;
};
export type CommentResult = { status: "saved"; id: string; row_version: number; updated_at: string } | { status: "problem"; problem: string };

export async function saveComment(input: CommentInput): Promise<CommentResult> {
  const body = String(input.body ?? "");
  if (!UUID.test(input.org) || !okYear(input.year) || !KEY.test(input.section) || (input.question !== null && !KEY.test(input.question))
    || (input.replyTo !== null && !UUID.test(input.replyTo)) || (input.id !== null && !UUID.test(input.id))) {
    return { status: "problem", problem: "failed" };
  }
  if (!body.trim()) return { status: "problem", problem: "comment_empty" };
  if (body.trim().length > COMMENT_LIMIT) return { status: "problem", problem: "comment_too_long" };
  try {
    const data = (input.id
      ? await callProcedure(await currentActorId(), "edit_report_comment", { p_id: input.id, p_body: body, p_expected: input.expected })
      : await callProcedure(await currentActorId(), "add_report_comment", {
        p_org: input.org, p_year: input.year, p_section: input.section, p_question: input.question, p_reply_to: input.replyTo, p_body: body,
      })) as { id: string; row_version: number; updated_at: string } | null;
    if (!data) return { status: "problem", problem: "failed" };
    return { status: "saved", id: data.id, row_version: data.row_version, updated_at: data.updated_at };
  } catch (error) {
    return { status: "problem", problem: reviewProblem(error instanceof Error ? error.message : undefined) };
  }
}

export async function resolveComment(id: string, resolved: boolean): Promise<ActionResult> {
  if (!UUID.test(id)) return { ok: false, problem: "failed" };
  try {
    await callProcedure(await currentActorId(), "resolve_report_comment", { p_id: id, p_resolved: Boolean(resolved) });
    return { ok: true };
  } catch (error) {
    return { ok: false, problem: reviewProblem(error instanceof Error ? error.message : undefined) };
  }
}

// Ready for the Board, or undo before the board review window opens (Task 4.4 criterion 6).
export async function setReadyForBoard(formData: FormData) {
  const org = String(formData.get("org") ?? "");
  const year = Number(formData.get("year"));
  const ready = formData.get("ready") === "true";
  const back = (msg: string): never => redirectFresh(`${reviewPath(okYear(year) ? year : undefined, msg)}#r-${UUID.test(org) ? org : ""}`);
  if (!UUID.test(org) || !okYear(year)) back("invalid");
  try {
    await callProcedure(await currentActorId(), "set_ready_for_board", { p_org: org, p_year: year, p_ready: ready });
    back(ready ? "review-ready" : "review-not-ready");
  } catch (error) {
    const message = error instanceof Error ? error.message : "";
    back(/window_open/.test(message) ? "review-window-open" : /not_submitted/.test(message) ? "review-not-submitted" : errorCode(asPgError(error)));
  }
}
