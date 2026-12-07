"use server";

import { redirect } from "next/navigation";
import { redirectFresh } from "@/lib/fresh-redirect";
import { createClient } from "@/lib/data/client";
import { errorCode } from "@/lib/admin/messages";
import { answerProblem, type AnswerValue } from "@/lib/annual/format";
import { cleanDoc, docTooBig, type RichDoc } from "@/lib/annual/rich-text";
import type { AnswerResult } from "../checkins/actions";

// Tasks 4.2 and 4.3 actions. The database checks every rule again (who, window, lock, version, type).

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const okYear = (y: unknown) => Number.isInteger(y) && (y as number) >= 2020 && (y as number) <= 2100;
const KEY = /^[a-z0-9_]{1,40}$/;

export type AnnualAnswerInput = { org: string; year: number; key: string; value: AnswerValue; expected: number };

const fromRow = (r: { text_value?: string | null; text_doc?: unknown; number_value?: number | null; list_value?: unknown; text?: string | null; doc?: unknown; number?: number | null; list?: unknown }): AnswerValue => {
  const list = (r.list_value ?? r.list) as unknown;
  return {
    text: r.text_value ?? r.text ?? null,
    doc: ((r.text_doc ?? r.doc) as RichDoc | null) ?? null,
    number: r.number_value ?? r.number ?? null,
    entries: Array.isArray(list) ? (list as string[]) : null,
    venues: list && !Array.isArray(list) && typeof list === "object" ? (list as Record<string, string>) : null,
  };
};

export async function saveAnnualAnswer(input: AnnualAnswerInput): Promise<AnswerResult> {
  if (!UUID.test(input.org) || !okYear(input.year) || !KEY.test(input.key) || !Number.isInteger(input.expected) || input.expected < 0) {
    return { status: "problem", problem: "failed" };
  }
  const v = input.value ?? {};
  const payload: Record<string, unknown> = {};
  if ("text" in v) payload.text = v.text ?? null;
  // FLD-15: rebuilt from the allowed parts only; the database checks it again and makes the plain text.
  if (v.doc != null) {
    payload.doc = cleanDoc(v.doc);
    if (payload.doc && docTooBig(payload.doc)) return { status: "problem", problem: "bad_format" };
  }
  if ("number" in v) payload.number = v.number ?? null;
  if ("entries" in v) payload.entries = v.entries ?? [];
  if ("venues" in v) payload.venues = v.venues ?? {};
  const db = await createClient();
  const { data, error } = await db.rpc("save_report_answer", {
    p_org: input.org, p_year: input.year, p_key: input.key, p_value: payload, p_expected: input.expected,
  });
  if (!error && data) {
    return { status: "saved", row_version: data.row_version, updated_at: data.updated_at, value: fromRow(data) };
  }
  if (error && /report_conflict/.test(error.message)) {
    const { data: cur } = await db.from("report_answers")
      .select("row_version, text_value, text_doc, number_value, list_value, updated_by, updated_at")
      .eq("organization_id", input.org).eq("year", input.year).eq("question_key", input.key).maybeSingle();
    let by = "someone else";
    if (cur) {
      const { data: people } = await db.rpc("annual_people", { p_org: input.org });
      by = ((people ?? []) as { id: string; display_name: string }[]).find((p) => p.id === cur.updated_by)?.display_name ?? by;
    }
    return { status: "conflict", theirs: cur ? { row_version: cur.row_version, value: fromRow(cur), by, at: cur.updated_at } : null };
  }
  return { status: "problem", problem: answerProblem(error?.message) };
}

const str = (f: FormData, k: string) => String(f.get(k) ?? "").trim();

