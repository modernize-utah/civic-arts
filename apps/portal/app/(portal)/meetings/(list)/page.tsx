import Link from "next/link";
import { formActionsClass, formGridClass, hintClass, sectionClass, tableWrapClass, tableClass, cellSubClass, cellMissingClass } from "@mc/portal-core/ui-classes";
import { Breadcrumb } from "@mc/portal-core/components/Breadcrumb";
import { Badge, Notice } from "@mc/portal-core/components/Notice";
import { SubmitButton } from "@mc/portal-core/components/SubmitButton";
import { dayText } from "@mc/portal-core/annual/format";
import { utahToday } from "@/lib/annual/review";
import { listMeetings, meetingAccess, myActions, type Meeting } from "@/lib/meetings/data";
import { agendaStatus, isOverdue, minutesStatus, splitMeetings } from "@mc/portal-core/meetings/format";
import { saveMeeting, setActionDone } from "../actions";
import { MeetingFields } from "../MeetingFields";

export const metadata = { title: "Board meetings" };

// Task 5.1 (docs/tasks/task-5-1-criteria.md): board meetings for CASWJ board seat holders, officers, and
// administrators, and each person's own action items (criteria 16 and 27).
export default async function MeetingsPage({ searchParams }: { searchParams: Promise<{ msg?: string }> }) {
  const s = await searchParams;
  const [access, mine] = await Promise.all([meetingAccess(), myActions()]);
  const meetings = access.reads ? await listMeetings() : [];
  const today = utahToday();
  const { upcoming, past } = splitMeetings(meetings, today);
  const open = mine.filter((a) => !a.done_at);

  return (
    <>
      <Breadcrumb items={[{ label: "Board meetings" }]} />
      <h1>Board meetings</h1>
      <p data-ui="hint" className={hintClass}>
        {access.reads
          ? "Agendas, documents, minutes, and action items for CASWJ Board meetings. The President approves each agenda; the Board approves minutes by a recorded roll-call vote."
          : "Action items assigned to you at CASWJ Board meetings."}
      </p>
      <Notice msg={s.msg} />

      {(mine.length > 0 || !access.reads) && (
        <section data-ui="section" className={sectionClass} aria-labelledby="my-actions-h" id="my-actions">
          <h2 id="my-actions-h">Your action items</h2>
          {open.length === 0 && <p>You have no open action items.</p>}
          {mine.length > 0 && (
            <div data-ui="table-wrap" className={tableWrapClass}>
              <table className={tableClass} data-ui="table">
                <thead>
                  <tr><th scope="col">Action</th><th scope="col">Due</th><th scope="col">Meeting</th><th scope="col">Status</th></tr>
                </thead>
                <tbody>
                  {mine.map((a) => (
                    <tr key={a.id}>
                      <td>{a.title}</td>
                      <td>{dayText(a.due_on)}</td>
                      <td>
                        {access.reads ? <Link href={`/meetings/${a.meeting_id}`}>{a.meeting_title}</Link> : a.meeting_title}
                        <span className={cellSubClass}>{dayText(a.meeting_on)}</span>
                      </td>
                      <td>
                        {a.done_at ? <Badge tone="good">Done</Badge> : isOverdue(a.due_on, a.done_at, today) ? <Badge tone="bad">Overdue</Badge> : <Badge tone="warn">Open</Badge>}
                        <form action={setActionDone}>
                          <input type="hidden" name="action_id" value={a.id} />
                          <input type="hidden" name="row_version" value={a.row_version} />
                          <input type="hidden" name="done" value={a.done_at ? "false" : "true"} />
                          <input type="hidden" name="return" value="list" />
                          <SubmitButton label={a.done_at ? "Open again" : "Mark done"} pendingLabel="Saving…" variant="outline" size="sm" />
                        </form>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
      )}

      {access.manages && (
        <section data-ui="section" className={sectionClass} aria-labelledby="add-meeting-h" id="details">
          <h2 id="add-meeting-h">Add a meeting</h2>
          <form action={saveMeeting} data-ui="form form-grid" className={formGridClass}>
            <MeetingFields prefix="new" />
            <div data-ui="form-actions" className={formActionsClass}>
              <SubmitButton label="Add meeting" pendingLabel="Adding…" />
            </div>
          </form>
        </section>
      )}

      {access.reads && (
        <>
          <MeetingTable id="upcoming" title="Upcoming" list={upcoming} manages={access.manages} empty="No upcoming meetings." />
          <MeetingTable id="past" title="Past" list={past} manages={access.manages} empty="No past meetings." />
        </>
      )}
    </>
  );
}

function MeetingTable({ id, title, list, manages, empty }: { id: string; title: string; list: (Meeting & { items: number })[]; manages: boolean; empty: string }) {
  return (
    <section data-ui="section" className={sectionClass} aria-labelledby={`${id}-h`}>
      <h2 id={`${id}-h`}>{title}</h2>
      {list.length === 0 ? (
        <p>{empty}</p>
      ) : (
        <div data-ui="table-wrap" className={tableWrapClass}>
          <table className={tableClass} data-ui="table">
            <thead>
              <tr><th scope="col">Meeting</th><th scope="col">Date</th><th scope="col">Agenda</th><th scope="col">Minutes</th></tr>
            </thead>
            <tbody>
              {list.map((m) => {
                const a = agendaStatus(m, m.items, manages);
                const mi = minutesStatus(m);
                return (
                  <tr key={m.id}>
                    <td><Link href={`/meetings/${m.id}`}>{m.title}</Link></td>
                    <td>{dayText(m.meeting_on)}</td>
                    <td><Badge tone={a.tone}>{a.text}</Badge></td>
                    <td>{m.cancelled_at ? <span className={cellMissingClass}>–</span> : <Badge tone={mi.tone}>{mi.text}</Badge>}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}
