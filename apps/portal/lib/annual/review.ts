// Tasks 4.4 to 4.6: words and rules shared by the server and the browser for staff review, board scoring,
// and final reports. No database access, so tests can import it. The database checks every rule again.

// The template's five bands (Board Member Rubric), edged by range in the approved design.
export const BANDS = [
  { from: 0, to: 2, text: "Significant concerns" },
  { from: 3, to: 4, text: "Ongoing challenges" },
  { from: 5, to: 6, text: "Adequate but inconsistent" },
  { from: 7, to: 8, text: "Generally strong, minor gaps" },
  { from: 9, to: 10, text: "Exceptional" },
] as const;

export const bandIndex = (score: number | null | undefined) =>
  score === null || score === undefined ? -1 : BANDS.findIndex((b) => score >= b.from && score <= b.to);

// Score buttons: pink 0 to 4, gold 5 to 7, teal 8 to 10 (Dillon 2026-11-10).
export const scoreTone = (n: number): "low" | "mid" | "high" => (n <= 4 ? "low" : n <= 7 ? "mid" : "high");

export type RubricCriterion = { key: string; score: "wellness" | "impact"; position: number; title: string; prompt: string };

// One decimal place, as on the score cards.
export const oneDecimal = (n: number) => Math.round((n + Number.EPSILON) * 10) / 10;
export const scoreText = (n: number | null | undefined) => (n === null || n === undefined ? "–" : oneDecimal(n).toFixed(1));

// A member's own score cards (Task 4.5 criterion 5): each score is the average of its 9 criteria (total out
// of 90, divided by 9), shown only once all of them are scored; overall is 40% Wellness plus 60% Impact.
export function memberScores(rubric: RubricCriterion[], scores: Record<string, number | null | undefined>) {
  const part = (kind: "wellness" | "impact") => {
    const keys = rubric.filter((k) => k.score === kind).map((k) => k.key);
    const given = keys.map((k) => scores[k]).filter((v): v is number => typeof v === "number");
    const total = given.reduce((a, b) => a + b, 0);
    return { count: keys.length, scored: given.length, total, average: keys.length > 0 && given.length === keys.length ? total / keys.length : null };
  };
  const wellness = part("wellness");
  const impact = part("impact");
  const overall = wellness.average !== null && impact.average !== null ? 0.4 * wellness.average + 0.6 * impact.average : null;
  const left = rubric.length - rubric.filter((k) => typeof scores[k.key] === "number").length;
  return { wellness, impact, overall, left, complete: rubric.length > 0 && left === 0 };
}

// The variety note (Task 4.5 criterion 6): all 9 criteria of a score scored, and no more than 1 point apart
// (the same score on all 9 is included). Never blocks saving.
export function varietyNote(rubric: RubricCriterion[], scores: Record<string, number | null | undefined>, kind: "wellness" | "impact"): string | null {
  const keys = rubric.filter((k) => k.score === kind).map((k) => k.key);
  if (keys.length < 2) return null;
  const given = keys.map((k) => scores[k]);
  if (given.some((v) => typeof v !== "number")) return null;
  const nums = given as number[];
  const lo = Math.min(...nums);
  const hi = Math.max(...nums);
  if (hi - lo > 1) return null;
  const name = kind === "wellness" ? "Wellness" : "Impact";
  return lo === hi
    ? `You have given ${lo} to all ${keys.length} ${name} criteria for this organization.`
    : `Your ${name} scores for this organization are all between ${lo} and ${hi}.`;
}

// Staff review list statuses (Task 4.4 criterion 1).
export type ReviewStatus = "not_submitted" | "submitted" | "in_review" | "ready";
export const REVIEW_STATUS: Record<ReviewStatus, { text: string; tone: "good" | "warn" | "muted" | "bad" }> = {
  not_submitted: { text: "Not submitted", tone: "muted" },
  submitted: { text: "Submitted (awaiting review)", tone: "warn" },
  in_review: { text: "In review", tone: "warn" },
  ready: { text: "Ready for board", tone: "good" },
};

