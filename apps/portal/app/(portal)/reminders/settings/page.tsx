import Link from "next/link";
import { checkClass, fieldClass, fieldsetFieldClass, formActionsClass, formClass, formGridClass, hintClass, sectionClass, checkInputClass, inputClass, selectClass, textareaClass, cellSubClass } from "@mc/portal-core/ui-classes";
import { redirect } from "next/navigation";
import { Breadcrumb } from "@mc/portal-core/components/Breadcrumb";
import { Notice } from "@mc/portal-core/components/Notice";
import { SubmitButton } from "@mc/portal-core/components/SubmitButton";
import { getAccess } from "@/lib/data/client";
import { getDb } from "@mc/db";
import { utahDateTime } from "@mc/portal-core/annual/format";
import { isProduction } from "@/lib/release";
import { RUN_TIME_TEXT, WEEKDAYS, historySentence, type AuditRow, type ReminderSettings } from "@/lib/reminders/settings";
import { saveReminderSettings, saveReminderTicks, sendTestEmail } from "../actions";
import { RunKey } from "./RunKey";
import { adminPath } from "@/lib/origins";

export const metadata = { title: "Reminder settings" };

function asIso(value: Date | string | null | undefined) {
  if (value == null) return null;
  return value instanceof Date ? value.toISOString() : String(value);
}

