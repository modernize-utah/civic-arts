"use server";

import { randomUUID } from "node:crypto";
import { redirectFresh } from "@mc/portal-core/fresh-redirect";
import { revalidatePath } from "next/cache";
import { callProcedure, currentActorId, organizationRouteParam, ProcedureError, serverStorage } from "@/lib/data/client";
import { checkinsPath } from "@/lib/org-routes";
import { getDb } from "@mc/db";
import { and } from "@prisma/orm-postgres/orm-client";
import { errorCode } from "@mc/portal-core/admin/messages";
import { answerProblem, monthValue, PHOTO_MAX_BYTES, PHOTO_TYPES, photoProblem, type AnswerValue } from "@mc/portal-core/annual/format";
import { cleanDoc, docTooBig, type RichDoc } from "@mc/portal-core/annual/rich-text";
import { UUID, type ActionResult } from "@mc/portal-core/validation";

// Task 4.1 actions (and the photo actions shared with Task 4.2). The database checks every rule again
// (who, lock, version, length, type); these only shape the request.

const okMonth = (y: unknown, m: unknown) =>
  Number.isInteger(y) && Number.isInteger(m) && (y as number) >= 2020 && (y as number) <= 2100 && (m as number) >= 1 && (m as number) <= 12;

function asIso(value: Date | string) {
  return value instanceof Date ? value.toISOString() : String(value);
}

function asPgError(error: unknown): Parameters<typeof errorCode>[0] {
  if (error instanceof ProcedureError) return error;
  if (error instanceof Error) return { message: error.message };
  return { message: "failed" };
}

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
  try {
    const data = (await callProcedure(await currentActorId(), "save_checkin_answer", {
      p_org: input.org, p_year: input.year, p_month: input.month, p_question: input.key,
      p_body: input.value?.text ?? null, p_expected: input.expected, p_doc: doc,
    })) as { row_version: number; updated_at: string; body: string | null; body_doc: RichDoc | null } | null;
    if (data) {
      return { status: "saved", row_version: data.row_version, updated_at: data.updated_at, value: { text: data.body, doc: data.body_doc } };
    }
    return { status: "problem", problem: "failed" };
  } catch (error) {
    const message = error instanceof Error ? error.message : "";
    if (/checkin_conflict/.test(message)) {
      const c = await getDb()
        .orm.portal.MonthlyCheckin.where((row) =>
          and(row.organizationId.eq(input.org), row.year.eq(input.year), row.month.eq(input.month)),
        )
        .first();
      const cur = c
        ? await getDb()
            .orm.portal.CheckinAnswer.where((row) => and(row.checkinId.eq(c.id), row.question.eq(input.key)))
            .first()
        : null;
      let by = "someone else";
      if (cur) {
        const people = (await callProcedure(await currentActorId(), "checkin_people", { p_org: input.org }).catch(() => [])) as {
          id: string;
          display_name: string;
        }[];
        by = people.find((p) => p.id === cur.updatedById)?.display_name ?? by;
      }
      return {
        status: "conflict",
        theirs: cur
          ? {
              row_version: cur.rowVersion,
              value: { text: cur.body, doc: cur.bodyDoc as RichDoc | null },
              by,
              at: asIso(cur.updatedAt),
            }
          : null,
      };
    }
    return { status: "problem", problem: answerProblem(message) };
  }
}

const str = (f: FormData, k: string) => String(f.get(k) ?? "").trim();

async function back(org: string, year: number, month: number, msg: string, hash = "submit"): Promise<never> {
  const key = UUID.test(org) ? await organizationRouteParam(org) : "";
  const monthKey = okMonth(year, month) ? monthValue(year, month) : undefined;
  redirectFresh(`${checkinsPath(key || undefined, monthKey, msg)}#${hash}`);
}

export async function submitCheckin(formData: FormData) {
  const org = str(formData, "org");
  const year = Number(str(formData, "year"));
  const month = Number(str(formData, "month"));
  if (!UUID.test(org) || !okMonth(year, month)) await back(org, year, month, "invalid");
  try {
    await callProcedure(await currentActorId(), "submit_checkin", {
      p_org: org, p_year: year, p_month: month, p_confirm_empty: str(formData, "confirm_empty") === "yes",
    });
    await back(org, year, month, "checkin-submitted");
  } catch (error) {
    const m = error instanceof Error ? error.message : "";
    await back(org, year, month,
      /already_submitted/.test(m) ? "checkin-already-submitted"
        : /photographer_missing/.test(m) ? "checkin-photographer-missing"
        : /empty_answers/.test(m) ? "checkin-empty-answers"
        : errorCode(asPgError(error)));
  }
}

