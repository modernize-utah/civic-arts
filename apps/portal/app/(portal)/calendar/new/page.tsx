import { Breadcrumb } from "@mc/portal-core/components/Breadcrumb";
import { fieldClass, formActionsClass, formGridClass, hintClass, selectClass } from "@mc/portal-core/ui-classes";
import { Notice } from "@mc/portal-core/components/Notice";
import { SubmitButton } from "@mc/portal-core/components/SubmitButton";
import { getAccess } from "@/lib/data/client";
import { calendarLists, calendarSettings, proposableOrgs } from "@/lib/calendar/data";
import { addEvent } from "../actions";
import { EventFields } from "../EventFields";

export const metadata = { title: "Add an event" };

// Part B.6: administrators add for any organization or partner, Tentative or Confirmed; AO leaders propose for their
// own AOs, always Tentative.
export default async function NewEventPage({ searchParams }: { searchParams: Promise<{ msg?: string }> }) {
  const s = await searchParams;
  const crumbs = [{ label: "Calendar", href: "/calendar" }, { label: "Add an event" }];
  const [access, settings] = await Promise.all([getAccess(), calendarSettings()]);
  if (!access || !settings) {
    return (
      <>
        <Breadcrumb items={crumbs} />
        <h1>Add an event</h1>
        <Notice msg="calendar-no-access" />
      </>
    );
  }
  const lists = await calendarLists();
  const mine = access.is_admin ? null : await proposableOrgs(access.memberships, lists.orgs);
  const orgs = mine ? lists.orgs.filter((o) => mine.includes(o.id)) : lists.orgs;
  return (
    <>
      <Breadcrumb items={crumbs} />
      <h1>Add an event</h1>
      <Notice msg={s.msg} />
      {orgs.length === 0 ? (
        <p>You can see the calendar, but you do not lead an organization that can add events. Ask the Executive Director.</p>
      ) : (
        <form action={addEvent} data-ui="form form-grid" className={formGridClass}>
          {!access.is_admin && <p data-ui="hint" className={hintClass + " field-wide"}>Your event is added as Tentative. An administrator confirms it.</p>}
          <EventFields orgs={orgs} partners={access.is_admin ? lists.partners : []} venues={lists.venues} isAdmin={access.is_admin} />
          {access.is_admin && (
            <div data-ui="field" className={fieldClass}>
              <label htmlFor="ev-status">Status</label>
              <select id="ev-status" name="status" defaultValue="tentative" className={selectClass}>
                <option value="tentative">Tentative</option>
                <option value="confirmed">Confirmed (copied to Google)</option>
              </select>
            </div>
          )}
          <div data-ui="form-actions" className={formActionsClass}>
            <SubmitButton label="Add event" pendingLabel="Adding…" />
          </div>
        </form>
      )}
    </>
  );
}
