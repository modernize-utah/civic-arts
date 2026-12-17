import { randomBytes } from "node:crypto";
import { getDb } from "@mc/db";
import type { Actor, Handler, Row } from "./procedure-context";
import { ProcedureError, blank, context, requireAdmin, requireTenant, today } from "./procedure-context";

async function settings(actor: Actor) {
  const tenantId = requireTenant(actor);
  const current = await actor.db.orm.portal.ReminderSetting.where((row) => row.tenantId.eq(tenantId)).first();
  if (current) return current;
  return actor.db.orm.portal.ReminderSetting.create({ tenantId, updatedById: actor.actorId });
}

async function saveReminderSettings(actorId: string | null, args: Row) {
  const actor = await context(actorId);
  requireAdmin(actor);
  const current = await settings(actor);
  const expected = Number(args.p_expected);
  if (expected !== current.rowVersion) throw new ProcedureError("conflict");
  const values = (args.p_values ?? {}) as Row;
  const list = Array.isArray(values.dev_test_list) ? values.dev_test_list.map(String) : current.devTestList;
  for (const email of list) if (!email.includes("@")) throw new ProcedureError("bad_email");
  await actor.db.orm.portal.ReminderSetting.where((row) => row.id.eq(current.id)).update({
    emailsOn: Boolean(values.emails_on),
    annualOn: values.annual_on == null ? current.annualOn : Boolean(values.annual_on),
    onboardingOn: values.onboarding_on == null ? current.onboardingOn : Boolean(values.onboarding_on),
    weeklyOn: values.weekly_on == null ? current.weeklyOn : Boolean(values.weekly_on),
    weeklyDay: Number.isInteger(values.weekly_day) ? Number(values.weekly_day) : current.weeklyDay,
    personalOn: values.personal_on == null ? current.personalOn : Boolean(values.personal_on),
    devTestList: list,
    rowVersion: current.rowVersion + 1,
    updatedById: actor.actorId,
  });
  const extra = await actor.db.orm.portal.AppSetting.where((row) => row.key.eq("reminder-extra")).first();
  const payload = JSON.stringify(values);
  if (extra) await actor.db.orm.portal.AppSetting.where((row) => row.key.eq("reminder-extra")).update({ value: payload });
  else await actor.db.orm.portal.AppSetting.create({ key: "reminder-extra", value: payload });
  return current.rowVersion + 1;
}

async function setReminderTick(actorId: string | null, args: Row) {
  const actor = await context(actorId);
  requireAdmin(actor);
  const tenantId = requireTenant(actor);
  const type = String(args.p_type ?? "");
  const roleId = args.p_role ? String(args.p_role) : null;
  const positionId = args.p_position ? String(args.p_position) : null;
  const ticks = (await actor.db.orm.portal.ReminderTick.where((row) => row.tenantId.eq(tenantId)).all()).filter(
    (row) => row.reminderType === type && row.roleId === roleId && row.positionId === positionId,
  );
  if (!args.p_on) {
    for (const tick of ticks) await actor.db.orm.portal.ReminderTick.where((row) => row.id.eq(tick.id)).delete();
    return null;
  }
  if (ticks.length) return ticks[0].id;
  const tick = await actor.db.orm.portal.ReminderTick.create({
    tenantId,
    reminderType: type,
    roleId,
    positionId,
    createdById: actor.actorId,
  });
  return tick.id;
}

async function newReminderRunKey(actorId: string | null) {
  const actor = await context(actorId);
  requireAdmin(actor);
  const current = await settings(actor);
  const key = randomBytes(24).toString("base64url");
  await actor.db.orm.portal.ReminderSetting.where((row) => row.id.eq(current.id)).update({
    runKeySetAt: new Date(),
    runKeySetById: actor.actorId,
  });
  const existing = await actor.db.orm.portal.AppSetting.where((row) => row.key.eq("reminder-run-key")).first();
  if (existing) await actor.db.orm.portal.AppSetting.where((row) => row.key.eq("reminder-run-key")).update({ value: key });
  else await actor.db.orm.portal.AppSetting.create({ key: "reminder-run-key", value: key });
  return key;
}