function back(org: string, year: number, msg: string, hash = ""): never {
  const q = UUID.test(org) && okYear(year) ? `org=${org}&year=${year}&` : "";
  redirectFresh(`/annual?${q}msg=${msg}${hash ? `#${hash}` : ""}`);
}

function sectionMessage(m: string): string {
  if (/answers_missing/.test(m)) return "section-answers-missing";
  if (/photographer_missing/.test(m)) return "checkin-photographer-missing";
  if (/already_approved/.test(m)) return "section-already-approved";
  if (/not_approved/.test(m)) return "section-not-approved";
  if (/report_locked|already_submitted/.test(m)) return "annual-already-submitted";
  if (/report_closed/.test(m)) return "annual-closed";
  if (/report_preview|report_unset/.test(m)) return "annual-not-open";
  if (/sections_not_approved/.test(m)) return "annual-sections-not-approved";
  return "";
}

export async function approveSection(formData: FormData) {
  const org = str(formData, "org");
  const year = Number(str(formData, "year"));
  const section = str(formData, "section");
  if (!UUID.test(org) || !okYear(year) || !KEY.test(section)) back(org, year, "invalid");
  const db = await createClient();
  const { error } = await db.rpc("approve_report_section", { p_org: org, p_year: year, p_section: section });
  if (!error) back(org, year, "section-approved", `s-${section}`);
  back(org, year, sectionMessage(error.message) || errorCode(error), `s-${section}`);
}

export async function unlockSection(formData: FormData) {
  const org = str(formData, "org");
  const year = Number(str(formData, "year"));
  const section = str(formData, "section");
  if (!UUID.test(org) || !okYear(year) || !KEY.test(section)) back(org, year, "invalid");
  const db = await createClient();
  const { error } = await db.rpc("unlock_report_section", { p_org: org, p_year: year, p_section: section });
  if (!error) back(org, year, "section-unlocked", `s-${section}`);
  back(org, year, sectionMessage(error.message) || errorCode(error), `s-${section}`);
}

export async function submitAnnual(formData: FormData) {
  const org = str(formData, "org");
  const year = Number(str(formData, "year"));
  if (!UUID.test(org) || !okYear(year)) back(org, year, "invalid");
  const db = await createClient();
  const { error } = await db.rpc("submit_annual_report", { p_org: org, p_year: year });
  if (!error) back(org, year, "annual-submitted", "s-agreement");
  back(org, year, sectionMessage(error.message) || errorCode(error), "s-agreement");
}

export async function reopenAnnual(formData: FormData) {
  const org = str(formData, "org");
  const year = Number(str(formData, "year"));
  const reason = str(formData, "reason");
  if (!UUID.test(org) || !okYear(year)) back(org, year, "invalid");
  if (!reason) back(org, year, "report-reason-required", "s-agreement");
  const db = await createClient();
  const { error } = await db.rpc("reopen_annual_report", { p_org: org, p_year: year, p_reason: reason });
  if (!error) back(org, year, "annual-reopened", "s-agreement");
  back(org, year, /reason_required/.test(error.message) ? "report-reason-required" : /nothing_to_reopen/.test(error.message) ? "annual-nothing-to-reopen" : errorCode(error), "s-agreement");
}

export async function savePriorReportUrl(formData: FormData) {
  const org = str(formData, "org");
  const year = Number(str(formData, "year"));
  if (!UUID.test(org) || !okYear(year)) back(org, year, "invalid");
  const db = await createClient();
  const { error } = await db.rpc("save_prior_report_url", { p_org: org, p_year: year, p_url: str(formData, "url") });
  if (!error) back(org, year, "saved");
  back(org, year, /bad_url/.test(error.message) ? "annual-bad-url" : errorCode(error));
}

// Administrators: a report year's dates (Utah time).
function utahToIso(local: string): string | null {
  // "2027-02-14T23:59" in Utah. Mountain Time is UTC-7 (MST) or UTC-6 (MDT); find the offset for that moment.
  if (!/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(local)) return null;
  for (const off of ["-07:00", "-06:00"]) {
    const d = new Date(`${local}:00${off}`);
    const back = d.toLocaleString("sv-SE", { timeZone: "America/Denver" }).replace(" ", "T").slice(0, 16);
    if (back === local) return d.toISOString();
  }
  return null;
}

export async function saveReportYear(formData: FormData) {
  const year = Number(str(formData, "year"));
  const target: (msg: string) => never = (msg) => redirect(`/annual/years?year=${okYear(year) ? year : ""}&msg=${msg}`);
  if (!okYear(year)) target("invalid");
  const date = (k: string) => (/^\d{4}-\d{2}-\d{2}$/.test(str(formData, k)) ? str(formData, k) : null);
  const opens = str(formData, "opens_at") ? utahToIso(str(formData, "opens_at")) : null;
  const deadline = str(formData, "deadline_at") ? utahToIso(str(formData, "deadline_at")) : null;
  if ((str(formData, "opens_at") && !opens) || (str(formData, "deadline_at") && !deadline)) target("invalid");
  const db = await createClient();
  const { error } = await db.rpc("save_report_year", {
    p_year: year, p_opens_at: opens, p_deadline_at: deadline,
    p_board_starts: date("board_starts"), p_board_ends: date("board_ends"), p_meeting: date("meeting"), p_finalized: date("finalized"),
  });
  if (!error) target("year-saved");
  target(/dates_order/.test(error.message) ? "year-dates-order" : /board_order/.test(error.message) ? "year-board-order" : errorCode(error));
}

export async function saveReportQuestion(formData: FormData) {
  const year = Number(str(formData, "year"));
  const key = str(formData, "key").toLowerCase();
  const target: (msg: string) => never = (msg) => redirectFresh(`/annual/years?year=${okYear(year) ? year : ""}&msg=${msg}#q-${KEY.test(key) ? key : ""}`);
  if (!okYear(year) || !KEY.test(key)) target("question-invalid");
  const type = str(formData, "answer_type");
  const factors = ["wellness", "impact"].filter((f) => formData.get(`factor_${f}`) === "on");
  const shows = str(formData, "shows");
  const db = await createClient();
  const { error } = await db.rpc("save_report_question", {
    p_year: year, p_key: key, p_section: str(formData, "section"), p_position: Number(str(formData, "position")) || 0,
    p_label: str(formData, "label") || null, p_title: str(formData, "title") || null, p_prompt: str(formData, "prompt"),
    p_factors: factors, p_answer_type: type, p_max_entries: type === "entries" ? Number(str(formData, "max_entries")) || 3 : null,
    p_required: formData.get("required") === "on", p_shows: shows || null, p_retire: formData.get("retire") === "on",
  });
  if (!error) target("question-saved");
  target(/bad_question/.test(error.message) ? "question-invalid" : errorCode(error));
}