export async function reopenCheckin(formData: FormData) {
  const org = str(formData, "org");
  const year = Number(str(formData, "year"));
  const month = Number(str(formData, "month"));
  const reason = str(formData, "reason");
  if (!UUID.test(org) || !okMonth(year, month)) await back(org, year, month, "invalid");
  if (!reason) await back(org, year, month, "report-reason-required");
  try {
    await callProcedure(await currentActorId(), "reopen_checkin", { p_org: org, p_year: year, p_month: month, p_reason: reason });
    await back(org, year, month, "checkin-reopened");
  } catch (error) {
    const message = error instanceof Error ? error.message : "";
    await back(org, year, month, /reason_required/.test(message) ? "report-reason-required" : /not_submitted/.test(message) ? "report-not-submitted" : errorCode(asPgError(error)));
  }
}

// Photos ------------------------------------------------------------------------------------------------

export type PhotoResult = ActionResult<{ id: string }>;

// Photos go straight from the browser to the private bucket (hosting limits server uploads to about
// 4.5 MB; photos may be 10 MB). Step 1 makes a one-time upload link as the signed-in person, so Storage
// checks they may upload into the organization's folder. Step 2 records the uploaded file.
export type PhotoTarget = { org: string; kind: "checkin" | "annual"; year: number; month?: number };

const okTarget = (t: PhotoTarget) =>
  UUID.test(t.org) && (t.kind === "checkin" ? okMonth(t.year, t.month) : t.kind === "annual" && Number.isInteger(t.year) && t.year >= 2020 && t.year <= 2100);

export async function startPhotoUpload(t: PhotoTarget & { type: string; size: number }):
  Promise<ActionResult<{ path: string; token: string }>> {
  if (!okTarget(t)) return { ok: false, problem: "failed" };
  const ext = PHOTO_TYPES[(t.type || "").toLowerCase()];
  if (!ext) return { ok: false, problem: "photo_type" };
  if (!Number.isFinite(t.size) || t.size <= 0 || t.size > PHOTO_MAX_BYTES) return { ok: false, problem: "photo_size" };
  const path = `${t.org}/${randomUUID()}.${ext}`;
  const { data, error } = await serverStorage("report-photos").createSignedUploadUrl(path);
  if (error || !data) return { ok: false, problem: photoProblem(error?.message) };
  return { ok: true, path: data.path, token: data.token };
}

export async function recordPhoto(t: PhotoTarget & { path: string; photographer: string; caption: string }): Promise<PhotoResult> {
  if (!okTarget(t) || typeof t.path !== "string" || !t.path.startsWith(`${t.org}/`)) return { ok: false, problem: "failed" };
  const photographer = t.photographer.trim() || null;
  const caption = t.caption.trim() || null;
  try {
    const data = t.kind === "checkin"
      ? await callProcedure(await currentActorId(), "add_checkin_photo", { p_org: t.org, p_year: t.year, p_month: t.month, p_path: t.path, p_photographer: photographer, p_caption: caption })
      : await callProcedure(await currentActorId(), "add_annual_photo", { p_org: t.org, p_year: t.year, p_path: t.path, p_photographer: photographer, p_caption: caption });
    revalidatePath(t.kind === "checkin" ? "/checkins" : "/annual");
    return { ok: true, id: data as string };
  } catch (error) {
    return { ok: false, problem: photoProblem(error instanceof Error ? error.message : undefined) };
  }
}

export async function savePhotoDetails(input: { id: string; photographer: string; caption: string; expected: number }):
  Promise<ActionResult<{ row_version: number }>> {
  if (!UUID.test(input.id) || !Number.isInteger(input.expected)) return { ok: false, problem: "failed" };
  try {
    const data = await callProcedure(await currentActorId(), "save_photo_details", {
      p_photo: input.id, p_photographer: input.photographer, p_caption: input.caption, p_expected: input.expected,
    });
    return { ok: true, row_version: data as number };
  } catch (error) {
    return { ok: false, problem: photoProblem(error instanceof Error ? error.message : undefined) };
  }
}

export async function removePhoto(id: string): Promise<ActionResult> {
  if (!UUID.test(id)) return { ok: false, problem: "failed" };
  try {
    await callProcedure(await currentActorId(), "remove_photo", { p_photo: id });
    return { ok: true };
  } catch (error) {
    return { ok: false, problem: photoProblem(error instanceof Error ? error.message : undefined) };
  }
}
