import Link from "next/link";
import { redirect } from "next/navigation";
import { Notice, Badge } from "@/components/Notice";
import { SubmitButton } from "@/components/SubmitButton";
import { createClient, getAccess } from "@/lib/data/client";
import { utahToday } from "@/lib/admin/onboarding-format";
import { longDate } from "@/lib/reminders/email";
import {
  FREQUENCY_LABELS, KIND_LABELS, MAX_ACTIVE, NOTE_HINT, NOTE_MAX, STATUS_TEXT, whenText,
  type Frequency, type PersonalKind, type PersonalStatus,
} from "@/lib/reminders/personal";
import { addPersonalReminder, changePersonalReminder, removePersonalReminder } from "./actions";

export const metadata = { title: "My reminders" };

type Item = { kind: PersonalKind; ref: unknown; item_key: string; title: string; ao: string; due_on: string | null; path: string };
type Mine = {
  id: string; kind: PersonalKind; title: string | null; ao: string | null; due_on: string | null; path: string | null;
  start_on: string; frequency: Frequency; note: string | null; status: PersonalStatus; row_version: number;
};

const KINDS: PersonalKind[] = ["checkin", "annual", "onboarding", "action"];

// The how-often and note fields, shared by the add form and each Change form.
function Fields({ id, today, start, frequency, note }: { id: string; today: string; start?: string; frequency?: Frequency; note?: string | null }) {
  return (
    <>
      <div className="field">
        <label htmlFor={`${id}-start`}>Date</label>
        <input id={`${id}-start`} name="start_on" type="date" required min={start && start < today ? start : today} defaultValue={start ?? today} />
      </div>
      <fieldset className="field">
        <legend>How often</legend>
        {(Object.keys(FREQUENCY_LABELS) as Frequency[]).map((f) => (
          <div className="check" key={f}>
            <input id={`${id}-${f}`} type="radio" name="frequency" value={f} defaultChecked={(frequency ?? "once") === f} />
            <label htmlFor={`${id}-${f}`}>{FREQUENCY_LABELS[f]}</label>
          </div>
        ))}
        <p className="hint">Daily and weekly reminders keep going until you remove them or the item is done.</p>
      </fieldset>
      <div className="field">
        <label htmlFor={`${id}-note`}>Note (optional, up to {NOTE_MAX} characters)</label>
        <textarea id={`${id}-note`} name="note" rows={2} maxLength={NOTE_MAX} defaultValue={note ?? ""} aria-describedby={`${id}-note-hint`} />
        <p className="hint" id={`${id}-note-hint`}>{NOTE_HINT} Only you see your notes; they are in your email only.</p>
      </div>
    </>
  );
}

