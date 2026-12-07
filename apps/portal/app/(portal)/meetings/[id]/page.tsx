import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { Breadcrumb } from "@/components/Breadcrumb";
import { Badge, Notice } from "@/components/Notice";
import { SubmitButton } from "@/components/SubmitButton";
import { dayText } from "@/lib/annual/format";
import { utahToday } from "@/lib/annual/review";
import { loadMeeting, meetingAccess, sourceChoices, type AgendaItem, type MeetingAccess } from "@/lib/meetings/data";
import { ESIGN_ENABLED } from "@/lib/meetings/esign";
import { feedbackRef } from "@/lib/feedback";
import { SECTIONS } from "@/lib/annual/format";
import {
  agendaApprovalText, agendaStatus, agendaTimes, APPROVAL_ACTIONS, clockText, countsText, HISTORY_LABELS, isDate, isOverdue,
  ITEM_TYPES, itemTypeLabel, MAX_DETAILS, MAX_MINUTES_TEXT, MAX_NOTE, MAX_TITLE, minutesStatus, resultLine, sourceLink,
  timeToMinutes, VOTE_CHOICES, voteCounts, voteLabel, voteSummary, type VoteCounts,
} from "@/lib/meetings/format";
import {
  addDocument, approveAgenda, moveItem, recordVote, removeAction, removeDocument, removeItem, reopenAgenda, reopenMinutes,
  saveAction, saveItem, saveMeeting, saveMinutes, setActionDone, setCancelled,
} from "../actions";
import { MeetingFields } from "../MeetingFields";

export const metadata = { title: "Board meeting" };

type Loaded = NonNullable<Awaited<ReturnType<typeof loadMeeting>>>;
const when = (ts: string) => new Date(ts).toLocaleString("en-US", { timeZone: "America/Denver", dateStyle: "medium", timeStyle: "short" });

// Task 5.1 (docs/tasks/task-5-1-criteria.md): one meeting. CASWJ officers and administrators change it; board
// seat holders read it. The database refuses anything the person may not do.
export default async function MeetingPage({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ msg?: string; vote_on?: string }> }) {
  const [{ id }, s] = await Promise.all([params, searchParams]);
  const access = await meetingAccess();
  if (!access.reads) redirect("/meetings");
  if (!/^[0-9a-f-]{36}$/i.test(id)) notFound();
  // The minutes vote's roll call is the board on the vote date (criterion 12); today unless another date is chosen.
  const voteOn = s.vote_on && isDate(s.vote_on) ? s.vote_on : utahToday();
  const d = await loadMeeting(id, access.manages, voteOn);
  if (!d) notFound();
  const { meeting: m } = d;
  const can = access.manages && !m.cancelled_at;
  const agendaOpen = can && !m.agenda_approved_on;
  const a = agendaStatus(m, d.items.length, access.manages);
  const mi = minutesStatus(m);

  return (
    <>
      <Breadcrumb items={[{ href: "/meetings", label: "Board meetings" }, { label: m.title }]} />
      <h1>{m.title}</h1>
      <p className="checkin-due">
        <span>{dayText(m.meeting_on)}{m.start_time ? `, ${clockText(timeToMinutes(m.start_time)!)}` : ""}{m.location ? `, ${m.location}` : ""}</span>
        <Badge tone={a.tone}>{a.text}</Badge>
        {!m.cancelled_at && <Badge tone={mi.tone}>{mi.text}</Badge>}
      </p>
      {m.notes && <p className="history-text">{m.notes}</p>}
      <p className="no-print">
        <Link href={`/meetings/${m.id}/agenda`}>Print agenda</Link> · <Link href={`/meetings/${m.id}/minutes`}>Print minutes</Link>
      </p>
      <Notice msg={s.msg} />
      {access.manages && (
        <p className="hint">
          Electronic signatures: {ESIGN_ENABLED ? "on" : "off. The approvals here are the President's agenda approval and the Board's recorded minutes vote; nothing is sent for signing."}
        </p>
      )}

      {access.manages && <Details d={d} />}
      <Agenda d={d} open={agendaOpen} hidden={!access.manages && !m.agenda_approved_on} />
      {agendaOpen && <AddItem d={d} feedback={access.feedback_source} />}
      {(access.manages || m.agenda_approved_on) && <Documents d={d} open={agendaOpen} />}
      <AgendaApproval d={d} can={can} access={access} />
      <Minutes d={d} manages={access.manages} can={can} voteOn={voteOn} />
      <Actions d={d} manages={access.manages} />
      <History d={d} manages={access.manages} />
    </>
  );
}