// The board review window on a given Utah day ("YYYY-MM-DD" strings compare in order).
export type BoardWindow = "unset" | "before" | "open" | "closed";
export function boardWindow(starts: string | null, ends: string | null, today: string): BoardWindow {
  if (!starts || !ends) return "unset";
  if (today < starts) return "before";
  if (today > ends) return "closed";
  return "open";
}
export const utahToday = (now = new Date()) => now.toLocaleDateString("sv-SE", { timeZone: "America/Denver" });

// Step 16: whole Utah calendar days from today to the deadline's day; null once the deadline has passed.
// A deadline at exactly 12:00 AM is due the day before, so the deadline's day is taken one minute earlier.
// Comparing dates, not hours, keeps daylight saving changes from shifting the count.
export function daysLeft(deadlineIso: string, now = new Date()): number | null {
  const deadline = Date.parse(deadlineIso);
  if (!(now.getTime() < deadline)) return null;
  const day = (d: Date) => Date.parse(`${utahToday(d)}T00:00:00Z`);
  return Math.round((day(new Date(deadline - 60_000)) - day(now)) / 86_400_000);
}
export const daysLeftText = (n: number) => (n === 0 ? "Due today" : n === 1 ? "1 day left" : `${n} days left`);

// Final report PDF file name (Task 4.6 criterion 5).
export const finalFileName = (shortName: string, year: number, version: number) =>
  `${shortName.replace(/[\\/:*?"<>|]+/g, " ").replace(/\s+/g, " ").trim()} ${year} Annual Report v${version}.pdf`;
export const finalPdfPath = (org: string, year: number, version: number) => `${org}/${year}/v${version}.pdf`;

export const COMMENT_LIMIT = 3000;

// Database refusals beside a comment, score, or recommendation, as plain words.
export const REVIEW_PROBLEMS: Record<string, string> = {
  view_as_read_only: "Not saved. You are viewing the portal as someone else, read only.",
  not_submitted: "Not saved. Comments open once the report is submitted.",
  comment_empty: "Not saved. Write something first.",
  comment_too_long: "Not saved. Use at most 3,000 characters.",
  comment_conflict: "Not saved. This comment was changed in another window. Reload the page.",
  has_replies: "Not saved. Someone has replied, so this comment can no longer be changed.",
  resolved: "Not saved. This comment is resolved.",
  window_closed: "Not saved. The board review window has closed, so scores are read-only.",
  not_ready: "Not saved. This report is not ready for the Board.",
  conflict_marked: "Not saved. You marked a conflict with this organization, so it is not scored.",
  recommendation_conflict: "Not saved. Your scorecard was changed in another window. Reload the page.",
  too_long: "Not saved. Use at most 3,000 characters.",
  bad_score: "Not saved. Choose a score from 0 to 10.",
  not_allowed: "Not saved. You are not allowed to change this.",
  failed: "Not saved. The connection failed or something went wrong. Your typing is kept.",
};
export function reviewProblem(message: string | undefined): string {
  const key = Object.keys(REVIEW_PROBLEMS).find((k) => message?.includes(k));
  if (key) return key;
  if (message && /42501|permission denied|row-level security/.test(message)) return "not_allowed";
  return "failed";
}

// Which answers changed between two final versions (Task 4.6 criterion 4: what changed and why).
export function changedKeys(a: Record<string, unknown> | null | undefined, b: Record<string, unknown> | null | undefined): string[] {
  const strip = (v: unknown) => {
    if (!v || typeof v !== "object") return JSON.stringify(v ?? null);
    const { updated_at: _u, question_id: _q, ...rest } = v as Record<string, unknown>;
    void _u;
    void _q;
    return JSON.stringify(rest);
  };
  const keys = new Set([...Object.keys(a ?? {}), ...Object.keys(b ?? {})]);
  return [...keys].filter((k) => strip(a?.[k]) !== strip(b?.[k])).sort();
}
