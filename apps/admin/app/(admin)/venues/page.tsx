import { Breadcrumb } from "@mc/portal-core/components/Breadcrumb";
import { checkClass, fieldClass, formActionsClass, formClass, formGridClass, hintClass, sectionClass, inputClass, textareaClass, checkInputClass, cellSubClass, setupListClass, detailsSummaryClass } from "@mc/portal-core/ui-classes";
import { setupAddClass, setupSummaryClass, setupsClass, summaryCellSubClass } from "@mc/portal-core/ui-misc";
import { Badge, Notice } from "@mc/portal-core/components/Notice";
import { SubmitButton } from "@mc/portal-core/components/SubmitButton";
import { getAccess } from "@/lib/data/client";
import { listVenues, MAX_SETUP_NAME, MAX_SETUP_NOTES, setupChoices, type Venue, type VenueSetup } from "@mc/portal-core/reporting/items";
import { addSetup, addVenue, saveSetup, saveVenue, setSetupRetired, setVenueRetired } from "./actions";

export const metadata = { title: "Venues" };

// Task 2.4 (decision 3): administrators keep the shared venue list. Places of activity only, Utah only.
export default async function VenuesPage({ searchParams }: { searchParams: Promise<{ msg?: string }> }) {
  const s = await searchParams;
  const access = await getAccess();
  if (!access?.is_admin) {
    return (
      <>
        <Breadcrumb items={[{ label: "Venues" }]} />
        <h1>Venues</h1>
        <Notice msg="admin-only" />
      </>
    );
  }
  const venues = await listVenues();
  const active = venues.filter((v) => !v.retired_at);
  const retired = venues.filter((v) => v.retired_at);

  return (
    <>
      <Breadcrumb items={[{ label: "Venues" }]} />
      <h1>Venues</h1>
      <p data-ui="hint" className={hintClass}>
        The places where AOs hold events and rehearsals, picked on each event. A place of activity in Utah, never a home address. The usual
        capacity fills in an event&apos;s capacity, which can be changed per event. A venue with more than one seating layout can list its
        setups, each with its own capacity; the setup chosen on an event fills its capacity instead. Venues and setups are retired, never
        deleted.
      </p>
      <Notice msg={s.msg} />

      <section aria-labelledby="add-venue-h" data-ui="section" className={sectionClass} id="add-venue">
        <h2 id="add-venue-h">Add a venue</h2>
        <form action={addVenue} data-ui="form form-grid" className={formGridClass}>
          <VenueFields />
          <div data-ui="form-actions" className={formActionsClass}>
            <SubmitButton label="Add venue" pendingLabel="Adding…" />
          </div>
        </form>
      </section>

      <section aria-labelledby="venues-h" data-ui="section" className={sectionClass} id="venues">
        <h2 id="venues-h">Venues</h2>
        {active.length === 0 && <p>No venues yet. Until there are, people choose Not listed and type the venue name.</p>}
        <ul className={setupListClass}>
          {active.map((v) => (
            <VenueRow key={v.id} v={v} />
          ))}
        </ul>
        {retired.length > 0 && (
          <>
            <h3>Retired</h3>
            <ul className={setupListClass}>
              {retired.map((v) => (
                <VenueRow key={v.id} v={v} />
              ))}
            </ul>
          </>
        )}
      </section>
    </>
  );
}

function VenueFields({ v, prefix = "new" }: { v?: Venue; prefix?: string }) {
  return (
    <>
      <div data-ui="field" className={fieldClass}>
        <label htmlFor={`${prefix}-name`}>Name</label>
        <input id={`${prefix}-name`} name="name" required maxLength={160} defaultValue={v?.name} className={inputClass} />
      </div>
      <div data-ui="field" className={fieldClass}>
        <label htmlFor={`${prefix}-street`}>Street (optional)</label>
        <input id={`${prefix}-street`} name="street" maxLength={200} defaultValue={v?.street ?? ""} className={inputClass} />
      </div>
      <div data-ui="field" className={fieldClass}>
        <label htmlFor={`${prefix}-city`}>City (optional)</label>
        <input id={`${prefix}-city`} name="city" maxLength={100} defaultValue={v?.city ?? ""} className={inputClass} />
      </div>
      <div data-ui="field" className={fieldClass}>
        <label htmlFor={`${prefix}-zip`}>ZIP (optional)</label>
        <input id={`${prefix}-zip`} name="zip" inputMode="numeric" pattern="\d{5}(-\d{4})?" maxLength={10} defaultValue={v?.zip ?? ""} className={inputClass} />
      </div>
      <div data-ui="field" className={fieldClass}>
        <label htmlFor={`${prefix}-county`}>County (optional)</label>
        <input id={`${prefix}-county`} name="county" maxLength={100} defaultValue={v?.county ?? ""} className={inputClass} />
      </div>
      <div data-ui="field" className={fieldClass}>
        <label htmlFor={`${prefix}-capacity`}>Usual capacity (optional)</label>
        <input id={`${prefix}-capacity`} name="capacity" type="number" min={0} step={1} inputMode="numeric" defaultValue={v?.capacity ?? ""} className={inputClass} />
      </div>
      <p data-ui="hint" className={hintClass}>State: Utah.</p>
    </>
  );
}