function Hidden({ m, extra }: { m: { id: string }; extra?: Record<string, string | number> }) {
  return (
    <>
      <input type="hidden" name="meeting_id" value={m.id} />
      {Object.entries(extra ?? {}).map(([k, v]) => <input key={k} type="hidden" name={k} value={v} />)}
    </>
  );
}

function Details({ d }: { d: Loaded }) {
  const m = d.meeting;
  return (
    <section className="section no-print" aria-labelledby="details-h" id="details">
      <h2 id="details-h">Meeting details</h2>
      <details>
        <summary>Change or cancel this meeting</summary>
        {!m.cancelled_at && (
          <form action={saveMeeting} className="form form-grid">
            <MeetingFields prefix="m" m={m} />
            <div className="form-actions"><SubmitButton label="Save meeting" pendingLabel="Saving…" /></div>
          </form>
        )}
        <form action={setCancelled} className="form">
          <Hidden m={m} extra={{ row_version: m.row_version, cancel: m.cancelled_at ? "false" : "true" }} />
          {!m.cancelled_at && (
            <div className="field">
              <label htmlFor="cancel-reason">Reason for cancelling</label>
              <input id="cancel-reason" name="reason" required maxLength={MAX_NOTE} />
            </div>
          )}
          <div className="form-actions">
            <SubmitButton label={m.cancelled_at ? "Restore meeting" : "Cancel meeting"} pendingLabel="Saving…" className="btn btn-secondary" />
          </div>
        </form>
      </details>
    </section>
  );
}

function Presenter({ d, it }: { d: Loaded; it: AgendaItem }) {
  if (it.presenter_id) return <>{d.name(it.presenter_id)}</>;
  if (it.presenter_name) return <>{it.presenter_name}</>;
  return <span className="cell-missing">–</span>;
}

// Criterion 24: board seat holders who do not manage see the agenda once the President approves it.
function Agenda({ d, open, hidden }: { d: Loaded; open: boolean; hidden: boolean }) {
  const times = agendaTimes(d.meeting.start_time, d.items.map((i) => i.minutes));
  const orgName = (oid: string | null) => d.orgs.find((o) => o.id === oid)?.name;
  return (
    <section className="section" aria-labelledby="agenda-h" id="agenda">
      <h2 id="agenda-h">Agenda</h2>
      {hidden ? <p>Agenda not approved yet. It shows here once the President approves it.</p> : d.items.length === 0 ? <p>No agenda items yet.</p> : (
        <ol>
          {d.items.map((it, i) => {
            const src = sourceLink(it, orgName(it.source_org_id));
            const docs = d.docs.filter((x) => x.agenda_item_id === it.id);
            return (
              <li key={it.id} id={`item-${it.id}`}>
                <h3>{it.title}</h3>
                <p className="beside">
                  <span className="badge badge-muted">{itemTypeLabel(it.item_type)}</span>
                  <span>{times.starts[i] ?? "Time not set"}{it.minutes ? ` · ${it.minutes} min` : ""}</span>
                  <span>Presenter: <Presenter d={d} it={it} /></span>
                </p>
                {it.details && <p className="history-text">{it.details}</p>}
                {src && <p className="hint">{src.href ? <Link href={src.href}>{src.text}</Link> : src.text}</p>}
                {docs.length > 0 && (
                  <ul>{docs.map((x) => <li key={x.id}><a href={x.url} target="_blank" rel="noopener noreferrer">{x.label}</a></li>)}</ul>
                )}
                {open && <ItemControls d={d} it={it} first={i === 0} last={i === d.items.length - 1} />}
              </li>
            );
          })}
        </ol>
      )}
      {times.end && <p>Planned end: {times.end}</p>}
    </section>
  );
}

