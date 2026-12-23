import Link from "next/link";
import { tableWrapClass, draftFlagClass, tableClass, cellMissingClass, cellSubClass } from "@mc/portal-core/ui-classes";
import { notFound, redirect } from "next/navigation";
import { Breadcrumb } from "@mc/portal-core/components/Breadcrumb";
import { PrintButton } from "@/components/PrintButton";
import { dayText } from "@mc/portal-core/annual/format";
import { loadMeeting, meetingAccess } from "@/lib/meetings/data";
import { agendaApprovalText, agendaTimes, clockText, itemTypeLabel, sourceLink, timeToMinutes } from "@mc/portal-core/meetings/format";
import { historyTextClass, kickerClass } from "@mc/portal-core/ui-annual";

export const metadata = { title: "Agenda" };

// Task 5.1 criterion 20: the agenda as a clean page for the browser's Print (print styles hide the menu and buttons).
export default async function AgendaPrintPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const access = await meetingAccess();
  if (!access.reads) redirect("/meetings");
  if (!/^[0-9a-f-]{36}$/i.test(id)) notFound();
  const d = await loadMeeting(id, false);
  if (!d) notFound();
  const m = d.meeting;
  const times = agendaTimes(m.start_time, d.items.map((i) => i.minutes));
  const orgName = (oid: string | null) => d.orgs.find((o) => o.id === oid)?.name;
  return (
    <>
      <Breadcrumb items={[{ href: "/meetings", label: "Board meetings" }, { href: `/meetings/${m.id}`, label: m.title }, { label: "Agenda" }]} />
      <p className={kickerClass}>Cultural Arts Society of West Jordan</p>
      <h1>{m.title}: Agenda</h1>
      <p>
        {dayText(m.meeting_on)}{m.start_time ? `, ${clockText(timeToMinutes(m.start_time)!)}` : ""}{m.location ? `, ${m.location}` : ""}
      </p>
      {m.cancelled_at && <p className={draftFlagClass} data-ui="draft-flag">Cancelled</p>}
      <p>{m.agenda_approved_on
          ? agendaApprovalText(m.agenda_approved_on, d.name(m.agenda_approved_by), m.agenda_approved_for_president, dayText)
          : <span className={draftFlagClass} data-ui="draft-flag">Draft agenda, not approved</span>}</p>
      <p className="no-print"><PrintButton label="Print agenda" /> <Link href={`/meetings/${m.id}`}>Back to the meeting</Link></p>
      {!access.manages && !m.agenda_approved_on ? <p>Agenda not approved yet.</p> : d.items.length === 0 ? <p>No agenda items.</p> : (
        <div data-ui="table-wrap" className={tableWrapClass}>
          <table className={tableClass} data-ui="table">
            <thead>
              <tr><th scope="col">Time</th><th scope="col">Item</th><th scope="col">Type</th><th scope="col">Presenter</th></tr>
            </thead>
            <tbody>
              {d.items.map((it, i) => {
                const src = sourceLink(it, orgName(it.source_org_id), d.orgs.find((o) => o.id === it.source_org_id)?.slug);
                const docs = d.docs.filter((x) => x.agenda_item_id === it.id);
                return (
                  <tr key={it.id}>
                    <td>{times.starts[i] ?? <span className={cellMissingClass}>–</span>}{it.minutes ? <span className={cellSubClass}>{it.minutes} min</span> : null}</td>
                    <td>
                      {i + 1}. {it.title}
                      {it.details && <span className={`${cellSubClass} ${historyTextClass}`}>{it.details}</span>}
                      {src && <span className={cellSubClass}>{src.text}</span>}
                      {docs.map((x) => <span key={x.id} className={cellSubClass}>Document: {x.label} ({x.url})</span>)}
                    </td>
                    <td>{itemTypeLabel(it.item_type)}</td>
                    <td>{it.presenter_id ? d.name(it.presenter_id) : it.presenter_name ?? <span className={cellMissingClass}>–</span>}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
      {times.end && <p>Planned end: {times.end}</p>}
      {d.docs.some((x) => !x.agenda_item_id) && (
        <>
          <h2>Documents</h2>
          <ul>{d.docs.filter((x) => !x.agenda_item_id).map((x) => <li key={x.id}>{x.label}: {x.url}</li>)}</ul>
        </>
      )}
    </>
  );
}
