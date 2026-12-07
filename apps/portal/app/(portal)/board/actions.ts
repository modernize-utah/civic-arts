"use server";

import { redirect } from "next/navigation";
import { redirectFresh } from "@/lib/fresh-redirect";
import { createClient } from "@/lib/data/client";
import { errorCode } from "@/lib/admin/messages";
import { finalPdfPath, reviewProblem } from "@/lib/annual/review";
import type { ReportData } from "@/lib/annual/report-data";
import { renderFinalPdf } from "@/lib/annual/final-pdf";

// Tasks 4.5 and 4.6 actions. The database checks every rule again (who, window, ready, conflict, dates).

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const okYear = (y: unknown) => Number.isInteger(y) && (y as number) >= 2020 && (y as number) <= 2100;
const KEY = /^[a-z0-9_]{1,40}$/;
const FIELDS = ["conflict", "full_funding", "rationale", "conditions", "priorities"] as const;
export type CardField = (typeof FIELDS)[number];

export type ScoreResult = { status: "saved"; scored: number; updated_at: string } | { status: "problem"; problem: string };
export async function saveBoardScore(input: { org: string; year: number; key: string; score: number | null }): Promise<ScoreResult> {
  const score = input.score;
  if (!UUID.test(input.org) || !okYear(input.year) || !KEY.test(input.key) || (score !== null && !(Number.isInteger(score) && score >= 0 && score <= 10))) {
    return { status: "problem", problem: "bad_score" };
  }
  const db = await createClient();
  const { data, error } = await db.rpc("save_board_score", { p_org: input.org, p_year: input.year, p_criterion: input.key, p_score: score });
  if (error || !data) return { status: "problem", problem: reviewProblem(error?.message) };
  return { status: "saved", scored: Number(data.scored), updated_at: data.updated_at };
}

export type CardResult = { status: "saved"; row_version: number; updated_at: string } | { status: "problem"; problem: string };
export async function saveBoardCard(input: { org: string; year: number; field: CardField; value: string | null; expected: number | null }): Promise<CardResult> {
  if (!UUID.test(input.org) || !okYear(input.year) || !FIELDS.includes(input.field) || (input.value !== null && typeof input.value !== "string")) {
    return { status: "problem", problem: "failed" };
  }
  if ((input.value ?? "").trim().length > 3000) return { status: "problem", problem: "too_long" };
  const db = await createClient();
  const { data, error } = await db.rpc("save_board_card", {
    p_org: input.org, p_year: input.year, p_field: input.field, p_value: input.value, p_expected: input.expected,
  });
  if (error || !data) return { status: "problem", problem: reviewProblem(error?.message) };
  return { status: "saved", row_version: data.row_version, updated_at: data.updated_at };
}

// Next and Save and exit (Task 4.5 criterion 3): remember the member's place. Moving on never approves anything.
export async function boardGo(formData: FormData) {
  const year = Number(formData.get("year"));
  const current = String(formData.get("org") ?? "");
  const next = String(formData.get("next") ?? "");
  const exit = formData.get("mode") === "exit";
  if (!okYear(year) || !UUID.test(current)) redirect("/board?msg=invalid");
  const place = exit || !UUID.test(next) ? current : next;
  const db = await createClient();
  await db.rpc("save_board_place", { p_year: year, p_org: place });
  if (exit) redirect("/");
  redirect(`/board?year=${year}&org=${place}`);
}

// Administrators: the Board's summarized feedback and recommended funding percentage (Task 4.5 criterion 10).
export async function saveBoardResults(formData: FormData) {
  const org = String(formData.get("org") ?? "");
  const year = Number(formData.get("year"));
  const back = (msg: string): never => redirectFresh(`/board/results?year=${okYear(year) ? year : ""}&org=${UUID.test(org) ? org : ""}&msg=${msg}#feedback`);
  if (!UUID.test(org) || !okYear(year)) back("invalid");
  const raw = String(formData.get("percent") ?? "").trim();
  const percent = raw === "" ? null : Number(raw);
  if (percent !== null && (!Number.isFinite(percent) || percent < 0 || percent > 100)) back("board-bad-percent");
  const feedback = String(formData.get("feedback") ?? "");
  if (feedback.length > 6000) back("board-too-long");
  const db = await createClient();
  const { error } = await db.rpc("save_board_results", { p_org: org, p_year: year, p_feedback: feedback, p_percent: percent });
  if (!error) back("board-results-saved");
  back(/bad_percent/.test(error?.message ?? "") ? "board-bad-percent" : /too_long/.test(error?.message ?? "") ? "board-too-long" : errorCode(error));
}

// Makes the PDF from a final's snapshot (never from live data), stores it, and records it (Task 4.6).
async function makePdf(finalId: string): Promise<boolean> {
  const db = await createClient();
  const { data: f } = await db.from("annual_finals")
    .select("id, organization_id, year, version, status, snapshot, reason, finalized_at, pdf_path").eq("id", finalId).maybeSingle();
  if (!f) return false;
  if (f.pdf_path) return true;
  const snap = f.snapshot as ReportData;
  try {
    const photos: Record<string, { data: Buffer; format: "jpg" | "png" }> = {};
    for (const p of snap.photos ?? []) {
      if (p.type !== "image/jpeg" && p.type !== "image/png") continue;
      const { data } = await db.storage.from("report-photos").download(p.path);
      if (data) photos[p.path] = { data: Buffer.from(await data.arrayBuffer()), format: p.type === "image/png" ? "png" : "jpg" };
    }
    const pdf = await renderFinalPdf({ snapshot: snap, version: f.version, status: f.status, finalized_at: f.finalized_at, reason: f.reason }, photos);
    const path = finalPdfPath(f.organization_id, f.year, f.version);
    const up = await db.storage.from("final-reports").upload(path, pdf, { contentType: "application/pdf", upsert: false });
    if (up.error && !/exists|Duplicate/i.test(up.error.message)) return false;
    const { error } = await db.rpc("set_final_pdf", { p_final: f.id, p_path: path });
    return !error;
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
  const back = (msg: string): never => redirectFresh(`/board/results?year=${okYear(year) ? year : ""}&org=${UUID.test(org) ? org : ""}&msg=${msg}#final`);
  if (!UUID.test(org) || !okYear(year)) back("invalid");
  const db = await createClient();
  const { data, error } = await db.rpc("finalize_annual_report", { p_org: org, p_year: year, p_reason: reason || null });
  if (error || !data) {
    back(/too_early/.test(error?.message ?? "") ? "final-too-early" : /reason_required/.test(error?.message ?? "") ? "final-reason-required" : errorCode(error));
  }
  back((await makePdf(data.id)) ? "final-done" : "final-done-no-pdf");
}

export async function makeFinalPdf(formData: FormData) {
  const id = String(formData.get("final") ?? "");
  const org = String(formData.get("org") ?? "");
  const year = Number(formData.get("year"));
  const target = `/board/results?year=${okYear(year) ? year : ""}&org=${UUID.test(org) ? org : ""}`;
  if (!UUID.test(id)) redirectFresh(`${target}&msg=invalid#final`);
  redirectFresh(`${target}&msg=${(await makePdf(id)) ? "final-pdf-done" : "final-pdf-failed"}#final`);
}
