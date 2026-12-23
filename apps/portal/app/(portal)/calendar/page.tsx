import Link from "next/link";
import { chipClass, chipRowClass, fieldClass, filtersClass, hintClass, inlineFormClass, sectionClass, tableWrapClass, selectClass, tableClass, monthHeadClass, monthNavClass, monthPhoneListClass, calendarEmbedClass } from "@mc/portal-core/ui-classes";
import { buttonVariants } from "@mc/ui";
import { Breadcrumb } from "@mc/portal-core/components/Breadcrumb";
import { Badge, Notice, ProblemMessage } from "@mc/portal-core/components/Notice";
import { SubmitButton } from "@mc/portal-core/components/SubmitButton";
import { ChipGroup, FilterForm } from "@mc/portal-core/components/ChipGroup";
import { getAccess } from "@/lib/data/client";
import { findOrgByRoute, orgRouteKey } from "@mc/portal-core/org-slug";
import {
  calendarLists,
  calendarSettings,
  eventYears,
  listEvents,
  openImports,
  proposableOrgs,
  syncRecords,
  type CalOrg,
  type CalPartner,
  type CalVenue,
  type SeasonEvent,
} from "@/lib/calendar/data";
import {
  dateRange,
  groupByMonth,
  MONTH_NAMES,
  portalWeek,
  STATUS_LABEL,
  STATUS_TONE,
  SYNC_LABEL,
  ownerOf,
  syncState,
  venueText,
  type SyncState,
} from "@/lib/calendar/format";
import { dismissImport, sendWaiting } from "./actions";
import { MonthGrid, type GridEvent } from "./MonthGrid";

export const metadata = { title: "Calendar" };

type Search = {
  msg?: string;
  view?: string;
  year?: string;
  month?: string;
  org?: string | string[];
  venue?: string;
  status?: string;
  added?: string;
  skipped?: string;
  failed?: string;
};

const SYNC_TONE: Record<SyncState, "good" | "warn" | "bad" | "muted"> = { sent: "good", waiting: "warn", problem: "bad", "not-sent": "muted" };

// The Google embed (Part A.6): CASWJ Events, every venue calendar, and US holidays, America/Denver, weeks from Sunday.
function embedUrl(caswj: string | null, venues: CalVenue[]): string | null {
  const ids = [caswj, ...venues.filter((v) => !v.retired_at && v.google_calendar_id).map((v) => v.google_calendar_id)].filter(
    (x): x is string => Boolean(x),
  );
  if (ids.length === 0) return null;
  const p = new URLSearchParams({ ctz: "America/Denver", wkst: "1", mode: "MONTH", showPrint: "0" });
  for (const id of [...new Set(ids)]) p.append("src", id);
  p.append("src", "en.usa#holiday@group.v.calendar.google.com");
  return `https://calendar.google.com/calendar/embed?${p}`;
}

