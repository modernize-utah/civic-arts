// Tasks 4.1 to 4.3: words and rules shared by the server and the browser for the monthly check-in and
// the annual report. No database access, so tests can import it. The database checks every rule again.

import { DRAFT_PREFIX } from "../reporting/reporting-format.ts";
import { cleanDoc, docKey, docToText, docTooBig, textToDoc, type RichDoc } from "./rich-text.ts";

export const MONTH_NAMES = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
export const monthTitle = (year: number, month: number) => `${MONTH_NAMES[month - 1]} ${year}`;

// Task 4.1: the five questions (Phase 4 plan decision 1, Dillon 2026-11-10).
export const CHECKIN_QUESTIONS = [
  { key: "story", label: "Share a story from your organization", hint: "Do not name youth participants." },
  { key: "went_well", label: "What went well", hint: "" },
  { key: "caswj_help", label: "Where CASWJ can help", hint: "" },
  { key: "coming_up", label: "Coming up next month", hint: "" },
  { key: "budget", label: "Budget concerns", hint: "" },
] as const;

// Due date (Dillon 2026-11-10): the second Wednesday of the month after. Matches app.checkin_due_on.
export function checkinDueOn(year: number, month: number): string {
  const first = new Date(Date.UTC(month === 12 ? year + 1 : year, month === 12 ? 0 : month, 1));
  const firstWed = 1 + ((3 - first.getUTCDay() + 7) % 7);
  first.setUTCDate(firstWed + 7);
  return first.toISOString().slice(0, 10);
}

export type CheckinStatus = "not_started" | "draft" | "submitted_on_time" | "submitted_late" | "overdue";
export const CHECKIN_STATUS: Record<CheckinStatus, { text: string; tone: "good" | "warn" | "muted" | "bad" }> = {
  not_started: { text: "Not started", tone: "muted" },
  draft: { text: "Draft", tone: "warn" },
  submitted_on_time: { text: "Submitted on time", tone: "good" },
  submitted_late: { text: "Submitted late", tone: "warn" },
  overdue: { text: "Overdue", tone: "bad" },
};

// Task 4.2: the report's sections, in order. All but "agreement" are approved by the chair (Task 4.3).
export const SECTIONS = [
  // Step 13: the Organization profile, shown live and frozen at submit.
  { key: "organization", title: "Organization", factors: [] },
  { key: "data_tracking", title: "Initial data tracking", factors: ["wellness"] },
  { key: "compliance", title: "Volunteer leadership compliance", factors: ["wellness"] },
  { key: "reflection", title: "Organizational reflection", factors: [] },
  { key: "financial_compliance", title: "Financial compliance and stewardship", factors: ["wellness"] },
  { key: "financial_planning", title: "Financial planning and budget", factors: [] },
  { key: "photos", title: "Photos", factors: [] },
] as const;
export type SectionKey = (typeof SECTIONS)[number]["key"];

export type SectionStatus = "approved" | "needs_attention" | "draft" | "not_started";
export const SECTION_STATUS: Record<SectionStatus, string> = {
  approved: "Approved",
  needs_attention: "Needs attention",
  draft: "Draft",
  not_started: "Not started",
};

// Fiscal years run July to June. For a report year, the questions name the fiscal year in progress when the
// report is written and the next one, as the template does (Dillon 2026-11-10): for 2026, July 2026 to June
// 2027 and July 2027 to June 2028.
export const fiscalYearText = (startYear: number) => `July ${startYear} to June ${startYear + 1}`;

export function fillPrompt(text: string | null | undefined, year: number): string {
  if (!text) return "";
  return text
    .replaceAll("{year}", String(year))
    .replaceAll("{next_year}", String(year + 1))
    .replaceAll("{fy_current}", fiscalYearText(year))
    .replaceAll("{fy_next}", fiscalYearText(year + 1));
}

// Budget question 1 in the final report: its answer lives on Budgets, not in the frozen snapshot (Dillon 2026-11-10).
export const BUDGET_PROMPT = (year: number) =>
  `Has your organization completed a proposed budget for the ${fiscalYearText(year + 1)} fiscal year? Please note that increases to program funding are unlikely, except under special circumstances.`;
export const BUDGET_ANSWER = "See Budgets in the portal (finance readers only).";
export const volunteersText = (n: number) => `${n.toLocaleString("en-US")} ${n === 1 ? "volunteer" : "volunteers"}`;

