// Email reminders Part 2 (docs/tasks/task-email-reminders-criteria.md, criteria 26 to 28): how My reminders
// describes each personal reminder. Plain helpers with no database access, so tests can check the wording.
import { longDate } from "@mc/portal-core/reminders/email";

export type Frequency = "once" | "daily" | "weekly";
export type PersonalKind = "checkin" | "annual" | "onboarding" | "action";
export type PersonalStatus = "active" | "paused" | "sent" | "done" | "missed";

export const MAX_ACTIVE = 20;
export const NOTE_MAX = 200;
export const NOTE_HINT = "Do not put youth names in notes.";

export const KIND_LABELS: Record<PersonalKind, string> = {
  checkin: "Monthly check-ins",
  annual: "Annual report sections",
  onboarding: "Onboarding items",
  action: "Your board action items",
};

export const FREQUENCY_LABELS: Record<Frequency, string> = {
  once: "Once, on the date",
  daily: "Every day from the date",
  weekly: "Every week on that weekday",
};

export const STATUS_TEXT: Record<PersonalStatus, { label: string; tone: "good" | "warn" | "muted" | "bad"; detail: string }> = {
  active: { label: "Active", tone: "good", detail: "Emails go out on schedule." },
  paused: { label: "Paused", tone: "warn", detail: "You cannot see this item right now. It starts again by itself if that changes." },
  sent: { label: "Sent", tone: "muted", detail: "This one-time reminder has gone out." },
  done: { label: "Done", tone: "muted", detail: "The item is done, so nothing more is sent." },
  missed: { label: "Missed", tone: "muted", detail: "Emails were not going out within 7 days of the date, so it was not sent." },
};

// "Once, on Wednesday, January 13, 2027", "Every day from …", "Every Wednesday from …".
export function whenText(frequency: Frequency, startOn: string): string {
  const date = longDate(startOn);
  if (frequency === "once") return `Once, on ${date}`;
  if (frequency === "daily") return `Every day from ${date}`;
  return `Every ${date.split(",")[0]} from ${date}`;
}
