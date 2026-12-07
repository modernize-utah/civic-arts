// Step 13 (docs/tasks/task-13-annual-reports-criteria.md): words and rules for the Organization profile, shared by
// the server and the browser. No database access, so tests can import it. The database checks every rule again.

import type { RichDoc } from "./rich-text.ts";

// The fixed channel lists (criteria A.4, A.6): CASWJ policy, so changing them is a code change. The keys match
// app.org_channel_keys() and app.org_avoided_channels() in the database.
export const APPROVED_CHANNELS = [
  { key: "band_app", label: "Band App" },
  { key: "google_chat", label: "Google Chat" },
  { key: "caswj_email", label: "CASWJ email" },
  { key: "google_meet", label: "Google Meet" },
  { key: "mailchimp", label: "Mailchimp" },
] as const;
export const AVOIDED_CHANNELS = [
  { key: "facebook_messenger", label: "Facebook Messenger" },
  { key: "personal_email", label: "Personal email" },
] as const;
export const CHANNEL_LABEL: Record<string, string> = Object.fromEntries(
  [...APPROVED_CHANNELS, ...AVOIDED_CHANNELS].map((c) => [c.key, c.label]),
);
export const isAvoided = (key: string) => AVOIDED_CHANNELS.some((c) => c.key === key);
export const OTHER_LIMIT = 100;
export const FOLLOW_UP = "CASWJ will follow up on this channel.";
export const NOT_APPROVED = "Not an approved channel";

// The three written answers, in order (criteria A.4).
export const PROFILE_QUESTIONS = [
  { key: "mission", title: "Mission statement", prompt: "Your organization's mission statement.", hint: "The mission statement approved by your committee." },
  { key: "privacy", title: "Keeping communication private", prompt: "How does your organization keep members' contact details and messages private?", hint: "" },
  { key: "ai", title: "AI use", prompt: "How does your organization use AI tools, if at all? How do you protect member and youth information when you do?", hint: "Do not name youth participants." },
] as const;
export type ProfileField = (typeof PROFILE_QUESTIONS)[number]["key"] | "channels";

// One profile as the report, the board screen and the PDF draw it: app.org_profile_json in the database.
export type ProfileDocument = { id: string; key: string; name: string; version: number; path: string; type: string; size: number; uploaded_at: string };
export type ProfileAnswer = { text: string | null; doc: RichDoc | null };
export type ProfileSnap = {
  mission: ProfileAnswer; privacy: ProfileAnswer; ai: ProfileAnswer;
  channels: string[]; other_channel: string | null; updated_at: string | null;
  documents: ProfileDocument[];
};

// Whether the profile needs CASWJ's follow-up (an avoided channel or Other, criteria A.4).
export const needsFollowUp = (channels: readonly string[], other: string | null | undefined) =>
  channels.some(isAvoided) || Boolean(other && other.trim());

// Documents (criteria A.4, B.2): PDF or Word (DOCX), up to 10 MB.
export const DOC_TYPES: Record<string, string> = {
  "application/pdf": "pdf",
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document": "docx",
};
export const DOC_MAX_BYTES = 10 * 1024 * 1024;
export const DOC_NAME_LIMIT = 80;
export const docTypeOf = (f: { type: string; name: string }) => {
  const t = (f.type || "").toLowerCase();
  if (DOC_TYPES[t]) return t;
  if (/\.pdf$/i.test(f.name)) return "application/pdf";
  if (/\.docx$/i.test(f.name)) return "application/vnd.openxmlformats-officedocument.wordprocessingml.document";
  return t;
};
// A file's first bytes must match its type, so a renamed file is refused (criteria "What could go wrong").
export function signatureMatches(type: string, head: Uint8Array): boolean {
  if (type === "application/pdf") return head.length >= 5 && String.fromCharCode(...head.slice(0, 5)) === "%PDF-";
  if (DOC_TYPES[type] === "docx") return head.length >= 4 && head[0] === 0x50 && head[1] === 0x4b && head[2] === 0x03 && head[3] === 0x04;
  return false;
}
export const docTypeText = (type: string) => (DOC_TYPES[type] === "docx" ? "Word" : "PDF");
export const sizeText = (bytes: number) => (bytes >= 1024 * 1024 ? `${(bytes / (1024 * 1024)).toFixed(1)} MB` : `${Math.max(1, Math.round(bytes / 1024))} KB`);

export const DOC_PROBLEMS: Record<string, string> = {
  view_as_read_only: "Not saved. You are viewing the portal as someone else, read only.",
  document_type: "Not added. Use a PDF or a Word (DOCX) file.",
  document_size: "Not added. Each document can be up to 10 MB.",
  document_name: "Not added. Give the document a short name (up to 80 characters).",
  document_missing_file: "Not added. The upload did not finish. Try again.",
  document_conflict: "Not saved. Someone else changed this document first. Reload the page.",
  profile_locked: "Not saved. The Organization section of an open annual report is approved and locked. Unlock it first.",
  not_allowed: "Not allowed.",
  failed: "Something went wrong. Try again.",
};
export function docProblem(message: string | undefined): string {
  const key = Object.keys(DOC_PROBLEMS).find((k) => message?.includes(k));
  if (key) return key;
  if (message && /42501|permission denied|row-level security|Unauthorized|403/.test(message)) return "not_allowed";
  return "failed";
}

// Finance forms (criteria C.2): a Google Form shown inside the report needs embedded=true.
export const FORM_URL = /^https:\/\/docs\.google\.com\/forms\/\S+$/;
export function embedUrl(url: string): string {
  try {
    const u = new URL(url);
    u.searchParams.set("embedded", "true");
    return u.toString();
  } catch {
    return url;
  }
}