function VenueRow({ v }: { v: Venue }) {
  const where = [v.street, v.city, v.zip, v.county ? `${v.county} County` : null].filter(Boolean).join(", ");
  const active = setupChoices(v.setups);
  return (
    <li id={`venue-${v.id}`}>
      <details>
        <summary className={detailsSummaryClass}>
          {v.name} {v.retired_at && <Badge tone="muted">Retired</Badge>}
          <span className={`${cellSubClass} ${summaryCellSubClass}`}>
            {" "}
            {where}
            {v.capacity !== null ? ` (capacity ${v.capacity})` : ""}
          </span>
          {active.length > 0 && (
            <span className={`${cellSubClass} ${summaryCellSubClass} ${setupSummaryClass}`}>
              Setups: {active.map((s) => `${s.name} ${s.capacity}${s.is_usual ? " (usual)" : ""}`).join("; ")}
            </span>
          )}
        </summary>
        <form action={saveVenue} data-ui="form form-grid" className={formGridClass}>
          <input type="hidden" name="id" value={v.id} />
          <input type="hidden" name="updated_at" value={v.updated_at} />
          <VenueFields v={v} prefix={`v-${v.id}`} />
          <div data-ui="form-actions" className={formActionsClass}>
            <SubmitButton label="Save venue" pendingLabel="Saving…" />
          </div>
        </form>
        <form action={setVenueRetired} data-ui="form" className={formClass}>
          <input type="hidden" name="id" value={v.id} />
          <input type="hidden" name="retire" value={v.retired_at ? "false" : "true"} />
          <div data-ui="form-actions" className={formActionsClass}>
            <SubmitButton label={v.retired_at ? "Restore venue" : "Retire venue"} pendingLabel="Saving…" variant="outline" />
          </div>
        </form>
        <Setups v={v} />
      </details>
    </li>
  );
}

// Task 2.4c: the venue's setups (criteria 1 to 3). Retired setups are listed last, with Restore.
function Setups({ v }: { v: Venue }) {
  const all = v.setups ?? [];
  const active = setupChoices(all);
  const retired = all.filter((s) => s.retired_at).sort((a, b) => a.name.localeCompare(b.name));
  const h = `setups-${v.id}-h`;
  return (
    <section className={setupsClass} aria-labelledby={h}>
      <h3 id={h}>Setups</h3>
      <p data-ui="hint" className={hintClass}>
        Seating layouts at this venue, each with its own capacity. Optional. Changing a setup&apos;s capacity does not change events that
        already have one.
      </p>
      {all.length === 0 ? (
        <p>No setups. Events here use the usual capacity.</p>
      ) : (
        <ul className={setupListClass}>
          {[...active, ...retired].map((s) => (
            <SetupRow key={s.id} s={s} />
          ))}
        </ul>
      )}
      {!v.retired_at && (
        <details className={setupAddClass}>
          <summary className={detailsSummaryClass}>Add a setup</summary>
          <form action={addSetup} data-ui="form form-grid" className={formGridClass}>
            <input type="hidden" name="venue_id" value={v.id} />
            <SetupFields prefix={`ns-${v.id}`} />
            <div data-ui="form-actions" className={formActionsClass}>
              <SubmitButton label="Add setup" pendingLabel="Adding…" variant="outline" />
            </div>
          </form>
        </details>
      )}
    </section>
  );
}

function SetupFields({ s, prefix }: { s?: VenueSetup; prefix: string }) {
  return (
    <>
      <div data-ui="field" className={fieldClass}>
        <label htmlFor={`${prefix}-name`}>Setup name</label>
        <input id={`${prefix}-name`} name="name" required maxLength={MAX_SETUP_NAME} defaultValue={s?.name} className={inputClass} />
      </div>
      <div data-ui="field" className={fieldClass}>
        <label htmlFor={`${prefix}-capacity`}>Capacity</label>
        <input id={`${prefix}-capacity`} name="capacity" type="number" required min={0} step={1} inputMode="numeric" defaultValue={s?.capacity ?? ""} className={inputClass} />
      </div>
      <div data-ui="field" className={fieldClass + " field-wide"}>
        <label htmlFor={`${prefix}-notes`}>Notes (optional)</label>
        <textarea id={`${prefix}-notes`} name="notes" rows={2} maxLength={MAX_SETUP_NOTES} defaultValue={s?.notes ?? ""} className={textareaClass} />
      </div>
      {!s?.retired_at && (
        <label data-ui="check" className={checkClass}>
          <input name="is_usual" type="checkbox" defaultChecked={s?.is_usual ?? false} className={checkInputClass} /> Usual setup for this venue
        </label>
      )}
    </>
  );
}

function SetupRow({ s }: { s: VenueSetup }) {
  return (
    <li>
      <details>
        <summary className={detailsSummaryClass}>
          {s.name} <span className={`${cellSubClass} ${summaryCellSubClass}`}>capacity {s.capacity}</span> {s.is_usual && <Badge tone="good">Usual</Badge>}
          {s.retired_at && <Badge tone="muted">Retired</Badge>}
          {s.notes && <span className={`${cellSubClass} ${summaryCellSubClass} ${setupSummaryClass}`}>{s.notes}</span>}
        </summary>
        <form action={saveSetup} data-ui="form form-grid" className={formGridClass}>
          <input type="hidden" name="id" value={s.id} />
          <input type="hidden" name="venue_id" value={s.venue_id} />
          <input type="hidden" name="updated_at" value={s.updated_at} />
          <SetupFields s={s} prefix={`s-${s.id}`} />
          <div data-ui="form-actions" className={formActionsClass}>
            <SubmitButton label="Save setup" pendingLabel="Saving…" variant="outline" />
          </div>
        </form>
        <form action={setSetupRetired} data-ui="form" className={formClass}>
          <input type="hidden" name="id" value={s.id} />
          <input type="hidden" name="venue_id" value={s.venue_id} />
          <input type="hidden" name="retire" value={s.retired_at ? "false" : "true"} />
          <div data-ui="form-actions" className={formActionsClass}>
            <SubmitButton label={s.retired_at ? "Restore setup" : "Retire setup"} pendingLabel="Saving…" variant="outline" />
          </div>
        </form>
      </details>
    </li>
  );
}
