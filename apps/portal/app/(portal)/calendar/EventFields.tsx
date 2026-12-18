import { MAX_NAME, MAX_NOTES, MAX_VENUE_NOTE, NOTES_HINT } from "@/lib/calendar/format";
import { fieldClass, hintClass, selectClass, inputClass, textareaClass } from "@mc/portal-core/ui-classes";
import type { CalOrg, CalPartner, CalVenue, SeasonEvent } from "@/lib/calendar/data";

// The event's fields (Part B.1), for adding and changing. Administrators choose any organization or partner; AO leaders
// only their own AOs. The database checks every field and who may save it again.
export function EventFields({
  e,
  orgs,
  partners,
  venues,
  isAdmin,
}: {
  e?: SeasonEvent;
  orgs: CalOrg[];
  partners: CalPartner[];
  venues: CalVenue[];
  isAdmin: boolean;
}) {
  const owner = e ? (e.organization_id ? `org:${e.organization_id}` : `partner:${e.partner_id}`) : "";
  const shownPartners = partners.filter((p) => !p.retired_at || p.id === e?.partner_id);
  const shownVenues = venues.filter((v) => !v.retired_at || v.id === e?.venue_id);
  return (
    <>
      <div data-ui="field" className={fieldClass}>
        <label htmlFor="ev-owner">Organization</label>
        <select id="ev-owner" name="owner" required defaultValue={owner} className={selectClass}>
          <option value="" disabled>
            Choose
          </option>
          {orgs.map((o) => (
            <option key={o.id} value={`org:${o.id}`}>
              {o.name}
            </option>
          ))}
          {isAdmin && shownPartners.length > 0 && (
            <optgroup label="Calendar partners">
              {shownPartners.map((p) => (
                <option key={p.id} value={`partner:${p.id}`}>
                  {p.name}
                </option>
              ))}
            </optgroup>
          )}
        </select>
      </div>
      <div data-ui="field" className={fieldClass}>
        <label htmlFor="ev-name">Event name</label>
        <input id="ev-name" name="name" required maxLength={MAX_NAME} defaultValue={e?.name} className={inputClass} />
      </div>
      <div data-ui="field" className={fieldClass}>
        <label htmlFor="ev-start">Start date</label>
        <input id="ev-start" name="start_date" type="date" required defaultValue={e?.start_date} className={inputClass} />
      </div>
      <div data-ui="field" className={fieldClass}>
        <label htmlFor="ev-end">End date (for a run of days)</label>
        <input id="ev-end" name="end_date" type="date" defaultValue={e && e.end_date !== e.start_date ? e.end_date : undefined} className={inputClass} />
      </div>
      <div data-ui="field" className={fieldClass}>
        <label htmlFor="ev-st">Start time (blank for all day)</label>
        <input id="ev-st" name="start_time" type="time" defaultValue={e?.start_time?.slice(0, 5)} className={inputClass} />
      </div>
      <div data-ui="field" className={fieldClass}>
        <label htmlFor="ev-et">End time (optional)</label>
        <input id="ev-et" name="end_time" type="time" defaultValue={e?.end_time?.slice(0, 5)} className={inputClass} />
      </div>
      <div data-ui="field" className={fieldClass}>
        <label htmlFor="ev-venue">Venue</label>
        <select id="ev-venue" name="venue_id" defaultValue={e?.venue_id ?? ""} className={selectClass}>
          <option value="">Not on the list (describe it in Venue note)</option>
          {shownVenues.map((v) => (
            <option key={v.id} value={v.id}>
              {v.name}
            </option>
          ))}
        </select>
      </div>
      <div data-ui="field" className={fieldClass}>
        <label htmlFor="ev-vn">Venue note (space or place, optional)</label>
        <input id="ev-vn" name="venue_note" maxLength={MAX_VENUE_NOTE} defaultValue={e?.venue_note ?? ""} placeholder="For example Full, Lobby, GP Rooms" className={inputClass} />
      </div>
      <div data-ui="field" className={fieldClass + " field-wide"}>
        <label htmlFor="ev-notes">Notes (optional)</label>
        <textarea id="ev-notes" name="notes" maxLength={MAX_NOTES} rows={3} defaultValue={e?.notes ?? ""} aria-describedby="ev-notes-hint" className={textareaClass} />
        <p data-ui="hint" className={hintClass} id="ev-notes-hint">
          {NOTES_HINT} Notes are not sent to Google.
        </p>
      </div>
    </>
  );
}