async function logLine(actor: Actor, type: string, email: string, userId: string, note: string | null) {
  return actor.db.orm.portal.ReminderLog.create({
    tenantId: requireTenant(actor),
    userId,
    email,
    reminderType: type,
    itemKey: type,
    step: "admin",
    note,
    sentById: actor.actorId,
    sentOn: today(),
    status: "pending",
  });
}

async function adminReminder(actorId: string | null, args: Row) {
  const actor = await context(actorId);
  requireAdmin(actor);
  const current = await settings(actor);
  const note = blank(args.p_note);
  if (note && note.length > 500) throw new ProcedureError("note_too_long");
  const type = String(args.p_type ?? "");
  const user = await actor.db.orm.auth.User.where((row) => row.id.eq(actor.actorId)).first();
  const status = current.emailsOn ? "pending" : "paused";
  const line = status === "pending" ? await logLine(actor, type, String(user?.email ?? ""), actor.actorId, note) : null;
  if (status === "paused" && args.p_send) throw new ProcedureError("paused");
  return {
    details: args.p_ref ?? {},
    note,
    sender: user?.name ?? "",
    recipients: [{ log_id: line?.id ?? null, status, name: user?.name ?? "", email: String(user?.email ?? "") }],
  };
}

async function finishReminder(actorId: string | null, args: Row) {
  const actor = await context(actorId);
  const line = await actor.db.orm.portal.ReminderLog.where((row) => row.id.eq(String(args.p_id ?? ""))).first();
  if (!line || line.tenantId !== actor.tenantId) throw new ProcedureError("not_found");
  await actor.db.orm.portal.ReminderLog.where((row) => row.id.eq(line.id)).update({
    status: args.p_ok ? "sent" : "failed",
    reason: blank(args.p_reason),
    finishedAt: new Date(),
  });
  return null;
}

async function retryReminder(actorId: string | null, args: Row) {
  const actor = await context(actorId);
  requireAdmin(actor);
  const line = await actor.db.orm.portal.ReminderLog.where((row) => row.id.eq(String(args.p_id ?? ""))).first();
  if (!line || line.tenantId !== actor.tenantId) throw new ProcedureError("not_found");
  if (line.status !== "failed") throw new ProcedureError("not_failed");
  if (line.retryOfId) throw new ProcedureError("already_retried");
  const retry = await actor.db.orm.portal.ReminderLog.create({
    tenantId: line.tenantId,
    userId: line.userId,
    email: line.email,
    organizationId: line.organizationId,
    reminderType: line.reminderType,
    itemKey: line.itemKey,
    step: line.step,
    note: line.note,
    sentById: actor.actorId,
    sentOn: today(),
    status: "pending",
    retryOfId: line.id,
  });
  const user = await actor.db.orm.auth.User.where((row) => row.id.eq(line.userId)).first();
  return {
    log_id: retry.id,
    status: "pending",
    name: user?.name ?? "",
    email: String(line.email),
    reminder_type: line.reminderType,
    step: line.step,
    details: {},
    note: line.note,
    sender: "",
  };
}

async function reminderTestSend(actorId: string | null) {
  const actor = await context(actorId);
  requireAdmin(actor);
  const user = await actor.db.orm.auth.User.where((row) => row.id.eq(actor.actorId)).first();
  const line = await logLine(actor, "weekly", String(user?.email ?? ""), actor.actorId, "test");
  return {
    log_id: line.id,
    status: "pending",
    name: user?.name ?? "",
    email: String(user?.email ?? ""),
    reminder_type: "weekly",
    step: "test",
    details: {},
    note: "test",
    sender: user?.name ?? "",
  };
}

async function reminderRunClaim(actorId: string | null, args: Row) {
  const actor = await context(actorId).catch(() => null);
  const db = actor?.db ?? getDb();
  const key = await db.orm.portal.AppSetting.where((row) => row.key.eq("reminder-run-key")).first();
  if (!key || key.value !== String(args.p_key ?? "")) throw new ProcedureError("not_allowed", "42501");
  const lines = actor?.tenantId
    ? await db.orm.portal.ReminderLog.where((row) => row.tenantId.eq(actor.tenantId!)).all()
    : await db.orm.portal.ReminderLog.all();
  return lines
    .filter((row) => row.status === "pending")
    .map((row) => ({
      log_id: row.id,
      email: row.email,
      reminder_type: row.reminderType,
      name: "",
      step: row.step,
      details: row.details ?? {},
      note: row.note,
    }));
}

