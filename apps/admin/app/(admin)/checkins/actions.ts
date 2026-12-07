"use server";

import { randomUUID } from "node:crypto";
import { redirectFresh } from "@/lib/fresh-redirect";
import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/data/client";
import { errorCode } from "@/lib/admin/messages";
import { answerProblem, monthValue, PHOTO_MAX_BYTES, PHOTO_TYPES, photoProblem, type AnswerValue } from "@/lib/annual/format";
import { cleanDoc, docTooBig, type RichDoc } from "@/lib/annual/rich-text";

// Task 4.1 actions (and the photo actions shared with Task 4.2). The database checks every rule again
// (who, lock, version, length, type); these only shape the request.

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const okMonth = (y: unknown, m: unknown) =>
  Number.isInteger(y) && Number.isInteger(m) && (y as number) >= 2020 && (y as number) <= 2100 && (m as number) >= 1 && (m as number) <= 12;

export type AnswerResult =
  | { status: "saved"; row_version: number; updated_at: string; value: AnswerValue }
  | { status: "conflict"; theirs: { row_version: number; value: AnswerValue; by: string; at: string } | null }
  | { status: "problem"; problem: string };

export type CheckinAnswerInput = { org: string; year: number; month: number; key: string; value: AnswerValue; expected: number };

export async function saveCheckinAnswer(input: CheckinAnswerInput): Promise<AnswerResult> {
  if (!UUID.test(input.org) || !okMonth(input.year, input.month) || typeof input.key !== "string" ||
      !Number.isInteger(input.expected) || input.expected < 0 ||
      (input.value?.text !== null && input.value?.text !== undefined && typeof input.value.text !== "string")) {
    return { status: "problem", problem: "failed" };
  }
  // FLD-15: rebuilt from the allowed parts only; the database checks it again and makes the plain text.
  const doc = input.value?.doc == null ? null : cleanDoc(input.value.doc);
  if (doc && docTooBig(doc)) return { status: "problem", problem: "bad_format" };
  const db = await createClient();
  const { data, error } = await db.rpc("save_checkin_answer", {
    p_org: input.org, p_year: input.year, p_month: input.month, p_question: input.key,
    p_body: input.value?.text ?? null, p_expected: input.expected, p_doc: doc,
  });
  if (!error && data) {
    return { status: "saved", row_version: data.row_version, updated_at: data.updated_at, value: { text: data.body, doc: data.body_doc as RichDoc | null } };
  }
  if (error && /checkin_conflict/.test(error.message)) {
    const { data: c } = await db.from("monthly_checkins").select("id")
      .eq("organization_id", input.org).eq("year", input.year).eq("month", input.month).maybeSingle();
    const { data: cur } = c
      ? await db.from("checkin_answers").select("row_version, body, body_doc, updated_by, updated_at")
          .eq("checkin_id", c.id).eq("question", input.key).maybeSingle()
      : { data: null };
    let by = "someone else";
    if (cur) {
      const { data: people } = await db.rpc("checkin_people", { p_org: input.org });
      by = ((people ?? []) as { id: string; display_name: string }[]).find((p) => p.id === cur.updated_by)?.display_name ?? by;
    }
    return { status: "conflict", theirs: cur ? { row_version: cur.row_version, value: { text: cur.body, doc: cur.body_doc }, by, at: cur.updated_at } : null };
  }
  return { status: "problem", problem: answerProblem(error?.message) };
}

const str = (f: FormData, k: string) => String(f.get(k) ?? "").trim();

function back(org: string, year: number, month: number, msg: string, hash = "submit"): never {
  const q = UUID.test(org) && okMonth(year, month) ? `org=${org}&month=${monthValue(year, month)}&` : "";
  redirectFresh(`/checkins?${q}msg=${msg}#${hash}`);
}

export async function submitCheckin(formData: FormData) {
  const org = str(formData, "org");
  const year = Number(str(formData, "year"));
  const month = Number(str(formData, "month"));
  if (!UUID.test(org) || !okMonth(year, month)) back(org, year, month, "invalid");
  const db = await createClient();
  const { error } = await db.rpc("submit_checkin", {
    p_org: org, p_year: year, p_month: month, p_confirm_empty: str(formData, "confirm_empty") === "yes",
  });
  if (!error) back(org, year, month, "checkin-submitted");
  const m = error.message;
  back(org, year, month,
    /already_submitted/.test(m) ? "checkin-already-submitted"
      : /photographer_missing/.test(m) ? "checkin-photographer-missing"
      : /empty_answers/.test(m) ? "checkin-empty-answers"
      : errorCode(error));
}

