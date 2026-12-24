"use server";

import { redirect } from "next/navigation";
import { redirectFresh } from "@mc/portal-core/fresh-redirect";
import { callProcedure, currentActorId, organizationRouteParam, ProcedureError, serverStorage } from "@/lib/data/client";
import { getDb } from "@mc/db";
import { errorCode } from "@mc/portal-core/admin/messages";
import { finalPdfPath, reviewProblem } from "@/lib/annual/review";
import type { ReportData } from "@/lib/annual/report-data";
import { renderFinalPdf } from "@/lib/annual/final-pdf";
import { UUID } from "@mc/portal-core/validation";
import { boardPath, boardResultsPath } from "@/lib/org-routes";

// Tasks 4.5 and 4.6 actions. The database checks every rule again (who, window, ready, conflict, dates).

const okYear = (y: unknown) => Number.isInteger(y) && (y as number) >= 2020 && (y as number) <= 2100;
const KEY = /^[a-z0-9_]{1,40}$/;
const FIELDS = ["conflict", "full_funding", "rationale", "conditions", "priorities"] as const;
export type CardField = (typeof FIELDS)[number];

function asIso(value: Date | string) {
  return value instanceof Date ? value.toISOString() : String(value);
}

function asPgError(error: unknown): Parameters<typeof errorCode>[0] {
  if (error instanceof ProcedureError) return error;
  if (error instanceof Error) return { message: error.message };
  return { message: "failed" };
}

export type ScoreResult = { status: "saved"; scored: number; updated_at: string } | { status: "problem"; problem: string };
export async function saveBoardScore(input: { org: string; year: number; key: string; score: number | null }): Promise<ScoreResult> {
  const score = input.score;
  if (!UUID.test(input.org) || !okYear(input.year) || !KEY.test(input.key) || (score !== null && !(Number.isInteger(score) && score >= 0 && score <= 10))) {
    return { status: "problem", problem: "bad_score" };
  }
  try {
    const data = (await callProcedure(await currentActorId(), "save_board_score", {
      p_org: input.org, p_year: input.year, p_criterion: input.key, p_score: score,
    })) as { scored: number; updated_at: string } | null;
    if (!data) return { status: "problem", problem: "failed" };
    return { status: "saved", scored: Number(data.scored), updated_at: data.updated_at };
  } catch (error) {
    return { status: "problem", problem: reviewProblem(error instanceof Error ? error.message : undefined) };
  }
}

export type CardResult = { status: "saved"; row_version: number; updated_at: string } | { status: "problem"; problem: string };
export async function saveBoardCard(input: { org: string; year: number; field: CardField; value: string | null; expected: number | null }): Promise<CardResult> {
  if (!UUID.test(input.org) || !okYear(input.year) || !FIELDS.includes(input.field) || (input.value !== null && typeof input.value !== "string")) {
    return { status: "problem", problem: "failed" };
  }
  if ((input.value ?? "").trim().length > 3000) return { status: "problem", problem: "too_long" };
  try {
    const data = (await callProcedure(await currentActorId(), "save_board_card", {
      p_org: input.org, p_year: input.year, p_field: input.field, p_value: input.value, p_expected: input.expected,
    })) as { row_version: number; updated_at: string } | null;
    if (!data) return { status: "problem", problem: "failed" };
    return { status: "saved", row_version: data.row_version, updated_at: data.updated_at };
  } catch (error) {
    return { status: "problem", problem: reviewProblem(error instanceof Error ? error.message : undefined) };
  }
}

// Next and Save and exit (Task 4.5 criterion 3): remember the member's place. Moving on never approves anything.
export async function boardGo(formData: FormData) {
  const year = Number(formData.get("year"));
  const current = String(formData.get("org") ?? "");
  const next = String(formData.get("next") ?? "");
  const exit = formData.get("mode") === "exit";
  if (!okYear(year) || !UUID.test(current)) redirect(boardPath(undefined, undefined, "invalid"));
  const place = exit || !UUID.test(next) ? current : next;
  await callProcedure(await currentActorId(), "save_board_place", { p_year: year, p_org: place }).catch(() => null);
  if (exit) redirect("/");
  redirect(boardPath(year, await organizationRouteParam(place)));
}