// Step 14 Part A (docs/tasks/task-14-calendar-criteria.md): the combined season calendar for administrators,
// CASWJ staff and AO leaders. The database decides who sees it: the settings row comes back only for them.
export default async function CalendarPage({ searchParams }: { searchParams: Promise<Search> }) {
  const s = await searchParams;
  const [access, settings] = await Promise.all([getAccess(), calendarSettings()]);
  if (!settings) {
    return (
      <>
        <Breadcrumb items={[{ label: "Calendar" }]} />
        <h1>Calendar</h1>
        <Notice msg="calendar-no-access" />
      </>
    );
  }
  const isAdmin = Boolean(access?.is_admin);
  const [lists, years] = await Promise.all([calendarLists(), eventYears()]);
  const canAdd = isAdmin || (await proposableOrgs(access?.memberships ?? [], lists.orgs)).length > 0;
  const yearChoices = [...new Set([2027, ...years])].sort((a, b) => a - b);
  const year = yearChoices.includes(Number(s.year)) ? Number(s.year) : 2027;
  const view = s.view === "month" || s.view === "google" ? s.view : "list";
  const status = ["tentative", "confirmed", "cancelled", "all"].includes(s.status ?? "") ? s.status! : "";
  const orgFilter = new Set(
    (Array.isArray(s.org) ? s.org : s.org ? [s.org] : [])
      .filter(Boolean)
      .map((param) => findOrgByRoute(lists.orgs, param)?.id ?? param),
  );
  const venueFilter = lists.venues.some((v) => v.id === s.venue) ? s.venue! : "";

  const all = await listEvents(year);
  const events = all.filter(
    (e) =>
      (orgFilter.size === 0 || orgFilter.has((e.organization_id ?? e.partner_id)!)) &&
      (!venueFilter || e.venue_id === venueFilter) &&
      (status === "all" ? true : status ? e.status === status : e.status !== "cancelled"),
  );
  const sync = isAdmin ? await syncRecords(all.map((e) => e.id)) : [];
  const imports = isAdmin ? (await openImports()).filter((i) => !i.dismissed_at && (i.rows_failed > 0 || i.rows_skipped > 0)) : [];
  const stateOf = (e: SeasonEvent) => syncState(e, sync.filter((r) => r.event_id === e.id));
  const waiting = isAdmin ? all.filter((e) => ["waiting", "problem"].includes(stateOf(e))).length : 0;
  const marketing = settings.marketing_planner_url;
  const owners = [...lists.orgs, ...lists.partners.filter((p) => !p.retired_at || orgFilter.has(p.id))];
  const query = {
    view,
    year: String(year),
    venue: venueFilter,
    status,
  };
  const monthNo = Math.min(12, Math.max(1, Number(s.month) || (year === new Date().getFullYear() ? new Date().getMonth() + 1 : 1)));
  const monthKey = `${year}-${String(monthNo).padStart(2, "0")}`;
  const qs = (extra: Record<string, string>) => {
    const p = new URLSearchParams({ ...query, ...extra });
    for (const o of orgFilter) {
      const org = lists.orgs.find((row) => row.id === o);
      p.append("org", org ? orgRouteKey(org) : o);
    }
    return `/calendar?${p}`;
  };

  const listProps = { year, events, lists, isAdmin, marketing, stateOf };

  return (
    <>
      <Breadcrumb items={[{ label: "Calendar" }]} />
      <div className="mb-6 flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <h1>Calendar</h1>
        <div className="actions">
          {canAdd && (
            <Link href="/calendar/new" className={buttonVariants({ variant: "default" })}>
              Add an event
            </Link>
          )}
          {isAdmin && (
            <>
              <Link href="/calendar/import" className={buttonVariants({ variant: "outline" })}>
                Import events
              </Link>
              <Link href="/calendar/settings" className={buttonVariants({ variant: "outline" })}>
                Calendar settings
              </Link>
            </>
          )}
        </div>
      </div>
      <p data-ui="hint" className={hintClass}>
        Every organization&apos;s season events in one place, to plan venues and avoid clashes. AO leaders add or change their own
        organization&apos;s events as Tentative; administrators confirm them. Confirmed events are copied to the venue&apos;s Google
        calendar and to CASWJ Events. Week numbers run Sunday to Saturday; week 1 contains January 1.
      </p>
      {marketing && (
        <p>
          <a href={marketing} target="_blank" rel="noopener noreferrer">
            Marketing timeline planner
          </a>
        </p>
      )}
      <Notice msg={s.msg} />
      {s.msg === "calendar-imported" && (
        <p role="status">
          {Number(s.added) || 0} added, {Number(s.skipped) || 0} skipped as duplicates, {Number(s.failed) || 0} not imported.
        </p>
      )}

      {imports.length > 0 && (
        <section aria-labelledby="imports-h" data-ui="section" className={sectionClass} id="imports">
          <h2 id="imports-h">Import problems</h2>
          {imports.map((i) => (
            <ProblemMessage key={i.id}>
              <p>
                {i.file_name}, {new Date(i.imported_at).toLocaleDateString("en-US", { timeZone: "America/Denver" })}: {i.rows_added} added,{" "}
                {i.rows_skipped} skipped, {i.rows_failed} not imported.
              </p>
              <ul>
                {i.problems.map((p, n) => (
                  <li key={n}>
                    Row {p.row}: {p.reason === "duplicate" ? "already in the portal (skipped)" : p.reason}
                  </li>
                ))}
              </ul>
              <form action={dismissImport}>
                <input type="hidden" name="id" value={i.id} />
                <SubmitButton label="Dismiss" pendingLabel="Dismissing…" variant="outline" size="sm" />
              </form>
            </ProblemMessage>
          ))}
        </section>
      )}

      <FilterForm prefetch={false} action="/calendar" key={JSON.stringify(s)} data-ui="filters" className={filtersClass} role="search">
        <ChipGroup
          legend="View"
          name="view"
          action="/calendar"
          query={query}
          value={view}
          options={[
            { value: "list", label: "List" },
            { value: "month", label: "Month" },
            { value: "google", label: "Google calendars" },
          ]}
        />
        <div data-ui="field" className={fieldClass}>
          <label htmlFor="filter-year">Year</label>
          <select id="filter-year" name="year" defaultValue={String(year)} className={selectClass}>
            {yearChoices.map((y) => (
              <option key={y} value={y}>
                {y}
              </option>
            ))}
          </select>
        </div>
        <div data-ui="field" className={fieldClass}>
          <label htmlFor="filter-venue">Venue</label>
          <select id="filter-venue" name="venue" defaultValue={venueFilter} className={selectClass}>
            <option value="">All venues</option>
            {lists.venues
              .filter((v) => !v.retired_at)
              .map((v) => (
                <option key={v.id} value={v.id}>
                  {v.name}
                </option>
              ))}
          </select>
        </div>
        <ChipGroup
          legend="Status"
          name="status"
          action="/calendar"
          query={query}
          value={status}
          options={[
            { value: "", label: "Tentative and Confirmed" },
            { value: "tentative", label: "Tentative" },
            { value: "confirmed", label: "Confirmed" },
            { value: "cancelled", label: "Cancelled" },
            { value: "all", label: "All" },
          ]}
        />
        <fieldset data-ui="field chip-group" className={fieldClass + " m-0 min-w-0 flex-[0_1_auto] border-0 p-0"}>
          <legend>Organizations (none ticked shows all)</legend>
          <div data-ui="chip-row" className={chipRowClass}>
            {owners.map((o) => (
              <label key={o.id} data-ui="chip" className={chipClass}>
                <input type="checkbox" name="org" value={"slug" in o && o.slug ? orgRouteKey(o) : o.id} defaultChecked={orgFilter.has(o.id)} className="sr-only" />
                {o.short_name.length <= 8 ? o.short_name : o.name}
              </label>
            ))}
          </div>
        </fieldset>
        {view === "month" && <input type="hidden" name="month" value={monthNo} />}
        <SubmitButton label="Filter" pendingLabel="Filtering…" variant="outline" />
      </FilterForm>

      {isAdmin && waiting > 0 && (
        <form action={sendWaiting} data-ui="inline-form" className={inlineFormClass}>
          <input type="hidden" name="year" value={year} />
          <p>
            Google calendars: {waiting} Confirmed {waiting === 1 ? "event is" : "events are"} waiting to be sent or {waiting === 1 ? "has" : "have"} a problem.{" "}
            {settings.google_sync_on ? "" : "Sending to Google is Paused (Calendar settings)."}
          </p>
          {settings.google_sync_on && <SubmitButton label="Send to Google now" pendingLabel="Sending…" variant="outline" size="sm" />}
        </form>
      )}

      {view === "list" && <EventList {...listProps} />}

      {view === "month" && (
        <section aria-labelledby="month-h" data-ui="section" className={sectionClass} id="month">
          <div className={monthHeadClass}>
            <h2 id="month-h">
              {MONTH_NAMES[monthNo - 1]} {year}
            </h2>
            <nav aria-label="Months" className={monthNavClass}>
              {monthNo > 1 && (
                <Link href={qs({ month: String(monthNo - 1) })} className={buttonVariants({ variant: "outline", size: "sm" })}>
                  Previous month
                </Link>
              )}
              {monthNo < 12 && (
                <Link href={qs({ month: String(monthNo + 1) })} className={buttonVariants({ variant: "outline", size: "sm" })}>
                  Next month
                </Link>
              )}
            </nav>
          </div>
          {/* Below 768px the Month view shows the list instead (Part A.5). */}
          <div className={monthPhoneListClass}>
            <EventList
              {...listProps}
              events={events.filter((e) => e.start_date.slice(0, 7) <= monthKey && e.end_date.slice(0, 7) >= monthKey)}
              nested
            />
          </div>
          <MonthGrid
            year={year}
            month={monthNo}
            events={events.map(
              (e): GridEvent => ({
                id: e.id,
                name: e.name,
                owner: ownerOf(e, lists.orgs, lists.partners)?.short_name ?? "",
                ownerName: ownerOf(e, lists.orgs, lists.partners)?.name ?? "",
                start_date: e.start_date,
                end_date: e.end_date,
                status: e.status,
              }),
            )}
          />
        </section>
      )}

      {view === "google" && (
        <section aria-labelledby="google-h" data-ui="section" className={sectionClass} id="google">
          <h2 id="google-h">Google calendars</h2>
          <p>Backup view from Google. Weekly rehearsals and room bookings are here.</p>
          {(() => {
            const src = embedUrl(settings.caswj_events_calendar_id, lists.venues);
            return src ? (
              <iframe src={src} title="CASWJ Google calendars" className={calendarEmbedClass} loading="lazy" />
            ) : (
              <p>No Google calendars are set yet. An administrator adds them in Calendar settings.</p>
            );
          })()}
          <p data-ui="hint" className={hintClass}>Ask the Executive Director for access to a calendar you cannot see.</p>
        </section>
      )}
    </>
  );
}

