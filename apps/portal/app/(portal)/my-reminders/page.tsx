import Link from "next/link";
import { checkClass, fieldClass, fieldsetFieldClass, formActionsClass, formClass, hintClass, sectionClass, tableWrapClass, inputClass, checkInputClass, textareaClass, selectClass, messageClass, tableClass, cellSubClass, cellMissingClass, detailsSummaryClass } from "@mc/portal-core/ui-classes";
import { redirect } from "next/navigation";
import { Notice, Badge } from "@mc/portal-core/components/Notice";
import { SubmitButton } from "@mc/portal-core/components/SubmitButton";
import { callProcedure, currentActorId, getAccess } from "@/lib/data/client";
import { utahToday } from "@mc/portal-core/admin/onboarding-format";
import { longDate } from "@mc/portal-core/reminders/email";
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
      <div data-ui="field" className={fieldClass}>
        <label htmlFor={`${id}-start`}>Date</label>
        <input id={`${id}-start`} name="start_on" type="date" required min={start && start < today ? start : today} defaultValue={start ?? today} className={inputClass} />
      </div>
      <fieldset data-ui="field" className={fieldsetFieldClass}>
        <legend>How often</legend>
        {(Object.keys(FREQUENCY_LABELS) as Frequency[]).map((f) => (
          <div data-ui="check" className={checkClass} key={f}>
            <input id={`${id}-${f}`} type="radio" name="frequency" value={f} defaultChecked={(frequency ?? "once") === f} className={checkInputClass} />
            <label htmlFor={`${id}-${f}`}>{FREQUENCY_LABELS[f]}</label>
          </div>
        ))}
        <p data-ui="hint" className={hintClass}>Daily and weekly reminders keep going until you remove them or the item is done.</p>
      </fieldset>
      <div data-ui="field" className={fieldClass}>
        <label htmlFor={`${id}-note`}>Note (optional, up to {NOTE_MAX} characters)</label>
        <textarea id={`${id}-note`} name="note" rows={2} maxLength={NOTE_MAX} defaultValue={note ?? ""} aria-describedby={`${id}-note-hint`} className={textareaClass} />
        <p data-ui="hint" className={hintClass} id={`${id}-note-hint`}>{NOTE_HINT} Only you see your notes; they are in your email only.</p>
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

  const actorId = await currentActorId();
  const [mineSettled, itemsSettled, onSettled] = await Promise.allSettled([
    callProcedure(actorId, "my_personal_reminders"),
    callProcedure(actorId, "my_reminder_items"),
    callProcedure(actorId, "personal_reminders_on"),
  ]);
  const mineError = mineSettled.status === "rejected";
  const itemsError = itemsSettled.status === "rejected";
  const mine = ((mineSettled.status === "fulfilled" ? mineSettled.value : null) ?? []) as Mine[];
  const items = ((itemsSettled.status === "fulfilled" ? itemsSettled.value : null) ?? []) as Item[];
  const sending = (onSettled.status === "fulfilled" ? onSettled.value : null) === true;
  const activeCount = mine.filter((r) => r.status === "active" || r.status === "paused").length;
  const full = activeCount >= MAX_ACTIVE;

  return (
    <>
      <h1>My reminders</h1>
      <p data-ui="hint" className={hintClass}>
        Email reminders you set for yourself about portal items you can see. Only you see them and their notes.
        Reminders that administrators set up are separate, and you cannot turn those off.
      </p>
      <Notice msg={s.msg} />
      {(mineError || itemsError) && <Notice msg="failed" />}
      {!sending && (
        <p className={messageClass} role="status" data-ui="message">
          Personal reminder emails are not going out right now. Your reminders are kept and start again when an administrator switches them on.
        </p>
      )}

      <section data-ui="section" className={sectionClass} aria-labelledby="mine-h">
        <h2 id="mine-h">Your reminders</h2>
        <p data-ui="hint" className={hintClass}>{activeCount} of {MAX_ACTIVE} in use. Emails go out once a day, early in the morning, Utah time.</p>
        {mine.length === 0 ? (
          <p>You have no reminders yet. Add one below.</p>
        ) : (
          <div data-ui="table-wrap" className={tableWrapClass}>
            <table className={tableClass} data-ui="table">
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
                        <div className={cellSubClass}>{r.ao}{r.due_on ? `, due ${longDate(r.due_on)}` : ""}</div>
                      </td>
                      <td>{whenText(r.frequency, r.start_on)}</td>
                      <td>{r.note ?? <span className={cellMissingClass}>None</span>}</td>
                      <td>
                        <Badge tone={st.tone}>{st.label}</Badge>
                        <div className={cellSubClass}>{st.detail}</div>
                      </td>
                      <td>
                        <details>
                          <summary className={detailsSummaryClass}>Change</summary>
                          <form action={changePersonalReminder} data-ui="form" className={formClass}>
                            <input type="hidden" name="id" value={r.id} />
                            <input type="hidden" name="expected" value={r.row_version} />
                            <Fields id={`c-${r.id}`} today={today} start={r.start_on} frequency={r.frequency} note={r.note} />
                            <SubmitButton label="Save" pendingLabel="Saving…" size="sm" />
                          </form>
                        </details>
                        <details>
                          <summary className={detailsSummaryClass}>Remove</summary>
                          <form action={removePersonalReminder}>
                            <input type="hidden" name="id" value={r.id} />
                            <input type="hidden" name="expected" value={r.row_version} />
                            <p className={cellSubClass}>Remove this reminder? Nothing more is sent.</p>
                            <SubmitButton label="Yes, remove" pendingLabel="Removing…" variant="outline" size="sm" />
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

      <section data-ui="section" className={sectionClass} aria-labelledby="add-h" id="add">
        <h2 id="add-h">Add a reminder</h2>
        {full ? (
          <p>You have {MAX_ACTIVE} reminders. Remove one to add another.</p>
        ) : items.length === 0 ? (
          <p>There is nothing open for you to be reminded about right now.</p>
        ) : (
          <form action={addPersonalReminder} data-ui="form" className={formClass}>
            <div data-ui="field" className={fieldClass}>
              <label htmlFor="item">What to be reminded about</label>
              <select id="item" name="item" required defaultValue="" className={selectClass}>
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
              <p data-ui="hint" className={hintClass}>Only items you can see and that are not done yet are listed.</p>
            </div>
            <Fields id="add" today={today} />
            <div data-ui="form-actions" className={formActionsClass}>
              <SubmitButton label="Add reminder" pendingLabel="Adding…" />
            </div>
          </form>
        )}
      </section>

      <p><Link href="/reminders">Reminder emails you have received</Link></p>
    </>
  );
}