function ItemControls({ d, it, first, last }: { d: Loaded; it: AgendaItem; first: boolean; last: boolean }) {
  const m = d.meeting;
  return (
    <div className="no-print">
      <div className="beside">
        {!first && <form action={moveItem}><Hidden m={m} extra={{ item_id: it.id, row_version: it.row_version, up: "true" }} /><SubmitButton label="Move up" pendingLabel="Moving…" className="btn btn-small btn-secondary" /></form>}
        {!last && <form action={moveItem}><Hidden m={m} extra={{ item_id: it.id, row_version: it.row_version, up: "false" }} /><SubmitButton label="Move down" pendingLabel="Moving…" className="btn btn-small btn-secondary" /></form>}
        <form action={removeItem}><Hidden m={m} extra={{ item_id: it.id, row_version: it.row_version }} /><SubmitButton label="Remove" pendingLabel="Removing…" className="btn btn-small btn-secondary" /></form>
      </div>
      <details>
        <summary>Change this item</summary>
        <form action={saveItem} className="form form-grid">
          <Hidden m={m} extra={{ item_id: it.id, row_version: it.row_version }} />
          <ItemFields d={d} prefix={`i-${it.id}`} it={it} />
          <div className="form-actions"><SubmitButton label="Save item" pendingLabel="Saving…" /></div>
        </form>
      </details>
    </div>
  );
}

function ItemFields({ d, prefix, it }: { d: Loaded; prefix: string; it?: AgendaItem }) {
  return (
    <>
      <div className="field">
        <label htmlFor={`${prefix}-title`}>Title</label>
        <input id={`${prefix}-title`} name="title" required maxLength={MAX_TITLE} defaultValue={it?.title} />
      </div>
      <div className="field">
        <label htmlFor={`${prefix}-type`}>Type</label>
        <select id={`${prefix}-type`} name="item_type" required defaultValue={it?.item_type ?? "report"}>
          {ITEM_TYPES.map((t) => <option key={t.key} value={t.key}>{t.label}</option>)}
        </select>
      </div>
      <div className="field">
        <label htmlFor={`${prefix}-minutes`}>Length in minutes (optional)</label>
        <input id={`${prefix}-minutes`} name="minutes" type="number" min={1} max={600} step={1} inputMode="numeric" defaultValue={it?.minutes ?? ""} />
      </div>
      <div className="field">
        <label htmlFor={`${prefix}-presenter`}>Presenter with a portal account (optional)</label>
        <select id={`${prefix}-presenter`} name="presenter_id" defaultValue={it?.presenter_id ?? ""}>
          <option value="">None</option>
          {d.people.map((p) => <option key={p.id} value={p.id}>{p.display_name}</option>)}
        </select>
      </div>
      <div className="field">
        <label htmlFor={`${prefix}-pname`}>Or a guest presenter&apos;s name (optional)</label>
        <input id={`${prefix}-pname`} name="presenter_name" maxLength={120} defaultValue={it?.presenter_name ?? ""} />
      </div>
      <div className="field field-wide">
        <label htmlFor={`${prefix}-details`}>Details (optional)</label>
        <textarea id={`${prefix}-details`} name="details" rows={3} maxLength={MAX_DETAILS} defaultValue={it?.details ?? ""} />
      </div>
    </>
  );
}