// Part A.4: TBL-01 grouped by month (TBL-06 on phones through the .table-wrap rule).
function EventList({
  year,
  events,
  lists,
  isAdmin,
  marketing,
  stateOf,
  nested = false,
}: {
  year: number;
  events: SeasonEvent[];
  lists: { orgs: CalOrg[]; partners: CalPartner[]; venues: CalVenue[] };
  isAdmin: boolean;
  marketing: string | null;
  stateOf: (e: SeasonEvent) => SyncState;
  nested?: boolean;
}) {
  const body = (
    <>
        {events.length === 0 && <p>No events match.</p>}
        {groupByMonth(events).map((g) => (
          <div key={g.key}>
            <h3>{g.label}</h3>
            <div data-ui="table-wrap" className={tableWrapClass}>
              <table className={tableClass} data-ui="table">
                <caption className="sr-only">
                  {g.label}, {g.events.length} {g.events.length === 1 ? "event" : "events"}
                </caption>
                <thead>
                  <tr>
                    <th scope="col">Dates</th>
                    <th scope="col">Week</th>
                    <th scope="col">Organization</th>
                    <th scope="col">Event</th>
                    <th scope="col">Venue</th>
                    <th scope="col">Status</th>
                    {isAdmin && <th scope="col">Google</th>}
                    {marketing && (
                      <th scope="col">
                        <span className="sr-only">Marketing</span>
                      </th>
                    )}
                  </tr>
                </thead>
                <tbody>
                  {g.events.map((e) => {
                    const o = ownerOf(e, lists.orgs, lists.partners);
                    const st = stateOf(e);
                    return (
                      <tr key={e.id}>
                        <td>{dateRange(e.start_date, e.end_date)}</td>
                        <td className="num">{portalWeek(e.start_date)}</td>
                        <td>{o?.name ?? ""}</td>
                        <td>
                          <Link href={`/calendar/${e.id}`}>{e.name}</Link>
                          {e.changed_after_confirm && <div data-ui="hint" className={hintClass}>Changed after confirming</div>}
                        </td>
                        <td>{venueText(e, lists.venues)}</td>
                        <td>
                          <Badge tone={STATUS_TONE[e.status]}>{STATUS_LABEL[e.status]}</Badge>
                        </td>
                        {isAdmin && (
                          <td>
                            <Badge tone={SYNC_TONE[st]}>{SYNC_LABEL[st]}</Badge>
                          </td>
                        )}
                        {marketing && (
                          <td>
                            <a href={marketing} target="_blank" rel="noopener noreferrer" aria-label={`Plan marketing for ${e.name}`}>
                              Plan marketing
                            </a>
                          </td>
                        )}
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        ))}
    </>
  );
  // In the Month view on phones, the list sits inside the month section (no second heading).
  if (nested) return body;
  return (
    <section aria-labelledby="list-h" data-ui="section" className={sectionClass} id="list">
      <h2 id="list-h">
        {year}, {events.length} {events.length === 1 ? "event" : "events"}
      </h2>
      {body}
    </section>
  );
}
