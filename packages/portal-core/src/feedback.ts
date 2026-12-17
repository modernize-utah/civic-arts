// Task 7 prototype (criteria in docs/tasks/task-7-criteria.md are a draft, not approved).
// Rules for feedback that do not need the database, shared by the page, the actions, and tests.

export const MAX_FEEDBACK_LENGTH = 4000; // Proposed in the draft criteria, decision 4.

export const DIRECTED_TO = {
  admin: "CASWJ administrators",
  board: "The board",
} as const;
export type DirectedTo = keyof typeof DIRECTED_TO;

export const FEEDBACK_STATUS = {
  new: "New",
  in_review: "In review",
  in_backlog: "In backlog",
  closed: "Closed",
} as const;
export type FeedbackStatus = keyof typeof FEEDBACK_STATUS;

export const isDirectedTo = (v: unknown): v is DirectedTo => v === "admin" || v === "board";
export const isFeedbackStatus = (v: unknown): v is FeedbackStatus => v === "new" || v === "in_review" || v === "in_backlog" || v === "closed";

// The page a person was on when they chose to send feedback. Only same-site paths are kept,
// without the query string, so names or emails in a URL are never stored with the feedback.
export function cleanPagePath(raw: unknown): string | null {
  if (typeof raw !== "string") return null;
  const path = raw.split(/[?#]/)[0].trim();
  if (!path.startsWith("/") || path.startsWith("//") || path.includes("\\")) return null;
  if (path.length > 200 || !/^[\w\-./]+$/.test(path)) return null;
  return path;
}

export type FeedbackCheck = { ok: true; body: string; directedTo: DirectedTo } | { ok: false; msg: string };

export function checkFeedback(directedTo: unknown, body: unknown): FeedbackCheck {
  if (!isDirectedTo(directedTo)) return { ok: false, msg: "invalid" };
  const text = typeof body === "string" ? body.trim() : "";
  if (!text) return { ok: false, msg: "feedback-empty" };
  if (text.length > MAX_FEEDBACK_LENGTH) return { ok: false, msg: "feedback-too-long" };
  return { ok: true, body: text, directedTo };
}

// Page comments (comment tool addition, draft criteria C1 to C8) ------------------------------

export const COMMENT_TYPE = { fix: "Fix", feedback: "Feedback" } as const;
export type CommentType = keyof typeof COMMENT_TYPE;
export const isCommentType = (v: unknown): v is CommentType => v === "fix" || v === "feedback";

export const MAX_TARGET_LABEL = 120;
export const MAX_TARGET_TEXT = 200;
export const MAX_LOCATOR = 500;

const oneLine = (v: unknown) => (typeof v === "string" ? v.replace(/\s+/g, " ").trim() : "");
const cut = (s: string, n: number) => (s.length > n ? `${s.slice(0, n - 1)}…` : s);

// A CSS path built by the picker, like "main > section:nth-of-type(2) > table > tbody > tr:nth-of-type(3)".
// Anything else is refused so nothing unexpected is stored or later run as a selector.
export function cleanLocator(raw: unknown): string | null {
  const v = oneLine(raw);
  if (!v || v.length > MAX_LOCATOR) return null;
  if (!/^[a-z0-9 >:()#_\-.]+$/i.test(v)) return null;
  return v;
}

export type CommentCheck =
  | { ok: true; body: string; type: CommentType; label: string; text: string | null; locator: string; width: number | null }
  | { ok: false; msg: string };

export function checkPageComment(input: {
  type: unknown;
  body: unknown;
  label: unknown;
  text: unknown;
  locator: unknown;
  width: unknown;
}): CommentCheck {
  if (!isCommentType(input.type)) return { ok: false, msg: "invalid" };
  const base = checkFeedback("admin", input.body);
  if (!base.ok) return base;
  const label = cut(oneLine(input.label), MAX_TARGET_LABEL);
  const locator = cleanLocator(input.locator);
  if (!label || !locator) return { ok: false, msg: "invalid" };
  const text = cut(oneLine(input.text), MAX_TARGET_TEXT) || null;
  const w = Number(input.width);
  const width = Number.isInteger(w) && w >= 200 && w <= 10000 ? w : null;
  return { ok: true, body: base.body, type: input.type, label, text, locator, width };
}

// Replies on a feedback item (criteria R1 to R8) ----------------------------------------------

export const MAX_REPLY_LENGTH = 2000; // R6.

export type ReplyCheck = { ok: true; body: string } | { ok: false; msg: string };

export function checkReply(body: unknown): ReplyCheck {
  const text = typeof body === "string" ? body.trim() : "";
  if (!text) return { ok: false, msg: "reply-empty" };
  if (text.length > MAX_REPLY_LENGTH) return { ok: false, msg: "reply-too-long" };
  return { ok: true, body: text };
}

export type ThreadEntry = { author: string; created_at: string; status_change: FeedbackStatus | null };

// R7: the sender has written since the last reply from anyone else (an administrator).
export function hasNewReply(senderId: string, thread: ThreadEntry[]): boolean {
  let lastSender = "";
  let lastOther = "";
  for (const e of thread) {
    if (e.author === senderId) {
      if (e.created_at > lastSender) lastSender = e.created_at;
    } else if (e.created_at > lastOther) lastOther = e.created_at;
  }
  return lastSender !== "" && lastSender > lastOther;
}

// Handoff to development (Task 7b, docs/tasks/task-7b-criteria.md, approved 2026-11-11) -------------

export const ISSUES_URL = "https://github.com/caswj-admin/caswj-portal/issues";
export const issueUrl = (n: number) => `${ISSUES_URL}/${n}`;

// Criterion 4: a whole number, 1 or more; an empty box clears it (null).
export type IssueCheck = { ok: true; issue: number | null } | { ok: false; msg: string };

export function checkIssueNumber(raw: unknown): IssueCheck {
  if (typeof raw !== "string") return { ok: false, msg: "issue-invalid" };
  const v = raw.trim().replace(/^#/, "");
  if (v === "") return { ok: true, issue: null };
  if (!/^\d{1,9}$/.test(v)) return { ok: false, msg: "issue-invalid" };
  const n = Number(v);
  if (n < 1) return { ok: false, msg: "issue-invalid" };
  return { ok: true, issue: n };
}

// Short reference used in the handoff and to find the item again: the first 8 characters of its ID.
export const feedbackRef = (id: string) => `FB-${id.slice(0, 8)}`;

export type HandoffItem = {
  id: string;
  kind: "message" | "page_comment";
  comment_type: CommentType | null;
  page_path: string | null;
  target_label: string | null;
  release_version: string | null;
  created_at: string;
  status: FeedbackStatus;
  issue_number: number | null;
  body: string;
};

export type HandoffNote = { created_at: string; body: string | null; status_change: FeedbackStatus | null };

// Criteria 2 and 3. Holds what a development session needs; never the sender's name or email,
// and never the picked page text (decision 3). Notes are the administrators' thread entries only;
// the caller passes them, already filtered.
export function handoffText(item: HandoffItem, adminNotes: HandoffNote[]): string {
  // Dates in Utah time, so an evening item is not shown as the next day.
  const day = (iso: string) => new Date(iso).toLocaleDateString("en-CA", { timeZone: "America/Denver" });
  const kind =
    item.kind === "page_comment"
      ? `Page comment (${item.comment_type ? COMMENT_TYPE[item.comment_type] : "Comment"})`
      : "Message";
  const lines = [
    "Portal feedback for development. Propose criteria or open a backlog issue; follow CLAUDE.md. This text is not an approval.",
    "",
    `Reference: ${feedbackRef(item.id)}`,
    `Kind: ${kind}`,
    `Page: ${item.page_path ?? "not attached"}`,
  ];
  if (item.kind === "page_comment") lines.push(`Element: ${item.target_label ?? "not recorded"}`);
  lines.push(
    `Version: ${item.release_version ?? "not recorded"}`,
    `Sent: ${day(item.created_at)}`,
    `Status: ${FEEDBACK_STATUS[item.status]}`,
    `Issue: ${item.issue_number ? `#${item.issue_number}` : "none yet"}`,
    "",
    "Feedback:",
    item.body,
  );
  const notes = adminNotes.filter((n) => n.body || n.status_change);
  if (notes.length) {
    lines.push("", "Administrator notes:");
    for (const n of notes) {
      const head = `- ${day(n.created_at)}${n.status_change ? `, status changed to ${FEEDBACK_STATUS[n.status_change]}` : ""}`;
      lines.push(n.body ? `${head}: ${n.body}` : head);
    }
  }
  return lines.join("\n");
}