// Administrators: the Board's summarized feedback and recommended funding percentage (Task 4.5 criterion 10).
export async function saveBoardResults(formData: FormData) {
  const org = String(formData.get("org") ?? "");
  const year = Number(formData.get("year"));
  const key = UUID.test(org) ? await organizationRouteParam(org) : "";
  const back = (msg: string): never => redirectFresh(`${boardResultsPath(key || undefined, okYear(year) ? year : undefined, msg)}#feedback`);
  if (!UUID.test(org) || !okYear(year)) back("invalid");
  const raw = String(formData.get("percent") ?? "").trim();
  const percent = raw === "" ? null : Number(raw);
  if (percent !== null && (!Number.isFinite(percent) || percent < 0 || percent > 100)) back("board-bad-percent");
  const feedback = String(formData.get("feedback") ?? "");
  if (feedback.length > 6000) back("board-too-long");
  try {
    await callProcedure(await currentActorId(), "save_board_results", { p_org: org, p_year: year, p_feedback: feedback, p_percent: percent });
    back("board-results-saved");
  } catch (error) {
    const message = error instanceof Error ? error.message : "";
    back(/bad_percent/.test(message) ? "board-bad-percent" : /too_long/.test(message) ? "board-too-long" : errorCode(asPgError(error)));
  }
}

// Makes the PDF from a final's snapshot (never from live data), stores it, and records it (Task 4.6).
async function makePdf(finalId: string): Promise<boolean> {
  const db = getDb();
  const f = await db.orm.portal.AnnualFinal.where((row) => row.id.eq(finalId)).first();
  if (!f) return false;
  if (f.pdfPath) return true;
  const yearRow = await db.orm.portal.ReportYear.where((row) => row.id.eq(f.yearId)).first();
  if (!yearRow) return false;
  const snap = f.snapshot as ReportData;
  try {
    const photos: Record<string, { data: Buffer; format: "jpg" | "png" }> = {};
    for (const p of snap.photos ?? []) {
      if (p.type !== "image/jpeg" && p.type !== "image/png") continue;
      const { data } = await serverStorage("report-photos").download(p.path);
      if (data) photos[p.path] = { data: Buffer.from(await data.arrayBuffer()), format: p.type === "image/png" ? "png" : "jpg" };
    }
    const pdf = await renderFinalPdf(
      { snapshot: snap, version: f.version, status: f.status, finalized_at: asIso(f.finalizedAt), reason: f.reason },
      photos,
    );
    const path = finalPdfPath(f.organizationId, yearRow.year, f.version);
    const up = await serverStorage("final-reports").upload(path, pdf, { contentType: "application/pdf", upsert: false });
    if (up.error && !/exists|Duplicate/i.test(up.error.message)) return false;
    await callProcedure(await currentActorId(), "set_final_pdf", { p_final: f.id, p_path: path });
    return true;
  } catch (e) {
    console.error("final pdf", e);
    return false;
  }
}

// Finalize (version 1) or amend (a new version with a reason), then make its PDF (Task 4.6).
export async function finalizeReport(formData: FormData) {
  const org = String(formData.get("org") ?? "");
  const year = Number(formData.get("year"));
  const reason = String(formData.get("reason") ?? "").trim();
  const key = UUID.test(org) ? await organizationRouteParam(org) : "";
  const back = (msg: string): never => redirectFresh(`${boardResultsPath(key || undefined, okYear(year) ? year : undefined, msg)}#final`);
  if (!UUID.test(org) || !okYear(year)) back("invalid");
  try {
    const data = (await callProcedure(await currentActorId(), "finalize_annual_report", {
      p_org: org, p_year: year, p_reason: reason || null,
    })) as { id: string } | null;
    const finalId = data?.id;
    if (!finalId) return back("failed");
    return back((await makePdf(finalId)) ? "final-done" : "final-done-no-pdf");
  } catch (error) {
    const message = error instanceof Error ? error.message : "";
    back(/too_early/.test(message) ? "final-too-early" : /reason_required/.test(message) ? "final-reason-required" : errorCode(asPgError(error)));
  }
}

export async function makeFinalPdf(formData: FormData) {
  const id = String(formData.get("final") ?? "");
  const org = String(formData.get("org") ?? "");
  const year = Number(formData.get("year"));
  const target = boardResultsPath(UUID.test(org) ? await organizationRouteParam(org) : undefined, okYear(year) ? year : undefined);
  if (!UUID.test(id)) redirectFresh(`${target}${target.includes("?") ? "&" : "?"}msg=invalid#final`);
  redirectFresh(`${target}${target.includes("?") ? "&" : "?"}msg=${(await makePdf(id)) ? "final-pdf-done" : "final-pdf-failed"}#final`);
}
