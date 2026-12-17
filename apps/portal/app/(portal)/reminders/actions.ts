"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { callProcedure, currentActorId, ProcedureError } from "@/lib/data/client";
import { errorCode } from "@mc/portal-core/admin/messages";
import { sendReminder } from "@mc/portal-core/reminders/send";
import { adminPath } from "@/lib/origins";
import type { ReminderLine, ReminderType } from "@mc/portal-core/reminders/email";
import { UUID } from "@mc/portal-core/validation";

// Email reminders Part 1 (docs/tasks/task-email-reminders-criteria.md). Administrators only; every function below
// is refused by the database for anyone else. Sending happens here, after the database has logged each line.

const str = (f: FormData, k: string) => String(f.get(k) ?? "").trim();
const TYPES: ReminderType[] = ["checkin", "annual", "onboarding", "weekly"];

function asPgError(error: unknown): Parameters<typeof errorCode>[0] {
  if (error instanceof ProcedureError) return error;
  if (error instanceof Error) return { message: error.message };
  return { message: "failed" };
}

function code(error: Parameters<typeof errorCode>[0]): string {
  const text = `${error?.message ?? ""}`;
  if (/bad_email/.test(text)) return "reminder-bad-email";
  if (/bad_value/.test(text)) return "invalid";
  if (/note_too_long/.test(text)) return "reminder-note-long";
  if (/not_failed/.test(text)) return "reminder-not-failed";
  if (/already_retried/.test(text)) return "reminder-already-retried";
  if (/not_recipient/.test(text)) return "reminder-not-recipient";
  if (/paused/.test(text)) return "reminder-paused";
  if (/too_many_tests/.test(text)) return "reminder-too-many-tests";
  if (/reminder_gone/.test(text)) return "reminder-gone";
  if (/not_found/.test(text)) return "reminder-not-found";
  return errorCode(error);
}

const intIn = (v: string, lo: number, hi: number) => {
  const n = Number(v);
  return Number.isInteger(n) && n >= lo && n <= hi ? n : null;
};

export async function saveReminderSettings(formData: FormData) {
  const back = (m: string): never => redirect(`/reminders/settings?msg=${m}`);
  const before = intIn(str(formData, "checkin_days_before"), 0, 30);
  const after = intIn(str(formData, "checkin_days_after"), 0, 30);
  const day = intIn(str(formData, "weekly_day"), 0, 6);
  const expected = intIn(str(formData, "expected"), 1, 2 ** 31 - 1);
  if (before === null || after === null || day === null || expected === null) back("invalid");
  const values: Record<string, unknown> = {
    emails_on: str(formData, "emails_on") === "on",
    checkin_on: formData.get("checkin_on") === "on",
    annual_on: formData.get("annual_on") === "on",
    onboarding_on: formData.get("onboarding_on") === "on",
    weekly_on: formData.get("weekly_on") === "on",
    personal_on: formData.get("personal_on") === "on",
    checkin_days_before: before,
    checkin_due_today: formData.get("checkin_due_today") === "on",
    checkin_days_after: after,
    weekly_day: day,
  };
  if (formData.has("dev_test_list")) {
    values.dev_test_list = str(formData, "dev_test_list").split(/[\s,;]+/).filter(Boolean);
  }
  try {
    await callProcedure(await currentActorId(), "save_reminder_settings", { p_values: values, p_expected: expected });
    back("reminder-settings-saved");
  } catch (error) {
    back(code(asPgError(error)));
  }
}

// Ticks for one role (check-in, annual report, weekly summary) or for the onboarding positions.
export async function saveReminderTicks(formData: FormData) {
  const role = str(formData, "role_id");
  const back = role ? adminPath(`/roles/${role}`) : "/reminders/settings";
  const go = (m: string): never => redirect(`${back}?msg=${m}#reminders`);
  const actorId = await currentActorId();
  if (role) {
    if (!UUID.test(role)) go("invalid");
    const wanted = new Set(formData.getAll("types").map(String));
    const offered = str(formData, "scope") === "ao" ? (["checkin", "annual"] as const) : (["weekly"] as const);
    for (const t of offered) {
      try {
        await callProcedure(actorId, "set_reminder_tick", { p_type: t, p_role: role, p_position: null, p_on: wanted.has(t) });
      } catch (error) {
        go(code(asPgError(error)));
      }
    }
  } else {
    const all = formData.getAll("all_positions").map(String).filter((p) => UUID.test(p));
    const wanted = new Set(formData.getAll("positions").map(String));
    for (const p of all) {
      try {
        await callProcedure(actorId, "set_reminder_tick", { p_type: "onboarding", p_role: null, p_position: p, p_on: wanted.has(p) });
      } catch (error) {
        go(code(asPgError(error)));
      }
    }
  }
  go("reminder-ticks-saved");
}

