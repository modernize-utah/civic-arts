// Email reminders Part 1 (criteria 1 and 2): the settings fields and their history as plain sentences.
// No database access, so tests can check the wording.

export type ReminderSettings = {
  emails_on: boolean;
  checkin_on: boolean;
  annual_on: boolean;
  onboarding_on: boolean;
  weekly_on: boolean;
  personal_on: boolean;
  checkin_days_before: number;
  checkin_due_today: boolean;
  checkin_days_after: number;
  weekly_day: number;
  dev_test_list: string[];
  run_key_set_at: string | null;
  run_key_set_by: string | null;
  row_version: number;
  updated_by: string | null;
  updated_at: string;
};

export const WEEKDAYS = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];

// The daily run's time (vercel.json "0 12 * * *", 12:00 UTC). Vercel's free plan starts it within that hour.
export const RUN_TIME_TEXT =
  "The daily run starts between 5:00 and 6:00 a.m. Utah time in winter, and between 6:00 and 7:00 a.m. in summer (daylight saving). It is set in the hosting settings, not here.";

const FIELDS: Record<string, (v: unknown) => string> = {
  emails_on: (v) => `reminder emails ${v ? "On" : "Paused"}`,
  checkin_on: (v) => `check-in reminders ${v ? "on" : "off"}`,
  annual_on: (v) => `annual report reminders ${v ? "on" : "off"}`,
  onboarding_on: (v) => `onboarding reminders ${v ? "on" : "off"}`,
  weekly_on: (v) => `weekly summary ${v ? "on" : "off"}`,
  personal_on: (v) => `personal reminders ${v ? "on" : "off"}`,
  checkin_days_before: (v) => (Number(v) ? `first check-in email ${v} days before` : "no early check-in email"),
  checkin_due_today: (v) => `"due today" email ${v ? "on" : "off"}`,
  checkin_days_after: (v) => (Number(v) ? `overdue email ${v} days after` : "no overdue email"),
  weekly_day: (v) => `weekly summary on ${WEEKDAYS[Number(v)] ?? "?"}`,
  dev_test_list: (v) => `dev test list: ${Array.isArray(v) && v.length ? v.join(", ") : "empty"}`,
  run_key_set_at: () => "a new scheduled run key made",
};

export type AuditRow = {
  occurred_at: string;
  action: "insert" | "update" | "delete";
  table_name: string;
  before: Record<string, unknown> | null;
  after: Record<string, unknown> | null;
  actor_name: string | null;
};

const TYPE_NAMES: Record<string, string> = {
  checkin: "monthly check-in", annual: "annual report", onboarding: "onboarding", weekly: "weekly summary",
};

// One sentence per change, or null for a change that has nothing to say (the starting row).
export function historySentence(row: AuditRow, names: Record<string, string>): string | null {
  const who = row.actor_name ?? "An administrator";
  if (row.table_name === "reminder_settings") {
    if (row.action !== "update" || !row.before || !row.after) return null;
    const changes = Object.keys(FIELDS)
      .filter((k) => JSON.stringify(row.before![k]) !== JSON.stringify(row.after![k]))
      .map((k) => FIELDS[k](row.after![k]));
    return changes.length ? `${who} set ${changes.join("; ")}.` : null;
  }
  if (row.table_name === "reminder_ticks") {
    const t = row.after ?? row.before;
    if (!t) return null;
    const target = names[String(t.role_id ?? t.position_id)] ?? "a role";
    const type = TYPE_NAMES[String(t.reminder_type)] ?? "reminder";
    return row.action === "insert"
      ? `${who} ticked ${type} emails for ${target}.`
      : row.action === "delete" ? `${who} unticked ${type} emails for ${target}.` : null;
  }
  return null;
}