// Email reminders Part 2 (docs/tasks/task-email-reminders-criteria.md, criteria 26 to 34): each person's own email
// reminders about portal items they can see. Only the owner sees or changes them (enforced by the database).
export default async function MyRemindersPage({ searchParams }: { searchParams: Promise<{ msg?: string }> }) {
  const s = await searchParams;
  const access = await getAccess();
  if (!access) redirect("/sign-in");
  const today = utahToday();

  if (access.viewing) {
    return (
      <>
        <h1>My reminders</h1>
        <Notice msg="my-reminder-viewing" />
      </>
    );
  }

  const db = await createClient();
  const [mineRes, itemsRes, onRes] = await Promise.all([
    db.rpc("my_personal_reminders"),
    db.rpc("my_reminder_items"),
    db.rpc("personal_reminders_on"),
  ]);
  const mine = (mineRes.data ?? []) as Mine[];
  const items = (itemsRes.data ?? []) as Item[];
  const sending = onRes.data === true;
  const activeCount = mine.filter((r) => r.status === "active" || r.status === "paused").length;
  const full = activeCount >= MAX_ACTIVE;

  return (
    <>
      <h1>My reminders</h1>
      <p className="hint">
        Email reminders you set for yourself about portal items you can see. Only you see them and their notes.
        Reminders that administrators set up are separate, and you cannot turn those off.
      </p>
      <Notice msg={s.msg} />
      {(mineRes.error || itemsRes.error) && <Notice msg="failed" />}
      {!sending && (
        <p className="message message-info" role="status">
          Personal reminder emails are not going out right now. Your reminders are kept and start again when an administrator switches them on.
        </p>
      )}

      <section className="section" aria-labelledby="mine-h">
        <h2 id="mine-h">Your reminders</h2>
        <p className="hint">{activeCount} of {MAX_ACTIVE} in use. Emails go out once a day, early in the morning, Utah time.</p>
        {mine.length === 0 ? (
          <p>You have no reminders yet. Add one below.</p>
        ) : (
          <div className="table-wrap">
            <table className="table">
              <thead>
                <tr>
                  <th scope="col">About</th>
                  <th scope="col">When</th>
                  <th scope="col">Note</th>
                  <th scope="col">Status</th>
                  <th scope="col">Action</th>
                </tr>
              </thead>
              <tbody>
                {mine.map((r) => {
                  const st = STATUS_TEXT[r.status];
                  return (
                    <tr key={r.id}>
                      <td>
                        {r.path && r.status !== "paused" ? <Link href={r.path}>{r.title}</Link> : r.title}
                        <div className="cell-sub">{r.ao}{r.due_on ? `, due ${longDate(r.due_on)}` : ""}</div>
                      </td>
                      <td>{whenText(r.frequency, r.start_on)}</td>
                      <td>{r.note ?? <span className="cell-missing">None</span>}</td>
                      <td>
                        <Badge tone={st.tone}>{st.label}</Badge>
                        <div className="cell-sub">{st.detail}</div>
                      </td>
                      <td>
                        <details>
                          <summary>Change</summary>
                          <form action={changePersonalReminder} className="form">
                            <input type="hidden" name="id" value={r.id} />
                            <input type="hidden" name="expected" value={r.row_version} />
                            <Fields id={`c-${r.id}`} today={today} start={r.start_on} frequency={r.frequency} note={r.note} />
                            <SubmitButton label="Save" pendingLabel="Saving…" className="btn btn-primary btn-small" />
                          </form>
                        </details>
                        <details>
                          <summary>Remove</summary>
                          <form action={removePersonalReminder}>
                            <input type="hidden" name="id" value={r.id} />
                            <input type="hidden" name="expected" value={r.row_version} />
                            <p className="cell-sub">Remove this reminder? Nothing more is sent.</p>
                            <SubmitButton label="Yes, remove" pendingLabel="Removing…" className="btn btn-secondary btn-small" />
                          </form>
                        </details>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>

      <section className="section" aria-labelledby="add-h" id="add">
        <h2 id="add-h">Add a reminder</h2>
        {full ? (
          <p>You have {MAX_ACTIVE} reminders. Remove one to add another.</p>
        ) : items.length === 0 ? (
          <p>There is nothing open for you to be reminded about right now.</p>
        ) : (
          <form action={addPersonalReminder} className="form">
            <div className="field">
              <label htmlFor="item">What to be reminded about</label>
              <select id="item" name="item" required defaultValue="">
                <option value="" disabled>Choose an item</option>
                {KINDS.map((k) => {
                  const group = items.filter((i) => i.kind === k);
                  return group.length ? (
                    <optgroup key={k} label={KIND_LABELS[k]}>
                      {group.map((i) => (
                        <option key={i.item_key} value={`${i.kind}|${JSON.stringify(i.ref)}`}>
                          {i.title} ({i.ao}){i.due_on ? `, due ${longDate(i.due_on)}` : ""}
                        </option>
                      ))}
                    </optgroup>
                  ) : null;
                })}
              </select>
              <p className="hint">Only items you can see and that are not done yet are listed.</p>
            </div>
            <Fields id="add" today={today} />
            <div className="form-actions">
              <SubmitButton label="Add reminder" pendingLabel="Adding…" />
            </div>
          </form>
        )}
      </section>

      <p><Link href="/reminders">Reminder emails you have received</Link></p>
    </>
  );
}