export const CAPACITY_CHOICES = [
  { value: "capacity", label: "Sold out or reached capacity" },
  { value: "near", label: "Approached capacity" },
  { value: "below", label: "Fell below expected attendance" },
] as const;

// What the report's window allows (Task 4.2 criterion 0).
export type ReportWindow = "unset" | "preview" | "open" | "closed";

// An answer as it travels between the browser and the server.
export type AnswerType = "text" | "number" | "entries" | "venue_capacity";
// A written answer (Step 12, FLD-15) also carries its document; `text` is the plain copy the database made.
export type AnswerValue = { text?: string | null; doc?: RichDoc | null; number?: number | null; entries?: string[] | null; venues?: Record<string, string> | null };

export const ANSWER_LIMIT = 3000;

// The browser's working copy of one answer (always the same shape, whatever the type).
export type AnswerForm = { text: string; entries: string[]; venues: Record<string, string>; doc?: RichDoc | null };

export function toForm(type: AnswerType, v: AnswerValue | null | undefined, maxEntries = 3): AnswerForm {
  const entries = [...(v?.entries ?? [])];
  if (type === "entries") while (entries.length < maxEntries) entries.push("");
  const form: AnswerForm = {
    text: type === "number" ? (v?.number === null || v?.number === undefined ? "" : String(v.number)) : (v?.text ?? ""),
    entries,
    venues: { ...(v?.venues ?? {}) },
  };
  // An answer saved before rich text has no document: it opens as one paragraph per line.
  if (type === "text") form.doc = v?.doc ?? textToDoc(v?.text);
  return form;
}

// Normalizes for comparing: trims, drops empty entries and empty venue choices.
export function formKey(type: AnswerType, f: AnswerForm): string {
  if (type === "entries") return JSON.stringify(f.entries.map((e) => e.trim()).filter(Boolean));
  if (type === "venue_capacity") {
    return JSON.stringify(Object.entries(f.venues).filter(([, v]) => v).sort(([a], [b]) => a.localeCompare(b)));
  }
  if (type === "text") return docKey(f.doc ?? textToDoc(f.text));
  return f.text.trim();
}

export type ParsedAnswer = { ok: true; value: AnswerValue } | { ok: false; problem: string };

export function parseAnswer(type: AnswerType, f: AnswerForm, maxEntries = 3): ParsedAnswer {
  if (type === "text") {
    const doc = cleanDoc(f.doc ?? textToDoc(f.text));
    if (doc && docTooBig(doc)) return { ok: false, problem: "There is too much formatting to save. Clear the formatting from part of the answer." };
    const t = docToText(doc);
    if (t.length > ANSWER_LIMIT) return { ok: false, problem: `Use at most ${ANSWER_LIMIT.toLocaleString("en-US")} characters.` };
    return { ok: true, value: { text: t || null, doc } };
  }
  if (type === "number") {
    const t = f.text.trim().replace(/,/g, "");
    if (t === "") return { ok: true, value: { number: null } };
    if (!/^\d+$/.test(t)) return { ok: false, problem: "Enter a whole number (0 or more)." };
    return { ok: true, value: { number: Number(t) } };
  }
  if (type === "entries") {
    const list = f.entries.map((e) => e.trim()).filter(Boolean);
    if (list.length > maxEntries) return { ok: false, problem: `Use at most ${maxEntries}.` };
    if (list.some((e) => e.length > ANSWER_LIMIT)) return { ok: false, problem: `Use at most ${ANSWER_LIMIT.toLocaleString("en-US")} characters in each.` };
    return { ok: true, value: { entries: list } };
  }
  const venues = Object.fromEntries(Object.entries(f.venues).filter(([, v]) => v));
  return { ok: true, value: { venues } };
}

// Database refusals as plain words beside an answer.
export const ANSWER_PROBLEMS: Record<string, string> = {
  view_as_read_only: "Not saved. You are viewing the portal as someone else, read only.",
  checkin_locked: "Not saved. This check-in has been submitted, so it is read-only.",
  report_locked: "Not saved. This report has been submitted, so it is read-only.",
  section_locked: "Not saved. This section is approved and locked. The chair or an administrator can unlock it.",
  profile_locked: "Not saved. The Organization section of an open annual report is approved and locked. The chair or an administrator can unlock it.",
  report_closed: "Not saved. The report closed at its deadline.",
  report_preview: "Not saved. The report is not open for answers yet.",
  report_unset: "Not saved. An administrator has not set this report's dates yet.",
  future_month: "Not saved. This month has not started yet.",
  answer_too_long: "Not saved. The answer is longer than 3,000 characters.",
  bad_format: "Not saved. The formatting could not be read. Your typing is kept.",
  value_whole_number: "Not saved. Enter a whole number (0 or more).",
  too_many_entries: "Not saved. There are too many entries.",
  bad_choice: "Not saved. Choose one of the listed options.",
  bad_question: "Not saved. This question was changed or removed. Reload the page.",
  not_allowed: "Not saved. You are not allowed to change this.",
  failed: "Not saved. The connection failed or something went wrong. Your typing is kept.",
};

