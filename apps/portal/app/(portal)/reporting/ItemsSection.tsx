import Form from "next/form";
import Link from "next/link";
import { Badge, ProblemMessage } from "@/components/Notice";
import { SubmitButton } from "@/components/SubmitButton";
import { formatDay } from "@/lib/admin/history";
import { listMetrics } from "@/lib/admin/metrics";
import {
  ACTIVITY_TYPES,
  listItems,
  listProductions,
  listVenues,
  REHEARSAL_KINDS,
  typeLabel,
  type Item,
  setupChoices,
  setupLabel,
} from "@/lib/reporting/items";
import { VenueSetupPicker } from "@/components/VenueSetupPicker";
import { addItem, addProduction, removeProduction, renameProduction } from "./item-actions";

type Org = { id: string; short_name: string; kind: "society" | "ao" };
type Period = { id: string; starts_on: string; ends_on: string };

// Task 2.4: an AO's events and rehearsals dated inside the chosen period, with the Add forms and productions.
export async function ItemsSection({
  org,
  period,
  canEnter,
  production,
  dup,
}: {
  org: Org;
  period: Period;
  canEnter: boolean;
  production?: string;
  dup?: string;
}) {
  if (org.kind !== "ao") {
    return (
      <section className="section" aria-labelledby="items-h" id="items">
        <h2 id="items-h">Events and rehearsals</h2>
        <p>Events and rehearsals belong to each AO. Choose an AO to see or add them.</p>
      </section>
    );
  }
  const [{ items, values, failed }, productions, venues, metrics] = await Promise.all([
    listItems(org.id, period.starts_on, period.ends_on),
    listProductions(org.id),
    listVenues(),
    listMetrics(),
  ]);
  const activeProductions = productions.filter((p) => !p.removed_at);
  const shown = production ? items.filter((i) => i.production_id === production) : items;
  const idOf = (n: string) => metrics.find((m) => m.name === n)?.id;
  const count = (item: Item, name: string) => {
    const v = values.find((x) => x.item_id === item.id && x.metric_id === idOf(name));
    return v?.value === null || v?.value === undefined ? "Not entered" : Number(v.value).toLocaleString("en-US");
  };
  const venueName = (i: Item) =>
    i.venue_id ? (venues.find((v) => v.id === i.venue_id)?.name ?? "") : i.venue_other ? `${i.venue_other} (not listed)` : "";
  const prodName = (id: string | null) => productions.find((p) => p.id === id)?.name ?? "";
  const itemHref = (i: { id: string }) => `/reporting/items/${i.id}?period=${period.id}`;
  const activeVenues = venues.filter((v) => !v.retired_at);
  // Task 2.4c: the venue choice, and each venue's setups for the Setup choice that follows it on events.
  const venueChoices = activeVenues.map((v) => ({ id: v.id, label: `${v.name}${v.capacity !== null ? `, capacity ${v.capacity}` : ""}` }));
  const setupChoicesByVenue = Object.fromEntries(
    activeVenues.map((v) => [v.id, setupChoices(v.setups).map((x) => ({ id: x.id, label: setupLabel(x) }))]),
  );
  const today = new Date().toLocaleDateString("en-CA", { timeZone: "America/Denver" });
  const defaultDate = today >= period.starts_on && today <= period.ends_on ? today : period.starts_on;

  return (
    <section className="section" aria-labelledby="items-h" id="items">
      <h2 id="items-h">Events and rehearsals</h2>
      <p className="hint">
        {org.short_name}&apos;s events and rehearsals dated in this period. Each is one day; a series or festival is one item per day.
        Counts only, no names. The calendar-year report for an item&apos;s date locks it once submitted.
      </p>
      {failed && (
        <ProblemMessage>
          <p>Some events or rehearsals could not be loaded. Reload the page.</p>
        </ProblemMessage>
      )}
      {dup && (
        <p>
          <Link href={`/reporting/items/${dup}?period=${period.id}`}>Open the item that is already there</Link>
        </p>
      )}

      {productions.length > 0 && (
        <Form prefetch={false} action="/reporting" key={production ?? ""} className="filters" aria-label="Filter by production">
          <input type="hidden" name="org" value={org.id} />
          <input type="hidden" name="period" value={period.id} />
          <div className="field">
            <label htmlFor="filter-production">Production</label>
            <select id="filter-production" name="production" defaultValue={production ?? ""}>
              <option value="">All</option>
              {productions.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name}
                  {p.removed_at ? " (removed)" : ""}
                </option>
              ))}
            </select>
          </div>
          <SubmitButton label="Filter" pendingLabel="Filtering…" className="btn btn-secondary" />
        </Form>
      )}

      {shown.length === 0 ? (
        <p>
          {production
            ? "No events or rehearsals for this production in this period."
            : canEnter
              ? "No events or rehearsals in this period yet. Add the first one below."
              : "No events or rehearsals in this period yet."}
        </p>
      ) : (
        <div className="table-wrap">
          <table className="table">
            <caption className="visually-hidden">Events and rehearsals, {shown.length} shown</caption>
            <thead>
              <tr>
                <th scope="col">Date</th>
                <th scope="col">Name</th>
                <th scope="col">Type</th>
                <th scope="col">Production</th>
                <th scope="col">Venue</th>
                <th scope="col">Main counts</th>
              </tr>
            </thead>
            <tbody>
              {shown.map((i) => (
                <tr key={i.id}>
                  <td className="cell-nowrap">{formatDay(i.item_date)}</td>
                  <td>
                    <Link href={itemHref(i)}>{i.name}</Link> {i.cancelled_at && <Badge tone="muted">Cancelled</Badge>}
                  </td>
                  <td>{typeLabel(i)}</td>
                  <td>{prodName(i.production_id)}</td>
                  <td>{venueName(i)}</td>
                  <td className="cell-sub">
                    {i.cancelled_at
                      ? "Not counted"
                      : i.kind === "event"
                        ? `Attendance: ${count(i, "Attendance per event")}`
                        : `Present: ${count(i, "Participants present at a rehearsal")}; called: ${count(i, "Participants called to a rehearsal")}`}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {canEnter && (
        <>
          {(["event", "rehearsal"] as const).map((kind) => (
            <details key={kind} className="card item-add" id={`add-${kind}`}>
              <summary>{kind === "event" ? "Add an event" : "Add a rehearsal"}</summary>
              <form action={addItem} className="form form-grid">
                <input type="hidden" name="org" value={org.id} />
                <input type="hidden" name="period" value={period.id} />
                <input type="hidden" name="kind" value={kind} />
                <div className="field">
                  <label htmlFor={`${kind}-date`}>Date</label>
                  <input id={`${kind}-date`} name="item_date" type="date" required defaultValue={defaultDate} />
                </div>
                <div className="field">
                  <label htmlFor={`${kind}-name`}>Name</label>
                  <input
                    id={`${kind}-name`}
                    name="name"
                    required
                    maxLength={200}
                    placeholder={kind === "event" ? "For example, Spring Concert" : "For example, Act 1 blocking"}
                  />
                </div>
                <div className="field">
                  <label htmlFor={`${kind}-type`}>{kind === "event" ? "Activity type" : "Kind"}</label>
                  <select id={`${kind}-type`} name="type" required defaultValue="">
                    <option value="" disabled>
                      Choose
                    </option>
                    {Object.entries(kind === "event" ? ACTIVITY_TYPES : REHEARSAL_KINDS).map(([k, label]) => (
                      <option key={k} value={k}>
                        {label}
                      </option>
                    ))}
                  </select>
                </div>
                <VenueSetupPicker kind={kind} venues={venueChoices} setups={setupChoicesByVenue} />
                <div className="field">
                  <label htmlFor={`${kind}-venue-other`}>Venue name, if not listed</label>
                  <input id={`${kind}-venue-other`} name="venue_other" maxLength={160} />
                </div>
                <div className="field">
                  <label htmlFor={`${kind}-production`}>Production</label>
                  <select id={`${kind}-production`} name="production" defaultValue={production ?? ""}>
                    <option value="">None</option>
                    {activeProductions.map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.name}
                      </option>
                    ))}
                  </select>
                </div>
                <p className="hint">
                  {kind === "event"
                    ? "A class or workshop open to the public is an event. One for the group's own members is a rehearsal. The capacity starts from the setup chosen, or else the venue's usual capacity."
                    : "Rehearsals include full-group, sectional, tech and dress rehearsals, and classes or workshops for the group's own members."}{" "}
                  The counts come next, on the item&apos;s own page.
                </p>
                <div className="form-actions">
                  <SubmitButton label={kind === "event" ? "Add event" : "Add rehearsal"} pendingLabel="Adding…" />
                </div>
              </form>
            </details>
          ))}
        </>
      )}

      <div className="section" id="productions">
        <h3>Productions</h3>
        <p className="hint">A production groups the events and rehearsals that belong to one show or concert. Name only.</p>
        {activeProductions.length === 0 ? (
          <p>No productions yet.</p>
        ) : (
          <ul className="setup-list">
            {activeProductions.map((p) => (
              <li key={p.id}>
                {canEnter ? (
                  <details>
                    <summary>{p.name}</summary>
                    <form action={renameProduction} className="form">
                      <input type="hidden" name="org" value={org.id} />
                      <input type="hidden" name="period" value={period.id} />
                      <input type="hidden" name="id" value={p.id} />
                      <div className="field">
                        <label htmlFor={`prod-${p.id}`}>Name</label>
                        <input id={`prod-${p.id}`} name="name" required maxLength={160} defaultValue={p.name} />
                      </div>
                      <div className="form-actions">
                        <SubmitButton label="Rename" pendingLabel="Saving…" className="btn btn-secondary" />
                      </div>
                    </form>
                    <form action={removeProduction} className="form">
                      <input type="hidden" name="org" value={org.id} />
                      <input type="hidden" name="period" value={period.id} />
                      <input type="hidden" name="id" value={p.id} />
                      <div className="field">
                        <label htmlFor={`prod-why-${p.id}`}>Remove, because</label>
                        <input id={`prod-why-${p.id}`} name="reason" required maxLength={1000} />
                      </div>
                      <div className="form-actions">
                        <SubmitButton label="Remove production" pendingLabel="Removing…" className="btn btn-secondary" />
                      </div>
                    </form>
                  </details>
                ) : (
                  p.name
                )}
              </li>
            ))}
          </ul>
        )}
        {canEnter && (
          <form action={addProduction} className="form form-grid">
            <input type="hidden" name="org" value={org.id} />
            <input type="hidden" name="period" value={period.id} />
            <div className="field">
              <label htmlFor="new-production">New production</label>
              <input id="new-production" name="name" required maxLength={160} placeholder="For example, Spring Concert 2026" />
            </div>
            <div className="form-actions">
              <SubmitButton label="Add production" pendingLabel="Adding…" className="btn btn-secondary" />
            </div>
          </form>
        )}
      </div>
    </section>
  );
}