async function AddItem({ d, feedback }: { d: Loaded; feedback: boolean }) {
  const m = d.meeting;
  const choices = await sourceChoices(feedback);
  const aos = d.orgs.filter((o) => o.kind === "ao" && o.active);
  return (
    <section className="section no-print" aria-labelledby="add-item-h" id="add-item">
      <h2 id="add-item-h">Add an agenda item</h2>
      <form action={saveItem} className="form form-grid">
        <Hidden m={m} />
        <ItemFields d={d} prefix="new-item" />
        <fieldset className="field field-wide">
          <legend>Start from (optional)</legend>
          <p className="hint">The item keeps a link to its source. Feedback shows only its reference, never its text.</p>
          <div className="field">
            <label htmlFor="src-kind">Source</label>
            <select id="src-kind" name="source_kind" defaultValue="">
              <option value="">None</option>
              <option value="report_section">An AO annual report section</option>
              {feedback && <option value="feedback">A feedback message</option>}
            </select>
          </div>
          <div className="field">
            <label htmlFor="src-org">AO</label>
            <select id="src-org" name="source_org_id" defaultValue="">
              <option value="">Choose</option>
              {aos.map((o) => <option key={o.id} value={o.id}>{o.name}</option>)}
            </select>
          </div>
          <div className="field">
            <label htmlFor="src-year">Report year</label>
            <select id="src-year" name="source_year" defaultValue={choices.years[0] ?? ""}>
              {choices.years.map((y) => <option key={y} value={y}>{y}</option>)}
            </select>
          </div>
          <div className="field">
            <label htmlFor="src-section">Section</label>
            <select id="src-section" name="source_section" defaultValue="">
              <option value="">Choose</option>
              {SECTIONS.map((x) => <option key={x.key} value={x.key}>{x.title}</option>)}
            </select>
          </div>
          {feedback && (
            <div className="field">
              <label htmlFor="src-feedback">Feedback message</label>
              <select id="src-feedback" name="source_feedback_id" defaultValue="">
                <option value="">Choose</option>
                {choices.feedback.map((f) => (
                  <option key={f.id} value={f.id}>{feedbackRef(f.id)} ({new Date(f.created_at).toLocaleDateString("en-US", { timeZone: "America/Denver" })}, to {f.directed_to === "board" ? "the Board" : "administrators"})</option>
                ))}
              </select>
            </div>
          )}
        </fieldset>
        <div className="form-actions"><SubmitButton label="Add item" pendingLabel="Adding…" /></div>
      </form>
    </section>
  );
}