// A new run key, shown once on the settings page to paste into Vercel as CRON_SECRET.
export async function newRunKey(): Promise<{ key?: string; error?: string }> {
  try {
    const data = await callProcedure(await currentActorId(), "new_reminder_run_key");
    revalidatePath("/reminders/settings");
    return { key: String(data) };
  } catch (error) {
    revalidatePath("/reminders/settings");
    return { error: code(asPgError(error)) };
  }
}

type Recipient = { log_id: string | null; status: string; name: string; email: string };
type Prepared = { details: ReminderLine["details"]; note: string | null; sender: string; recipients: Recipient[] };

// Criterion 11: send after the preview. Each recipient's line is logged by the database first, then sent here,
// then the result is recorded. Lines the database skipped (paused, type off, dev) or refused (already sent today)
// are not sent.
export async function sendAdminReminder(formData: FormData) {
  const type = str(formData, "type") as ReminderType;
  const ref = str(formData, "ref");
  const note = str(formData, "note");
  if (!TYPES.includes(type) || type === "weekly" || note.length > 500) redirect("/reminders?msg=invalid");
  let parsed: unknown;
  try {
    parsed = JSON.parse(ref);
  } catch {
    redirect("/reminders?msg=invalid");
  }
  const actorId = await currentActorId();
  let prepared: Prepared;
  try {
    prepared = (await callProcedure(actorId, "admin_reminder", { p_type: type, p_ref: parsed, p_note: note || null, p_send: true })) as Prepared;
  } catch (error) {
    redirect(`/reminders/send?type=${type}&ref=${encodeURIComponent(ref)}&msg=${code(asPgError(error))}`);
  }
  let sent = 0;
  let failed = 0;
  for (const r of prepared.recipients) {
    if (r.status !== "pending" || !r.log_id) continue;
    const result = await sendReminder({
      log_id: r.log_id, name: r.name, email: r.email, reminder_type: type, step: "admin",
      details: prepared.details, note: prepared.note, sender: prepared.sender,
    });
    if (result.ok) sent++;
    else failed++;
    await callProcedure(actorId, "finish_reminder", { p_id: r.log_id, p_ok: result.ok, p_reason: result.ok ? null : result.reason }).catch(() => null);
  }
  const skipped = prepared.recipients.length - sent - failed;
  redirect(`/reminders?msg=${failed ? "reminder-some-failed" : sent ? "reminder-sent" : "reminder-none-sent"}&sent=${sent}&failed=${failed}&skipped=${skipped}`);
}

// Criterion 16: retry a failed line once.
export async function retryReminder(formData: FormData) {
  const id = str(formData, "id");
  if (!UUID.test(id)) redirect("/reminders?msg=invalid");
  const actorId = await currentActorId();
  let line: ReminderLine & { status: string };
  try {
    line = (await callProcedure(actorId, "retry_reminder", { p_id: id })) as ReminderLine & { status: string };
  } catch (error) {
    redirect(`/reminders?msg=${code(asPgError(error))}`);
  }
  if (line.status !== "pending") redirect("/reminders?msg=reminder-retry-skipped");
  const result = await sendReminder(line);
  await callProcedure(actorId, "finish_reminder", { p_id: line.log_id, p_ok: result.ok, p_reason: result.ok ? null : result.reason }).catch(() => null);
  redirect(`/reminders?msg=${result.ok ? "reminder-retried" : "reminder-retry-failed"}`);
}

// Send the signed-in administrator a test email (Dillon 2026-11-16): the weekly summary as it looks today. Logged,
// follows the dev test list, and works while reminder emails are Paused.
export async function sendTestEmail() {
  const actorId = await currentActorId();
  let line: ReminderLine & { status: string };
  try {
    line = (await callProcedure(actorId, "reminder_test_send")) as ReminderLine & { status: string };
  } catch (error) {
    redirect(`/reminders/settings?msg=${code(asPgError(error))}`);
  }
  if (line.status !== "pending") redirect("/reminders?msg=reminder-test-skipped");
  const result = await sendReminder(line);
  await callProcedure(actorId, "finish_reminder", { p_id: line.log_id, p_ok: result.ok, p_reason: result.ok ? null : result.reason }).catch(() => null);
  redirect(`/reminders?msg=${result.ok ? "reminder-test-sent" : "reminder-test-failed"}`);
}
