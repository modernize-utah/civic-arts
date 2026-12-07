import Link from "next/link";
import { redirect } from "next/navigation";
import { Breadcrumb } from "@/components/Breadcrumb";
import { Notice } from "@/components/Notice";
import { SubmitButton } from "@/components/SubmitButton";
import { createClient, getAccess } from "@/lib/data/client";
import { utahDateTime } from "@/lib/annual/format";
import { isProduction } from "@/lib/release";
import { RUN_TIME_TEXT, WEEKDAYS, historySentence, type AuditRow, type ReminderSettings } from "@/lib/reminders/settings";
import { saveReminderSettings, saveReminderTicks, sendTestEmail } from "../actions";
import { RunKey } from "./RunKey";
import { adminPath } from "@/lib/origins";

export const metadata = { title: "Reminder settings" };

// Email reminders Part 1 (criteria 1 to 5): portal-wide switches, check-in timing, the weekly summary day, the
// onboarding positions, the dev test list and the scheduled run key. Administrators only (enforced in the database).
export default async function ReminderSettingsPage({ searchParams }: { searchParams: Promise<{ msg?: string }> }) {
  const { msg } = await searchParams;
  const access = await getAccess();
  if (!access?.is_admin) redirect("/reminders?msg=not-allowed");
  const db = await createClient();
  const [settingsRes, ticksRes, positionsRes, rolesRes, historyRes] = await Promise.all([
    db.from("reminder_settings").select("*").single(),
    db.from("reminder_ticks").select("reminder_type, role_id, position_id"),
    db.from("positions").select("id, name").eq("active", true).eq("sees_onboarding", true).order("name"),
    db.from("roles").select("id, name"),
    db.from("audit_events").select("occurred_at, action, table_name, before, after, actor_person_id")
      .in("table_name", ["reminder_settings", "reminder_ticks"]).order("occurred_at", { ascending: false }).limit(40),
  ]);
  if (settingsRes.error || !settingsRes.data) {
    return (<><h1>Reminder settings</h1><Notice msg="failed" /></>);
  }
  const s = settingsRes.data as ReminderSettings & { id: string };
  const ticks = ticksRes.data ?? [];
  const positions = positionsRes.data ?? [];
  const tickedPositions = new Set(ticks.filter((t) => t.reminder_type === "onboarding").map((t) => t.position_id));
  const roleNames: Record<string, string> = Object.fromEntries((rolesRes.data ?? []).map((r) => [r.id, r.name]));
  const posNames: Record<string, string> = Object.fromEntries(positions.map((p) => [p.id, p.name]));
  const tickedRoles = (type: string) => ticks.filter((t) => t.reminder_type === type && t.role_id).map((t) => roleNames[t.role_id!] ?? "a role");

  const actorIds = [...new Set([...(historyRes.data ?? []).map((h) => h.actor_person_id), s.updated_by, s.run_key_set_by].filter((x): x is string => Boolean(x)))];
  const people: Record<string, string> = actorIds.length
    ? Object.fromEntries(((await db.from("people").select("id, display_name").in("id", actorIds)).data ?? []).map((p) => [p.id, p.display_name]))
    : {};
  const history = (historyRes.data ?? [])
    .map((h) => ({ at: h.occurred_at as string, text: historySentence({ ...(h as unknown as AuditRow), actor_name: people[h.actor_person_id ?? ""] ?? null }, { ...roleNames, ...posNames }) }))
    .filter((h): h is { at: string; text: string } => Boolean(h.text));

  return (
    <>
      <Breadcrumb items={[{ href: "/reminders", label: "Reminders" }, { label: "Reminder settings" }]} />
      <h1>Reminder settings</h1>
      <p className="hint">
        Who gets which reminder is set on each role&apos;s page (<Link href={adminPath("/roles")}>Roles</Link>), and here for onboarding.
        {s.updated_by && <> Last changed by {people[s.updated_by] ?? "an administrator"}, {utahDateTime(s.updated_at)}.</>}
      </p>
      <Notice msg={msg} />

      <form action={saveReminderSettings} className="form form-grid">
        <input type="hidden" name="expected" value={s.row_version} />
        <fieldset className="field">
          <legend>Reminder emails for everyone</legend>
          <div className="check">
            <input id="emails_on_on" type="radio" name="emails_on" value="on" defaultChecked={s.emails_on} />
            <label htmlFor="emails_on_on">On</label>
          </div>
          <div className="check">
            <input id="emails_on_off" type="radio" name="emails_on" value="off" defaultChecked={!s.emails_on} />
            <label htmlFor="emails_on_off">Paused (nothing is sent)</label>
          </div>
          {isProduction ? null : <p className="hint">Dev only emails the addresses on the test list below, whatever this says.</p>}
        </fieldset>

        <fieldset className="field">
          <legend>Reminder types</legend>
          {([
            ["checkin_on", "Monthly check-in (automatic, and sent by an administrator)", s.checkin_on, tickedRoles("checkin")],
            ["annual_on", "Annual report section (sent by an administrator)", s.annual_on, tickedRoles("annual")],
            ["onboarding_on", "Onboarding item (sent by an administrator)", s.onboarding_on, positions.filter((p) => tickedPositions.has(p.id)).map((p) => p.name)],
            ["weekly_on", "Weekly administrator summary (automatic)", s.weekly_on, tickedRoles("weekly")],
            ["personal_on", "Personal reminders (each person sets their own on My reminders)", s.personal_on, ["the person who set each one"]],
          ] as const).map(([key, label, on, who]) => (
            <div className="check" key={key}>
              <input id={key} type="checkbox" name={key} defaultChecked={on} />
              <label htmlFor={key}>
                {label}
                <span className="cell-sub"> Goes to: {who.length ? who.join(", ") : "nobody yet (nothing ticked)"}</span>
              </label>
            </div>
          ))}
        </fieldset>

        <fieldset className="field">
          <legend>Monthly check-in timing</legend>
          <div className="field">
            <label htmlFor="checkin_days_before">First email, days before the due date (0 for none)</label>
            <input id="checkin_days_before" name="checkin_days_before" type="number" min={0} max={30} required defaultValue={s.checkin_days_before} inputMode="numeric" />
          </div>
          <div className="check">
            <input id="checkin_due_today" type="checkbox" name="checkin_due_today" defaultChecked={s.checkin_due_today} />
            <label htmlFor="checkin_due_today">Send a &quot;due today&quot; email on the due date</label>
          </div>
          <div className="field">
            <label htmlFor="checkin_days_after">One overdue email, days after the due date (0 for none)</label>
            <input id="checkin_days_after" name="checkin_days_after" type="number" min={0} max={30} required defaultValue={s.checkin_days_after} inputMode="numeric" />
          </div>
          <p className="hint">A change applies from the next daily run. An email already sent for a month and step is never sent again.</p>
        </fieldset>

        <div className="field">
          <label htmlFor="weekly_day">Weekly summary day</label>
          <select id="weekly_day" name="weekly_day" defaultValue={s.weekly_day}>
            {WEEKDAYS.map((d, i) => <option key={d} value={i}>{d}</option>)}
          </select>
        </div>

        {!isProduction && (
          <div className="field">
            <label htmlFor="dev_test_list">Dev test list (the only addresses dev may email; one per line)</label>
            <textarea id="dev_test_list" name="dev_test_list" rows={3} defaultValue={s.dev_test_list.join("\n")} />
          </div>
        )}

        <p className="hint">{RUN_TIME_TEXT}</p>
        <div className="form-actions">
          <SubmitButton label="Save settings" pendingLabel="Saving…" />
        </div>
      </form>

      <section className="section" aria-labelledby="onboarding-h" id="reminders">
        <h2 id="onboarding-h">Who gets onboarding reminders</h2>
        <p className="hint">Onboarding reminders go to the AO&apos;s current holders of the positions ticked here.</p>
        <form action={saveReminderTicks} className="form">
          <fieldset className="field">
            <legend>Positions</legend>
            {positions.map((p) => (
              <div className="check" key={p.id}>
                <input type="hidden" name="all_positions" value={p.id} />
                <input id={`pos-${p.id}`} type="checkbox" name="positions" value={p.id} defaultChecked={tickedPositions.has(p.id)} />
                <label htmlFor={`pos-${p.id}`}>{p.name}</label>
              </div>
            ))}
          </fieldset>
          <div className="form-actions">
            <SubmitButton label="Save positions" pendingLabel="Saving…" className="btn btn-secondary" />
          </div>
        </form>
      </section>

      <section className="section" aria-labelledby="test-h">
        <h2 id="test-h">Test email</h2>
        <p className="hint">
          Sends you the weekly summary as it looks today, at your sign-in address. It works while reminder emails are Paused, so you can
          check sending first.{isProduction ? "" : " On dev, your address must be on the dev test list."}
        </p>
        <form action={sendTestEmail}>
          <SubmitButton label="Send me a test email" pendingLabel="Sending…" className="btn btn-secondary" />
        </form>
      </section>

      <section className="section" aria-labelledby="runkey-h">
        <h2 id="runkey-h">Scheduled run key</h2>
        <p className="hint">
          The daily run uses this key. {s.run_key_set_at
            ? `Made by ${people[s.run_key_set_by ?? ""] ?? "an administrator"}, ${utahDateTime(s.run_key_set_at)}.`
            : "No key has been made yet, so the daily run sends nothing."} A new key replaces the old one and is shown only
          once: paste it into Vercel as CRON_SECRET right away.
        </p>
        <RunKey />
      </section>

      <section className="section" aria-labelledby="history-h">
        <h2 id="history-h">Settings history</h2>
        {history.length === 0 ? <p>No changes yet.</p> : (
          <ul className="row-list">
            {history.map((h, i) => <li key={i}><span className="cell-sub">{utahDateTime(h.at)}</span> {h.text}</li>)}
          </ul>
        )}
      </section>
    </>
  );
}