// Email reminders Part 1 (criteria 1 to 5): portal-wide switches, check-in timing, the weekly summary day, the
// onboarding positions, the dev test list and the scheduled run key. Administrators only (enforced in the database).
export default async function ReminderSettingsPage({ searchParams }: { searchParams: Promise<{ msg?: string }> }) {
  const { msg } = await searchParams;
  const access = await getAccess();
  if (!access?.is_admin) redirect("/reminders?msg=not-allowed");
  const db = getDb();
  const [settingsRow, tickRows, positionRows, roleRows, historyRaw, extra] = await Promise.all([
    db.orm.portal.ReminderSetting.all().then((rows) => rows[0] ?? null),
    db.orm.portal.ReminderTick.all(),
    db.orm.portal.Position.where((row) => row.active.eq(true)).all(),
    db.orm.platform.Role.all(),
    db.orm.platform.AuditEvent.all(),
    db.orm.portal.AppSetting.where((row) => row.key.eq("reminder-extra")).first(),
  ]);
  if (!settingsRow) {
    return (<><h1>Reminder settings</h1><Notice msg="failed" /></>);
  }
  const extraValues = (() => {
    try {
      return extra?.value ? (JSON.parse(String(extra.value)) as Record<string, unknown>) : {};
    } catch {
      return {};
    }
  })();
  const s: ReminderSettings & { id: string } = {
    id: settingsRow.id,
    emails_on: settingsRow.emailsOn,
    checkin_on: Boolean(extraValues.checkin_on ?? false),
    annual_on: settingsRow.annualOn,
    onboarding_on: settingsRow.onboardingOn,
    weekly_on: settingsRow.weeklyOn,
    personal_on: settingsRow.personalOn,
    checkin_days_before: Number(extraValues.checkin_days_before ?? 0),
    checkin_due_today: Boolean(extraValues.checkin_due_today ?? false),
    checkin_days_after: Number(extraValues.checkin_days_after ?? 0),
    weekly_day: settingsRow.weeklyDay,
    dev_test_list: [...settingsRow.devTestList],
    run_key_set_at: asIso(settingsRow.runKeySetAt),
    run_key_set_by: settingsRow.runKeySetById,
    row_version: settingsRow.rowVersion,
    updated_by: settingsRow.updatedById,
    updated_at: asIso(settingsRow.updatedAt) ?? "",
  };
  const ticks = tickRows.map((t) => ({
    reminder_type: t.reminderType,
    role_id: t.roleId,
    position_id: t.positionId,
  }));
  const positions = [...positionRows]
    .filter((p) => p.seesOnboarding)
    .sort((a, b) => a.name.localeCompare(b.name))
    .map((p) => ({ id: p.id, name: p.name }));
  const roles = roleRows.map((r) => ({ id: r.id, name: r.name }));
  const historyRows: (AuditRow & { actor_person_id: string | null; occurred_at: string })[] = [...historyRaw]
    .filter((h) => h.tableName === "reminder_settings" || h.tableName === "reminder_ticks" || h.tableName === "reminder_setting" || h.tableName === "reminder_tick")
    .sort((a, b) => asIso(b.occurredAt)!.localeCompare(asIso(a.occurredAt)!))
    .slice(0, 40)
    .map((h) => ({
      occurred_at: asIso(h.occurredAt)!,
      action: h.action as AuditRow["action"],
      table_name: h.tableName === "reminder_setting" ? "reminder_settings" : h.tableName === "reminder_tick" ? "reminder_ticks" : (h.tableName as AuditRow["table_name"]),
      before: (h.before as Record<string, unknown> | null) ?? null,
      after: (h.after as Record<string, unknown> | null) ?? null,
      actor_name: null,
      actor_person_id: h.actorUserId,
    }));
  const tickedPositions = new Set(ticks.filter((t) => t.reminder_type === "onboarding").map((t) => t.position_id));
  const roleNames: Record<string, string> = Object.fromEntries(roles.map((r) => [r.id, r.name]));
  const posNames: Record<string, string> = Object.fromEntries(positions.map((p) => [p.id, p.name]));
  const tickedRoles = (type: string) => ticks.filter((t) => t.reminder_type === type && t.role_id).map((t) => roleNames[t.role_id!] ?? "a role");

  const actorIds = [...new Set([...historyRows.map((h) => h.actor_person_id), s.updated_by, s.run_key_set_by].filter((x): x is string => Boolean(x)))];
  const profiles = actorIds.length
    ? await Promise.all(actorIds.map((id) => db.orm.platform.UserProfile.where((row) => row.userId.eq(id)).first()))
    : [];
  const people: Record<string, string> = Object.fromEntries(
    profiles
      .filter((p): p is NonNullable<typeof p> => Boolean(p?.displayName))
      .map((p) => [p.userId, p.displayName as string]),
  );
  const history = historyRows
    .map((h) => ({ at: h.occurred_at, text: historySentence({ ...h, actor_name: people[h.actor_person_id ?? ""] ?? null }, { ...roleNames, ...posNames }) }))
    .filter((h): h is { at: string; text: string } => Boolean(h.text));

  return (
    <>
      <Breadcrumb items={[{ href: "/reminders", label: "Reminders" }, { label: "Reminder settings" }]} />
      <h1>Reminder settings</h1>
      <p data-ui="hint" className={hintClass}>
        Who gets which reminder is set on each role&apos;s page (<Link href={adminPath("/roles")}>Roles</Link>), and here for onboarding.
        {s.updated_by && <> Last changed by {people[s.updated_by] ?? "an administrator"}, {utahDateTime(s.updated_at)}.</>}
      </p>
      <Notice msg={msg} />

      <form action={saveReminderSettings} data-ui="form form-grid" className={formGridClass}>
        <input type="hidden" name="expected" value={s.row_version} />
        <fieldset data-ui="field" className={fieldsetFieldClass}>
          <legend>Reminder emails for everyone</legend>
          <div data-ui="check" className={checkClass}>
            <input id="emails_on_on" type="radio" name="emails_on" value="on" defaultChecked={s.emails_on} className={checkInputClass} />
            <label htmlFor="emails_on_on">On</label>
          </div>
          <div data-ui="check" className={checkClass}>
            <input id="emails_on_off" type="radio" name="emails_on" value="off" defaultChecked={!s.emails_on} className={checkInputClass} />
            <label htmlFor="emails_on_off">Paused (nothing is sent)</label>
          </div>
          {isProduction ? null : <p data-ui="hint" className={hintClass}>Dev only emails the addresses on the test list below, whatever this says.</p>}
        </fieldset>

        <fieldset data-ui="field" className={fieldsetFieldClass}>
          <legend>Reminder types</legend>
          {([
            ["checkin_on", "Monthly check-in (automatic, and sent by an administrator)", s.checkin_on, tickedRoles("checkin")],
            ["annual_on", "Annual report section (sent by an administrator)", s.annual_on, tickedRoles("annual")],
            ["onboarding_on", "Onboarding item (sent by an administrator)", s.onboarding_on, positions.filter((p) => tickedPositions.has(p.id)).map((p) => p.name)],
            ["weekly_on", "Weekly administrator summary (automatic)", s.weekly_on, tickedRoles("weekly")],
            ["personal_on", "Personal reminders (each person sets their own on My reminders)", s.personal_on, ["the person who set each one"]],
          ] as const).map(([key, label, on, who]) => (
            <div data-ui="check" className={checkClass} key={key}>
              <input id={key} type="checkbox" name={key} defaultChecked={on} className={checkInputClass} />
              <label htmlFor={key}>
                {label}
                <span className={cellSubClass}> Goes to: {who.length ? who.join(", ") : "nobody yet (nothing ticked)"}</span>
              </label>
            </div>
          ))}
        </fieldset>

        <fieldset data-ui="field" className={fieldsetFieldClass}>
          <legend>Monthly check-in timing</legend>
          <div data-ui="field" className={fieldClass}>
            <label htmlFor="checkin_days_before">First email, days before the due date (0 for none)</label>
            <input id="checkin_days_before" name="checkin_days_before" type="number" min={0} max={30} required defaultValue={s.checkin_days_before} inputMode="numeric" className={inputClass} />
          </div>
          <div data-ui="check" className={checkClass}>
            <input id="checkin_due_today" type="checkbox" name="checkin_due_today" defaultChecked={s.checkin_due_today} className={checkInputClass} />
            <label htmlFor="checkin_due_today">Send a &quot;due today&quot; email on the due date</label>
          </div>
          <div data-ui="field" className={fieldClass}>
            <label htmlFor="checkin_days_after">One overdue email, days after the due date (0 for none)</label>
            <input id="checkin_days_after" name="checkin_days_after" type="number" min={0} max={30} required defaultValue={s.checkin_days_after} inputMode="numeric" className={inputClass} />
          </div>
          <p data-ui="hint" className={hintClass}>A change applies from the next daily run. An email already sent for a month and step is never sent again.</p>
        </fieldset>

        <div data-ui="field" className={fieldClass}>
          <label htmlFor="weekly_day">Weekly summary day</label>
          <select id="weekly_day" name="weekly_day" defaultValue={s.weekly_day} className={selectClass}>
            {WEEKDAYS.map((d, i) => <option key={d} value={i}>{d}</option>)}
          </select>
        </div>

        {!isProduction && (
          <div data-ui="field" className={fieldClass}>
            <label htmlFor="dev_test_list">Dev test list (the only addresses dev may email; one per line)</label>
            <textarea id="dev_test_list" name="dev_test_list" rows={3} defaultValue={s.dev_test_list.join("\n")} className={textareaClass} />
          </div>
        )}

        <p data-ui="hint" className={hintClass}>{RUN_TIME_TEXT}</p>
        <div data-ui="form-actions" className={formActionsClass}>
          <SubmitButton label="Save settings" pendingLabel="Saving…" />
        </div>
      </form>

      <section data-ui="section" className={sectionClass} aria-labelledby="onboarding-h" id="reminders">
        <h2 id="onboarding-h">Who gets onboarding reminders</h2>
        <p data-ui="hint" className={hintClass}>Onboarding reminders go to the AO&apos;s current holders of the positions ticked here.</p>
        <form action={saveReminderTicks} data-ui="form" className={formClass}>
          <fieldset data-ui="field" className={fieldsetFieldClass}>
            <legend>Positions</legend>
            {positions.map((p) => (
              <div data-ui="check" className={checkClass} key={p.id}>
                <input type="hidden" name="all_positions" value={p.id} />
                <input id={`pos-${p.id}`} type="checkbox" name="positions" value={p.id} defaultChecked={tickedPositions.has(p.id)} className={checkInputClass} />
                <label htmlFor={`pos-${p.id}`}>{p.name}</label>
              </div>
            ))}
          </fieldset>
          <div data-ui="form-actions" className={formActionsClass}>
            <SubmitButton label="Save positions" pendingLabel="Saving…" variant="outline" />
          </div>
        </form>
      </section>

      <section data-ui="section" className={sectionClass} aria-labelledby="test-h">
        <h2 id="test-h">Test email</h2>
        <p data-ui="hint" className={hintClass}>
          Sends you the weekly summary as it looks today, at your sign-in address. It works while reminder emails are Paused, so you can
          check sending first.{isProduction ? "" : " On dev, your address must be on the dev test list."}
        </p>
        <form action={sendTestEmail}>
          <SubmitButton label="Send me a test email" pendingLabel="Sending…" variant="outline" />
        </form>
      </section>

      <section data-ui="section" className={sectionClass} aria-labelledby="runkey-h">
        <h2 id="runkey-h">Scheduled run key</h2>
        <p data-ui="hint" className={hintClass}>
          The daily run uses this key. {s.run_key_set_at
            ? `Made by ${people[s.run_key_set_by ?? ""] ?? "an administrator"}, ${utahDateTime(s.run_key_set_at)}.`
            : "No key has been made yet, so the daily run sends nothing."} A new key replaces the old one and is shown only
          once: paste it into Vercel as CRON_SECRET right away.
        </p>
        <RunKey />
      </section>

      <section data-ui="section" className={sectionClass} aria-labelledby="history-h">
        <h2 id="history-h">Settings history</h2>
        {history.length === 0 ? <p>No changes yet.</p> : (
          <ul className="m-0 w-full list-none p-0 [&_>li]:flex [&_>li]:items-center [&_>li]:justify-between [&_>li]:gap-3 [&_>li]:border-b [&_>li]:border-border [&_>li]:px-2 [&_>li]:py-3 hover:[&_>li]:bg-panel">
            {history.map((h, i) => <li key={i}><span className={cellSubClass}>{utahDateTime(h.at)}</span> {h.text}</li>)}
          </ul>
        )}
      </section>
    </>
  );
}
