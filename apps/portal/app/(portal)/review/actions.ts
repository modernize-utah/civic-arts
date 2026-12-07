"use server";

import { redirectFresh } from "@/lib/fresh-redirect";
import { createClient } from "@/lib/data/client";
import { errorCode } from "@/lib/admin/messages";
import { COMMENT_LIMIT, reviewProblem } from "@/lib/annual/review";

// Task 4.4 actions. The database checks every rule again (who, submitted, author, replies, version).

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const okYear = (y: unknown) => Number.isInteger(y) && (y as number) >= 2020 && (y as number) <= 2100;
const KEY = /^[a-z0-9_]{1,40}$/;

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
  const db = await createClient();
  const { data, error } = input.id
    ? await db.rpc("edit_report_comment", { p_id: input.id, p_body: body, p_expected: input.expected })
    : await db.rpc("add_report_comment", {
      p_org: input.org, p_year: input.year, p_section: input.section, p_question: input.question, p_reply_to: input.replyTo, p_body: body,
    });
  if (error || !data) return { status: "problem", problem: reviewProblem(error?.message) };
  return { status: "saved", id: data.id, row_version: data.row_version, updated_at: data.updated_at };
}

export async function resolveComment(id: string, resolved: boolean): Promise<{ ok: true } | { ok: false; problem: string }> {
  if (!UUID.test(id)) return { ok: false, problem: "failed" };
  const db = await createClient();
  const { error } = await db.rpc("resolve_report_comment", { p_id: id, p_resolved: Boolean(resolved) });
  return error ? { ok: false, problem: reviewProblem(error.message) } : { ok: true };
}

// Ready for the Board, or undo before the board review window opens (Task 4.4 criterion 6).
export async function setReadyForBoard(formData: FormData) {
  const org = String(formData.get("org") ?? "");
  const year = Number(formData.get("year"));
  const ready = formData.get("ready") === "true";
  const back = (msg: string): never => redirectFresh(`/review?year=${okYear(year) ? year : ""}&msg=${msg}#r-${UUID.test(org) ? org : ""}`);
  if (!UUID.test(org) || !okYear(year)) back("invalid");
  const db = await createClient();
  const { error } = await db.rpc("set_ready_for_board", { p_org: org, p_year: year, p_ready: ready });
  if (!error) back(ready ? "review-ready" : "review-not-ready");
  back(/window_open/.test(error?.message ?? "") ? "review-window-open" : /not_submitted/.test(error?.message ?? "") ? "review-not-submitted" : errorCode(error));
}