function Documents({ d, open }: { d: Loaded; open: boolean }) {
  const m = d.meeting;
  const general = d.docs.filter((x) => !x.agenda_item_id);
  return (
    <section className="section" aria-labelledby="docs-h" id="documents">
      <h2 id="docs-h">Documents</h2>
      <p className="hint">Links to documents kept elsewhere (for example Google Drive). Documents on one item are listed under it in the agenda.</p>
      {d.docs.length === 0 ? <p>No documents.</p> : (
        <ul>
          {(open ? d.docs : general).map((x) => (
            <li key={x.id}>
              <a href={x.url} target="_blank" rel="noopener noreferrer">{x.label}</a>
              {x.agenda_item_id && <span className="cell-sub"> (on {d.items.find((i) => i.id === x.agenda_item_id)?.title ?? "an item"})</span>}
              {open && (
                <form action={removeDocument} className="no-print">
                  <Hidden m={m} extra={{ document_id: x.id }} />
                  <SubmitButton label="Remove link" pendingLabel="Removing…" className="btn btn-small btn-secondary" />
                </form>
              )}
            </li>
          ))}
        </ul>
      )}
      {open && (
        <form action={addDocument} className="form form-grid no-print">
          <Hidden m={m} />
          <div className="field">
            <label htmlFor="doc-label">Label</label>
            <input id="doc-label" name="label" required maxLength={120} />
          </div>
          <div className="field">
            <label htmlFor="doc-url">Link (https://)</label>
            <input id="doc-url" name="url" type="url" required pattern="https://.+" maxLength={500} />
          </div>
          <div className="field">
            <label htmlFor="doc-item">Agenda item (optional)</label>
            <select id="doc-item" name="item_id" defaultValue="">
              <option value="">The whole meeting</option>
              {d.items.map((i) => <option key={i.id} value={i.id}>{i.title}</option>)}
            </select>
          </div>
          <div className="form-actions"><SubmitButton label="Add link" pendingLabel="Adding…" className="btn btn-secondary" /></div>
        </form>
      )}
    </section>
  );
}

function AgendaApproval({ d, can, access }: { d: Loaded; can: boolean; access: MeetingAccess }) {
  const m = d.meeting;
  const today = utahToday();
  const latest = m.meeting_on < today ? m.meeting_on : today;
  return (
    <section className="section" aria-labelledby="approval-h" id="approval">
      <h2 id="approval-h">Agenda approval</h2>
      {m.agenda_approved_on ? (
        <p>{agendaApprovalText(m.agenda_approved_on, d.name(m.agenda_approved_by), m.agenda_approved_for_president, dayText)}</p>
      ) : <p>Not approved yet. The President approves the agenda.</p>}
      {can && access.approves_agenda && !m.agenda_approved_on && d.items.length > 0 && (
        <form action={approveAgenda} className="form form-grid no-print">
          <Hidden m={m} extra={{ row_version: m.row_version }} />
          <div className="field">
            <label htmlFor="ag-on">Approval date</label>
            <input id="ag-on" name="approved_on" type="date" required max={latest} defaultValue={latest} />
          </div>
          <p className="hint field-wide">
            {access.for_president
              ? "You are approving as an administrator for the President; the agenda will show that. "
              : ""}
            Approving locks the agenda and its documents.
          </p>
          <div className="form-actions">
            <SubmitButton label={access.for_president ? "Approve for the President" : "Approve agenda"} pendingLabel="Approving…" />
          </div>
        </form>
      )}
      {can && m.agenda_approved_on && <Reopen action={reopenAgenda} m={m} extra={{ row_version: m.row_version }} label="Reopen agenda" id="ag-reason" />}
    </section>
  );
}

function Reopen({ action, m, extra, label, id }: { action: (f: FormData) => Promise<void>; m: { id: string }; extra: Record<string, string | number>; label: string; id: string }) {
  return (
    <details className="no-print">
      <summary>{label}</summary>
      <form action={action} className="form">
        <Hidden m={m} extra={extra} />
        <div className="field">
          <label htmlFor={id}>Reason (kept in the approval history)</label>
          <input id={id} name="reason" required maxLength={MAX_NOTE} />
        </div>
        <div className="form-actions"><SubmitButton label={label} pendingLabel="Reopening…" className="btn btn-secondary" /></div>
      </form>
    </details>
  );
}

// The passed vote that approved a version, with its counts and names (criteria 12 and 14).
function passedVote(d: Loaded, version: number) {
  return d.votes.find((v) => v.version === version && v.result === "passed");
}

function VoteRecord({ d, vote }: { d: Loaded; vote: Loaded["votes"][number] }) {
  const counts = voteCounts(vote.members);
  const members = [...vote.members].sort((a, b) => (d.name(a.person_id) ?? "").localeCompare(d.name(b.person_id) ?? ""));
  return (
    <div className="vote-record">
      <p>
        {voteSummary({ voted_on: vote.voted_on, result: vote.result, mover: d.name(vote.mover_id) ?? "–", seconder: d.name(vote.seconder_id) ?? "–", counts }, dayText)}
      </p>
      <p className="cell-sub">Motion: {vote.motion}</p>
      <p className="cell-sub">{countsText(counts)}</p>
      <ul>{members.map((x) => <li key={x.person_id}>{d.name(x.person_id)}: {voteLabel(x.vote)}</li>)}</ul>
    </div>
  );
}

function Minutes({ d, manages, can, voteOn }: { d: Loaded; manages: boolean; can: boolean; voteOn: string }) {
  const m = d.meeting;
  const latest = d.minutes[0];
  const approved = d.minutes.find((v) => v.approved_on);
  const shown = manages ? latest : approved;
  const shownVote = shown ? passedVote(d, shown.version) : undefined;
  return (
    <section className="section" aria-labelledby="minutes-h" id="minutes">
      <h2 id="minutes-h">Minutes</h2>
      {!shown ? <p>Minutes not approved yet.</p> : (
        <>
          <p>
            Version {shown.version}, saved by {d.name(shown.saved_by)} on {when(shown.saved_at)}.{" "}
            {shown.approved_on ? <Badge tone="good">Approved {dayText(shown.approved_on)}</Badge> : <Badge tone="warn">Draft, not approved</Badge>}
          </p>
          {shownVote && <VoteRecord d={d} vote={shownVote} />}
          {(!can || m.minutes_approved) && <div className="answer-locked">{shown.body}</div>}
        </>
      )}
      {can && !m.minutes_approved && (
        <form action={saveMinutes} className="form no-print">
          <Hidden m={m} extra={{ version: m.minutes_version }} />
          <div className="field">
            <label htmlFor="minutes-body">Minutes text</label>
            <textarea id="minutes-body" name="body" rows={14} required maxLength={MAX_MINUTES_TEXT} defaultValue={latest?.body ?? ""} />
          </div>
          <p className="hint">Each save keeps a new numbered version. Draft versions are seen only by those who manage meetings.</p>
          <div className="form-actions"><SubmitButton label="Save minutes" pendingLabel="Saving…" /></div>
        </form>
      )}
      {can && !m.minutes_approved && m.minutes_version > 0 && <VoteForm d={d} voteOn={voteOn} />}
      {can && m.minutes_approved && <Reopen action={reopenMinutes} m={m} extra={{ version: m.minutes_version }} label="Reopen minutes" id="mi-reason" />}
      {manages && d.minutes.length > 1 && (
        <details className="no-print">
          <summary>Earlier versions ({d.minutes.length - 1})</summary>
          {d.minutes.slice(1).map((v) => (
            <div key={v.version}>
              <h3>Version {v.version}{v.approved_on ? `, approved ${dayText(v.approved_on)}` : ""}</h3>
              <p className="cell-sub">Saved by {d.name(v.saved_by)} on {when(v.saved_at)}</p>
              <div className="answer-locked">{v.body}</div>
            </div>
          ))}
        </details>
      )}
    </section>
  );
}

// Criterion 12: the board's roll-call vote on the latest saved version, recorded by a manager.
function VoteForm({ d, voteOn }: { d: Loaded; voteOn: string }) {
  const m = d.meeting;
  const today = utahToday();
  return (
    <div className="no-print" id="vote">
      <h3>Record the Board&apos;s vote on version {m.minutes_version}</h3>
      <form method="get" action={`/meetings/${m.id}#vote`} className="form inline-form">
        <div className="field">
          <label htmlFor="vote-on">Vote date</label>
          <input id="vote-on" name="vote_on" type="date" required min={m.meeting_on} max={today} defaultValue={voteOn} />
        </div>
        <SubmitButton label="Show the roll call for this date" pendingLabel="Loading…" className="btn btn-secondary" />
      </form>
      {d.rollCall.length === 0 ? (
        <p>Nobody holds a CASWJ board seat on {dayText(voteOn)}. Board seats come from positions on the People page.</p>
      ) : (
        <form action={recordVote} className="form form-grid">
          <Hidden m={m} extra={{ version: m.minutes_version, voted_on: voteOn }} />
          <p className="hint field-wide">
            Roll call: everyone holding a CASWJ board seat on {dayText(voteOn)}. Approves version {m.minutes_version} as saved, so save
            any changes first. The portal does not check quorum or voting rules; record the result the Board announced.
          </p>
          <div className="field field-wide">
            <label htmlFor="vote-motion">Motion</label>
            <input id="vote-motion" name="motion" required maxLength={MAX_NOTE} defaultValue="Approve the minutes as written" />
          </div>
          <div className="field">
            <label htmlFor="vote-mover">Moved by</label>
            <select id="vote-mover" name="mover_id" required defaultValue="">
              <option value="">Choose</option>
              {d.rollCall.map((p) => <option key={p.id} value={p.id}>{p.display_name}</option>)}
            </select>
          </div>
          <div className="field">
            <label htmlFor="vote-seconder">Seconded by</label>
            <select id="vote-seconder" name="seconder_id" required defaultValue="">
              <option value="">Choose</option>
              {d.rollCall.map((p) => <option key={p.id} value={p.id}>{p.display_name}</option>)}
            </select>
          </div>
          {d.rollCall.map((p) => (
            <fieldset key={p.id} className="field field-wide">
              <legend>{p.display_name}</legend>
              <div className="beside">
                {VOTE_CHOICES.map((c) => (
                  <label key={c.key} className="check">
                    <input type="radio" name={`vote_${p.id}`} value={c.key} required />
                    {c.label}
                  </label>
                ))}
              </div>
            </fieldset>
          ))}
          <fieldset className="field field-wide">
            <legend>Result</legend>
            <div className="beside">
              <label className="check"><input type="radio" name="result" value="passed" required /> Passed: approve and lock these minutes</label>
              <label className="check"><input type="radio" name="result" value="failed" required /> Failed: the minutes stay a draft</label>
            </div>
          </fieldset>
          <div className="form-actions"><SubmitButton label="Record vote" pendingLabel="Recording…" /></div>
        </form>
      )}
    </div>
  );
}

function Actions({ d, manages }: { d: Loaded; manages: boolean }) {
  const m = d.meeting;
  const today = utahToday();
  return (
    <section className="section" aria-labelledby="actions-h" id="actions">
      <h2 id="actions-h">Action items</h2>
      {d.actions.length === 0 ? <p>No action items.</p> : (
        <div className="table-wrap">
          <table className="table">
            <thead><tr><th scope="col">Action</th><th scope="col">Owner</th><th scope="col">Due</th><th scope="col">Status</th></tr></thead>
            <tbody>
              {d.actions.map((x) => (
                <tr key={x.id}>
                  <td>
                    {x.title}
                    {x.agenda_item_id && <span className="cell-sub">From: {d.items.find((i) => i.id === x.agenda_item_id)?.title ?? "a removed item"}</span>}
                    {manages && (
                      <details className="no-print">
                        <summary>Change</summary>
                        <ActionForm d={d} x={x} />
                        <form action={removeAction}>
                          <Hidden m={m} extra={{ action_id: x.id, row_version: x.row_version }} />
                          <SubmitButton label="Remove action item" pendingLabel="Removing…" className="btn btn-small btn-secondary" />
                        </form>
                      </details>
                    )}
                  </td>
                  <td>{x.owner_id ? d.name(x.owner_id) : <>{x.owner_name} <span className="cell-sub">No portal account</span></>}</td>
                  <td>{dayText(x.due_on)}</td>
                  <td>
                    {x.done_at ? <Badge tone="good">Done</Badge> : isOverdue(x.due_on, x.done_at, today) ? <Badge tone="bad">Overdue</Badge> : <Badge tone="warn">Open</Badge>}
                    {manages && (
                      <form action={setActionDone} className="no-print">
                        <Hidden m={m} extra={{ action_id: x.id, row_version: x.row_version, done: x.done_at ? "false" : "true" }} />
                        <SubmitButton label={x.done_at ? "Open again" : "Mark done"} pendingLabel="Saving…" className="btn btn-small btn-secondary" />
                      </form>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      {manages && (
        <div className="no-print">
          <h3>Add an action item</h3>
          <ActionForm d={d} />
        </div>
      )}
    </section>
  );
}

function ActionForm({ d, x }: { d: Loaded; x?: Loaded["actions"][number] }) {
  const p = x ? `a-${x.id}` : "new-action";
  return (
    <form action={saveAction} className="form form-grid">
      <Hidden m={d.meeting} extra={x ? { action_id: x.id, row_version: x.row_version } : {}} />
      <div className="field field-wide">
        <label htmlFor={`${p}-title`}>Action</label>
        <input id={`${p}-title`} name="title" required maxLength={300} defaultValue={x?.title} />
      </div>
      <div className="field">
        <label htmlFor={`${p}-owner`}>Owner with a portal account</label>
        <select id={`${p}-owner`} name="owner_id" defaultValue={x?.owner_id ?? ""}>
          <option value="">None</option>
          {d.people.map((pp) => <option key={pp.id} value={pp.id}>{pp.display_name}</option>)}
        </select>
      </div>
      <div className="field">
        <label htmlFor={`${p}-oname`}>Or the owner&apos;s name, if they have no account</label>
        <input id={`${p}-oname`} name="owner_name" maxLength={120} defaultValue={x?.owner_name ?? ""} />
      </div>
      <div className="field">
        <label htmlFor={`${p}-due`}>Due</label>
        <input id={`${p}-due`} name="due_on" type="date" required defaultValue={x?.due_on} />
      </div>
      <div className="field">
        <label htmlFor={`${p}-item`}>Agenda item (optional)</label>
        <select id={`${p}-item`} name="agenda_item_id" defaultValue={x?.agenda_item_id ?? ""}>
          <option value="">None</option>
          {d.items.map((i) => <option key={i.id} value={i.id}>{i.title}</option>)}
        </select>
      </div>
      <div className="form-actions"><SubmitButton label={x ? "Save action item" : "Add action item"} pendingLabel="Saving…" className="btn btn-secondary" /></div>
    </form>
  );
}

// Criterion 19: everyone who reads sees the approval history; only managers see every change.
function History({ d, manages }: { d: Loaded; manages: boolean }) {
  const approvals = d.history.filter((h) => APPROVAL_ACTIONS.includes(h.action));
  const row = (h: Loaded["history"][number]) => {
    const t = typeof h.details.title === "string" ? `: ${h.details.title}` : "";
    const v = typeof h.details.version === "number" ? ` (version ${h.details.version})` : "";
    const on = typeof h.details.approved_on === "string" ? ` on ${dayText(h.details.approved_on)}` : "";
    const forPresident = h.details.for_president === true ? " for the President" : "";
    const counts = h.details.counts as VoteCounts | undefined;
    const vote = h.action === "vote_recorded" && typeof h.details.voted_on === "string" && counts
      ? `, vote on ${dayText(h.details.voted_on)}: ${resultLine(String(h.details.result), counts)} ${countsText(counts)}` : "";
    return (
      <li key={h.id}>
        {HISTORY_LABELS[h.action] ?? h.action}{t}{v}{on}{vote}. {d.name(h.changed_by)}{forPresident}, {when(h.changed_at)}.
        {h.note && <span className="cell-sub"> {h.note}</span>}
      </li>
    );
  };
  return (
    <section className="section" aria-labelledby="history-h" id="history">
      <h2 id="history-h">Approval history</h2>
      {approvals.length === 0 ? <p>No approvals recorded yet.</p> : <ul>{approvals.map(row)}</ul>}
      {manages && (
        <details className="no-print">
          <summary>All changes ({d.history.length})</summary>
          <ul>{d.history.map(row)}</ul>
        </details>
      )}
    </section>
  );
}