async function reminderRunFinish(actorId: string | null, args: Row) {
  const actor = await context(actorId).catch(() => null);
  if (actor) return finishReminder(actorId, args);
  const db = getDb();
  const key = await db.orm.portal.AppSetting.where((row) => row.key.eq("reminder-run-key")).first();
  if (!key || key.value !== String(args.p_key ?? "")) throw new ProcedureError("not_allowed", "42501");
  const line = await db.orm.portal.ReminderLog.where((row) => row.id.eq(String(args.p_id ?? ""))).first();
  if (!line) throw new ProcedureError("not_found");
  await db.orm.portal.ReminderLog.where((row) => row.id.eq(line.id)).update({
    status: args.p_ok ? "sent" : "failed",
    reason: blank(args.p_reason),
    finishedAt: new Date(),
  });
  return null;
}

async function addPersonalReminder(actorId: string | null, args: Row) {
  const actor = await context(actorId);
  const tenantId = requireTenant(actor);
  const reminder = await actor.db.orm.portal.PersonalReminder.create({
    tenantId,
    userId: actor.actorId,
    kind: String(args.p_kind ?? "note"),
    ref: (args.p_ref ?? {}) as never,
    itemKey: String(args.p_item_key ?? randomBytes(6).toString("hex")),
    details: (args.p_details ?? {}) as never,
    startOn: String(args.p_start_on ?? today()),
    frequency: String(args.p_frequency ?? "weekly"),
    note: blank(args.p_note),
  });
  return reminder.id;
}

async function changePersonalReminder(actorId: string | null, args: Row) {
  const actor = await context(actorId);
  const reminder = await actor.db.orm.portal.PersonalReminder.where((row) => row.id.eq(String(args.p_id ?? ""))).first();
  if (!reminder || reminder.userId !== actor.actorId) throw new ProcedureError("not_found");
  const saved = await actor.db.orm.portal.PersonalReminder.where((row) => row.id.eq(reminder.id)).update({
    frequency: args.p_frequency ? String(args.p_frequency) : reminder.frequency,
    note: args.p_note === undefined ? reminder.note : blank(args.p_note),
    rowVersion: reminder.rowVersion + 1,
  });
  return saved?.id ?? reminder.id;
}

async function removePersonalReminder(actorId: string | null, args: Row) {
  const actor = await context(actorId);
  const reminder = await actor.db.orm.portal.PersonalReminder.where((row) => row.id.eq(String(args.p_id ?? ""))).first();
  if (!reminder || reminder.userId !== actor.actorId) throw new ProcedureError("not_found");
  await actor.db.orm.portal.PersonalReminder.where((row) => row.id.eq(reminder.id)).update({ status: "ended", endedAt: new Date() });
  return null;
}

async function myPersonalReminders(actorId: string | null) {
  const actor = await context(actorId);
  const rows = await actor.db.orm.portal.PersonalReminder.where((row) => row.userId.eq(actor.actorId)).all();
  return rows.filter((row) => row.status === "active" && !row.endedAt);
}

async function personalRemindersOn(actorId: string | null) {
  const actor = await context(actorId);
  const current = await settings(actor);
  return current.personalOn;
}

export const reminderHandlers: Record<string, Handler> = {
  save_reminder_settings: saveReminderSettings,
  set_reminder_tick: setReminderTick,
  new_reminder_run_key: newReminderRunKey,
  admin_reminder: adminReminder,
  finish_reminder: finishReminder,
  retry_reminder: retryReminder,
  reminder_test_send: reminderTestSend,
  reminder_run_claim: reminderRunClaim,
  reminder_run_finish: reminderRunFinish,
  add_personal_reminder: addPersonalReminder,
  change_personal_reminder: changePersonalReminder,
  remove_personal_reminder: removePersonalReminder,
  my_personal_reminders: myPersonalReminders,
  personal_reminders_on: personalRemindersOn,
  my_reminder_items: async (actorId) => myPersonalReminders(actorId),
};