export async function reopenCheckin(formData: FormData) {
  const org = str(formData, "org");
  const year = Number(str(formData, "year"));
  const month = Number(str(formData, "month"));
  const reason = str(formData, "reason");
  if (!UUID.test(org) || !okMonth(year, month)) back(org, year, month, "invalid");
  if (!reason) back(org, year, month, "report-reason-required");
  const db = await createClient();
  const { error } = await db.rpc("reopen_checkin", { p_org: org, p_year: year, p_month: month, p_reason: reason });
  if (!error) back(org, year, month, "checkin-reopened");
  back(org, year, month, /reason_required/.test(error.message) ? "report-reason-required" : /not_submitted/.test(error.message) ? "report-not-submitted" : errorCode(error));
}

// Photos ------------------------------------------------------------------------------------------------

export type PhotoResult = { ok: true; id: string } | { ok: false; problem: string };

// Photos go straight from the browser to the private bucket (hosting limits server uploads to about
// 4.5 MB; photos may be 10 MB). Step 1 makes a one-time upload link as the signed-in person, so Storage
// checks they may upload into the organization's folder. Step 2 records the uploaded file.
export type PhotoTarget = { org: string; kind: "checkin" | "annual"; year: number; month?: number };

const okTarget = (t: PhotoTarget) =>
  UUID.test(t.org) && (t.kind === "checkin" ? okMonth(t.year, t.month) : t.kind === "annual" && Number.isInteger(t.year) && t.year >= 2020 && t.year <= 2100);

export async function startPhotoUpload(t: PhotoTarget & { type: string; size: number }):
  Promise<{ ok: true; path: string; token: string } | { ok: false; problem: string }> {
  if (!okTarget(t)) return { ok: false, problem: "failed" };
  const ext = PHOTO_TYPES[(t.type || "").toLowerCase()];
  if (!ext) return { ok: false, problem: "photo_type" };
  if (!Number.isFinite(t.size) || t.size <= 0 || t.size > PHOTO_MAX_BYTES) return { ok: false, problem: "photo_size" };
  const db = await createClient();
  const path = `${t.org}/${randomUUID()}.${ext}`;
  const { data, error } = await db.storage.from("report-photos").createSignedUploadUrl(path);
  if (error || !data) return { ok: false, problem: photoProblem(error?.message) };
  return { ok: true, path: data.path, token: data.token };
}

export async function recordPhoto(t: PhotoTarget & { path: string; photographer: string; caption: string }): Promise<PhotoResult> {
  if (!okTarget(t) || typeof t.path !== "string" || !t.path.startsWith(`${t.org}/`)) return { ok: false, problem: "failed" };
  const db = await createClient();
  const photographer = t.photographer.trim() || null;
  const caption = t.caption.trim() || null;
  const { data, error } = t.kind === "checkin"
    ? await db.rpc("add_checkin_photo", { p_org: t.org, p_year: t.year, p_month: t.month, p_path: t.path, p_photographer: photographer, p_caption: caption })
    : await db.rpc("add_annual_photo", { p_org: t.org, p_year: t.year, p_path: t.path, p_photographer: photographer, p_caption: caption });
  if (error) return { ok: false, problem: photoProblem(error.message) };
  revalidatePath(t.kind === "checkin" ? "/checkins" : "/annual");
  return { ok: true, id: data as string };
}

export async function savePhotoDetails(input: { id: string; photographer: string; caption: string; expected: number }):
  Promise<{ ok: true; row_version: number } | { ok: false; problem: string }> {
  if (!UUID.test(input.id) || !Number.isInteger(input.expected)) return { ok: false, problem: "failed" };
  const db = await createClient();
  const { data, error } = await db.rpc("save_photo_details", {
    p_photo: input.id, p_photographer: input.photographer, p_caption: input.caption, p_expected: input.expected,
  });
  if (error) return { ok: false, problem: photoProblem(error.message) };
  return { ok: true, row_version: data as number };
}

export async function removePhoto(id: string): Promise<{ ok: true } | { ok: false; problem: string }> {
  if (!UUID.test(id)) return { ok: false, problem: "failed" };
  const db = await createClient();
  const { error } = await db.rpc("remove_photo", { p_photo: id });
  if (error) return { ok: false, problem: photoProblem(error.message) };
  return { ok: true };
}
