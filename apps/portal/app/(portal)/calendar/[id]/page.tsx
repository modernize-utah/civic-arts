import { Breadcrumb } from "@/components/Breadcrumb";
import { Badge, Notice, ProblemMessage } from "@/components/Notice";
import { SubmitButton } from "@/components/SubmitButton";
import { getAccess } from "@/lib/data/client";
import { when } from "@/lib/admin/history";
import {
  calendarLists,
  calendarSettings,
  eventHistory,
  getEvent,
  proposableOrgs,
  syncRecords,
} from "@/lib/calendar/data";
import {
  dateRange,
  ownerOf,
  portalWeek,
  STATUS_LABEL,
  STATUS_TONE,
  SYNC_LABEL,
  syncState,
  timesLabel,
  venueText,
} from "@/lib/calendar/format";
import { removeEvent, retrySync, saveEvent, setStatus } from "../actions";
import { EventFields } from "../EventFields";

export const metadata = { title: "Calendar event" };

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

const ACTION_TEXT: Record<string, string> = {
  added: "Added",
  imported: "Imported from the sheet",
  changed: "Changed",
  confirmed: "Confirmed",
  tentative: "Set back to Tentative",
  cancelled: "Cancelled",
  removed: "Removed",
};

// Part A.8: the event page. All fields, notes, status, the Google state per calendar (administrators), and the
// change history (LST-02).
export default async function EventPage({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ msg?: string }> }) {
  const [{ id }, s] = await Promise.all([params, searchParams]);
  const crumbs = (name: string) => [{ label: "Calendar", href: "/calendar" }, { label: name }];
  const [access, settings] = await Promise.all([getAccess(), calendarSettings()]);
  const e = access && settings && UUID.test(id) ? await getEvent(id) : null;
  if (!access || !settings || !e) {
    return (
      <>
        <Breadcrumb items={crumbs("Event")} />
        <h1>Event</h1>
        <Notice msg={settings ? "calendar-not-found" : "calendar-no-access"} />
      </>
    );
  }
  const isAdmin = access.is_admin;
  const [lists, history, sync] = await Promise.all([calendarLists(), eventHistory(id), isAdmin ? syncRecords([id]) : Promise.resolve([])]);
  const owner = ownerOf(e, lists.orgs, lists.partners);
  const mine = isAdmin ? null : await proposableOrgs(access.memberships, lists.orgs);
  const canEdit = !e.removed_at && (isAdmin || (mine!.includes(e.organization_id ?? "") && e.status !== "cancelled"));
  const editOrgs = mine ? lists.orgs.filter((o) => mine.includes(o.id)) : lists.orgs;
  const marketing = settings.marketing_planner_url;
  const state = syncState(e, sync);
  const venueCal = lists.venues.find((v) => v.id === e.venue_id)?.google_calendar_id ?? null;

  return (
    <>
      <Breadcrumb items={crumbs(e.name)} />
      <h1>{e.name}</h1>
      <Notice msg={s.msg} />
      {e.removed_at && <Notice msg="calendar-removed" />}

      <section aria-labelledby="details-h" className="section">
        <h2 id="details-h">Details</h2>
        <dl className="details">
          <dt>Organization</dt>
          <dd>{owner?.name ?? ""}</dd>
          <dt>Dates</dt>
          <dd>
            {dateRange(e.start_date, e.end_date)}, {e.start_date.slice(0, 4)} (week {portalWeek(e.start_date)})
          </dd>
          <dt>Time</dt>
          <dd>{timesLabel(e.start_time, e.end_time)}</dd>
          <dt>Venue</dt>
          <dd>{venueText(e, lists.venues) || "Not set"}</dd>
          <dt>Status</dt>
          <dd>
            <Badge tone={STATUS_TONE[e.status]}>{STATUS_LABEL[e.status]}</Badge>
            {e.changed_after_confirm && <span className="hint"> Changed after confirming: an administrator confirms the change.</span>}
          </dd>
          <dt>Notes</dt>
          <dd className="history-text">{e.notes ?? "None"}</dd>
        </dl>
        {marketing && (
          <p>
            <a href={marketing} target="_blank" rel="noopener noreferrer">
              Plan marketing
            </a>
          </p>
        )}
      </section>

      {isAdmin && !e.removed_at && (
        <section aria-labelledby="status-h" className="section">
          <h2 id="status-h">Status</h2>
          <p className="hint">Only Confirmed events are copied to Google. Cancelling removes the Google copies; the event stays here, marked Cancelled.</p>
          <div className="inline-form">
            {(["confirmed", "tentative", "cancelled"] as const)
              .filter((st) => st !== e.status || (st === "confirmed" && e.changed_after_confirm))
              .map((st) => (
                <form key={st} action={setStatus}>
                  <input type="hidden" name="id" value={e.id} />
                  <input type="hidden" name="row_version" value={e.row_version} />
                  <input type="hidden" name="status" value={st} />
                  <SubmitButton
                    label={st === "confirmed" ? (e.changed_after_confirm ? "Confirm the change" : "Confirm") : st === "tentative" ? "Set back to Tentative" : "Cancel event"}
                    pendingLabel="Saving…"
                    className={st === "confirmed" ? "btn btn-primary" : "btn btn-secondary"}
                  />
                </form>
              ))}
          </div>
        </section>
      )}

      {isAdmin && (
        <section aria-labelledby="google-h" className="section" id="google">
          <h2 id="google-h">Google calendars</h2>
          <p>
            <Badge tone={state === "sent" ? "good" : state === "problem" ? "bad" : state === "waiting" ? "warn" : "muted"}>{SYNC_LABEL[state]}</Badge>
            {!settings.google_sync_on && <span className="hint"> Sending to Google is Paused (Calendar settings).</span>}
          </p>
          <ul>
            <li>Venue calendar: {venueCal ? "yes" : "this venue has no Google calendar, so only CASWJ Events gets a copy"}</li>
            {sync.map((r) => (
              <li key={r.target}>
                {r.target === "venue" ? "Venue calendar" : "CASWJ Events"}:{" "}
                {r.last_problem ? (
                  <ProblemMessage as="p">
                    {r.last_problem} ({r.last_problem_at ? when(r.last_problem_at) : ""})
                  </ProblemMessage>
                ) : r.cancelled ? (
                  `copy cancelled ${r.last_sent_at ? when(r.last_sent_at) : ""}`
                ) : (
                  `sent ${r.last_sent_at ? when(r.last_sent_at) : ""}${r.sent_version === e.row_version ? "" : ", older version: waiting"}`
                )}
              </li>
            ))}
          </ul>
          {settings.google_sync_on && (state === "problem" || state === "waiting") && (
            <form action={retrySync}>
              <input type="hidden" name="id" value={e.id} />
              <SubmitButton label="Try again" pendingLabel="Sending…" className="btn btn-secondary" />
            </form>
          )}
        </section>
      )}

      {canEdit && (
        <section aria-labelledby="edit-h" className="section" id="edit">
          <h2 id="edit-h">Change this event</h2>
          {!isAdmin && e.status === "confirmed" && (
            <p className="hint">This event is Confirmed. Saving a change sets it back to Tentative until an administrator confirms it.</p>
          )}
          <form action={saveEvent} className="form form-grid">
            <input type="hidden" name="id" value={e.id} />
            <input type="hidden" name="row_version" value={e.row_version} />
            <input type="hidden" name="was_status" value={e.status} />
            <EventFields e={e} orgs={editOrgs} partners={isAdmin ? lists.partners : []} venues={lists.venues} isAdmin={isAdmin} />
            <div className="form-actions">
              <SubmitButton label="Save changes" pendingLabel="Saving…" />
            </div>
          </form>
        </section>
      )}

      {isAdmin && !e.removed_at && (
        <section aria-labelledby="remove-h" className="section" id="remove">
          <h2 id="remove-h">Remove a wrong entry</h2>
          <p className="hint">For an event entered by mistake. It leaves the calendar but stays in the history with the reason. To call an event off, cancel it instead.</p>
          <form action={removeEvent} className="inline-form">
            <input type="hidden" name="id" value={e.id} />
            <input type="hidden" name="row_version" value={e.row_version} />
            <div className="field">
              <label htmlFor="rm-reason">Reason</label>
              <input id="rm-reason" name="reason" required maxLength={1000} />
            </div>
            <SubmitButton label="Remove event" pendingLabel="Removing…" className="btn btn-secondary" />
          </form>
        </section>
      )}

      <section aria-labelledby="history-h" className="section">
        <h2 id="history-h">Change history</h2>
        <ol className="history">
          {history.map((h) => (
            <li key={h.id}>
              {ACTION_TEXT[h.action] ?? h.action} by {h.who}, {when(h.changed_at)}
              {h.reason ? `. ${h.action === "removed" ? "Reason" : "Note"}: ${h.reason}` : ""}
            </li>
          ))}
        </ol>
      </section>
    </>
  );
}
