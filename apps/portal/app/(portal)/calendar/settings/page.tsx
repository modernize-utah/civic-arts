import { Breadcrumb } from "@/components/Breadcrumb";
import { Notice } from "@/components/Notice";
import { SubmitButton } from "@/components/SubmitButton";
import { getAccess } from "@/lib/data/client";
import { calendarLists, calendarSettings } from "@/lib/calendar/data";
import { configured, isProduction } from "@/lib/calendar/google";
import { addPartner, saveSettings, saveVenueCalendar, setPartnerRetired } from "../actions";

export const metadata = { title: "Calendar settings" };

// Step 14 Parts B.3, B.5 and D: administrators keep the Google calendar IDs, the marketing planner address, the
// calendar partners, and the Paused or On switch for sending to Google.
export default async function CalendarSettingsPage({ searchParams }: { searchParams: Promise<{ msg?: string }> }) {
  const s = await searchParams;
  const crumbs = [{ label: "Calendar", href: "/calendar" }, { label: "Calendar settings" }];
  const [access, settings] = await Promise.all([getAccess(), calendarSettings()]);
  if (!access?.is_admin || !settings) {
    return (
      <>
        <Breadcrumb items={crumbs} />
        <h1>Calendar settings</h1>
        <Notice msg="admin-only" />
      </>
    );
  }
  const lists = await calendarLists();
  const testCalendar = Boolean(process.env.GOOGLE_CALENDAR_TEST_ID);

  return (
    <>
      <Breadcrumb items={crumbs} />
      <h1>Calendar settings</h1>
      <Notice msg={s.msg} />

      <section aria-labelledby="google-h" className="section">
        <h2 id="google-h">Google</h2>
        <ul>
          <li>Service account on this site: {configured() ? "set up" : "not set up yet"}.</li>
          <li>
            {isProduction()
              ? "This is production: copies go to the real calendars below."
              : testCalendar
                ? "This is not production: every copy goes to the one test calendar, never to the real calendars."
                : "This is not production and no test calendar is set, so nothing is sent."}
          </li>
        </ul>
        <form action={saveSettings} className="form form-grid">
          <input type="hidden" name="updated_at" value={settings.updated_at} />
          <div className="field field-wide">
            <label className="check">
              <input type="checkbox" name="google_sync_on" defaultChecked={settings.google_sync_on} /> Send Confirmed events to Google (off means
              Paused)
            </label>
          </div>
          <div className="field">
            <label htmlFor="caswj-cal">CASWJ Events calendar ID</label>
            <input id="caswj-cal" name="caswj_events_calendar_id" maxLength={255} defaultValue={settings.caswj_events_calendar_id ?? ""} />
          </div>
          <div className="field">
            <label htmlFor="mkt-url">Marketing timeline planner address (https)</label>
            <input id="mkt-url" name="marketing_planner_url" type="url" maxLength={500} defaultValue={settings.marketing_planner_url ?? ""} />
            <p className="hint">Until it is set, the Plan marketing links are hidden.</p>
          </div>
          <div className="form-actions">
            <SubmitButton label="Save settings" pendingLabel="Saving…" />
          </div>
        </form>
      </section>

      <section aria-labelledby="venues-h" className="section" id="venues">
        <h2 id="venues-h">Venue Google calendars</h2>
        <p className="hint">
          The calendar ID is under the calendar&apos;s Settings in Google Calendar, Integrate calendar. Share the calendar with the portal&apos;s
          service account with &quot;Make changes to events&quot;. A venue with no calendar gets no copy; CASWJ Events always does.
        </p>
        <div className="table-wrap">
          <table className="table">
            <thead>
              <tr>
                <th scope="col">Venue</th>
                <th scope="col">Google calendar ID</th>
              </tr>
            </thead>
            <tbody>
              {lists.venues
                .filter((v) => !v.retired_at)
                .map((v) => (
                  <tr key={v.id}>
                    <td>{v.name}</td>
                    <td>
                      <form action={saveVenueCalendar} className="inline-form">
                        <input type="hidden" name="id" value={v.id} />
                        <label className="visually-hidden" htmlFor={`vc-${v.id}`}>
                          Google calendar ID for {v.name}
                        </label>
                        <input id={`vc-${v.id}`} name="google_calendar_id" maxLength={255} defaultValue={v.google_calendar_id ?? ""} />
                        <SubmitButton label="Save" pendingLabel="Saving…" className="btn btn-secondary btn-small" />
                      </form>
                    </td>
                  </tr>
                ))}
            </tbody>
          </table>
        </div>
      </section>

      <section aria-labelledby="partners-h" className="section" id="partners">
        <h2 id="partners-h">Calendar partners</h2>
        <p className="hint">Groups that hold events with CASWJ but are not organizations in the portal (for example Sky Island Quartet). Used only on the Calendar.</p>
        <ul>
          {lists.partners.map((p) => (
            <li key={p.id}>
              <form action={setPartnerRetired} className="inline-form">
                {p.name} ({p.short_name}){p.retired_at ? ", retired" : ""}
                <input type="hidden" name="id" value={p.id} />
                <input type="hidden" name="retire" value={p.retired_at ? "false" : "true"} />
                <SubmitButton label={p.retired_at ? "Restore" : "Retire"} pendingLabel="Saving…" className="btn btn-secondary btn-small" />
              </form>
            </li>
          ))}
        </ul>
        <form action={addPartner} className="form form-grid">
          <div className="field">
            <label htmlFor="pt-name">Partner name</label>
            <input id="pt-name" name="name" required maxLength={120} />
          </div>
          <div className="field">
            <label htmlFor="pt-short">Short name</label>
            <input id="pt-short" name="short_name" required maxLength={20} />
          </div>
          <div className="form-actions">
            <SubmitButton label="Add partner" pendingLabel="Adding…" className="btn btn-secondary" />
          </div>
        </form>
      </section>
    </>
  );
}