export function answerProblem(message: string | undefined): string {
  const key = Object.keys(ANSWER_PROBLEMS).find((k) => message?.includes(k));
  if (key) return key;
  if (message && /42501|permission denied|row-level security/.test(message)) return "not_allowed";
  return "failed";
}

// Typing not yet confirmed by the server is kept in this browser under the Task 2.3 prefix, so sign-out clears it.
export const checkinDraftKey = (org: string, year: number, month: number) => `${DRAFT_PREFIX}checkin:${org}:${year}-${month}`;
export const annualDraftKey = (org: string, year: number) => `${DRAFT_PREFIX}annual:${org}:${year}`;

// Photos (Phase 4 plan decisions 16 and 17).
export const PHOTO_TYPES: Record<string, string> = { "image/jpeg": "jpg", "image/png": "png", "image/heic": "heic" };
export const PHOTO_MAX_BYTES = 10 * 1024 * 1024;
export const PHOTO_PROBLEMS: Record<string, string> = {
  view_as_read_only: "Not added. You are viewing the portal as someone else, read only.",
  photo_type: "Not added. Use a JPG, PNG, or HEIC photo.",
  photo_size: "Not added. Each photo can be up to 10 MB.",
  photo_missing_file: "Not added. The upload did not finish. Try again.",
  photo_locked: "Not changed. This is read-only now.",
  photo_conflict: "Not saved. Someone else changed this photo's details first. Reload the page.",
  photographer_too_long: "Not saved. The photographer's name is too long.",
  caption_too_long: "Not saved. The caption is longer than 300 characters.",
  checkin_locked: "Not added. This check-in has been submitted.",
  report_locked: "Not added. This report has been submitted.",
  section_locked: "Not added. The Photos section is approved and locked.",
  report_closed: "Not added. The report closed at its deadline.",
  report_preview: "Not added. The report is not open yet.",
  future_month: "Not added. This month has not started yet.",
  not_allowed: "Not allowed.",
  failed: "Something went wrong. Try again.",
};
export function photoProblem(message: string | undefined): string {
  const key = Object.keys(PHOTO_PROBLEMS).find((k) => message?.includes(k));
  if (key) return key;
  if (message && /42501|permission denied|row-level security|Unauthorized|403/.test(message)) return "not_allowed";
  return "failed";
}
export const photoCredit = (photographer: string | null) => (photographer ? `Photo: ${photographer}` : "Photographer needed");

// Utah date and time words.
export const utahDate = (iso: string) =>
  new Date(iso).toLocaleDateString("en-US", { month: "long", day: "numeric", year: "numeric", timeZone: "America/Denver" });
export const utahDateTime = (iso: string) =>
  new Date(iso).toLocaleString("en-US", { month: "long", day: "numeric", year: "numeric", hour: "numeric", minute: "2-digit", timeZone: "America/Denver" });
export const dayText = (ymd: string) => {
  const [y, m, d] = ymd.split("-").map(Number);
  return new Date(Date.UTC(y, m - 1, d, 12)).toLocaleDateString("en-US", { weekday: "long", month: "long", day: "numeric", year: "numeric", timeZone: "UTC" });
};

// "2026-11" style choice for a month, and its parts.
export function parseMonth(v: string | undefined): { year: number; month: number } | null {
  const m = /^(\d{4})-(\d{1,2})$/.exec(v ?? "");
  if (!m) return null;
  const year = Number(m[1]);
  const month = Number(m[2]);
  if (year < 2020 || year > 2100 || month < 1 || month > 12) return null;
  return { year, month };
}
export const monthValue = (year: number, month: number) => `${year}-${String(month).padStart(2, "0")}`;

// Step 18 (problem 5): a typed reason shown inside a sentence ends with exactly one stop ("...to 90." not "...to 90..").
export function endSentence(text: string): string {
  const t = text.trim();
  return /[.!?]$/.test(t) ? t : `${t}.`;
}
