"use client";

import Form from "next/form";
import { useQuery } from "@tanstack/react-query";
import { cardClass, fieldClass, filtersClass, formActionsClass, formClass, formGridClass, hintClass, sectionClass, tableWrapClass, selectClass, inputClass, tableClass, cellSubClass, itemAddClass, setupListClass, cellNowrapClass, detailsSummaryClass } from "@mc/portal-core/ui-classes";
import Link from "next/link";
import { Badge, ProblemMessage } from "@mc/portal-core/components/Notice";
import { SubmitButton } from "@mc/portal-core/components/SubmitButton";
import { formatDay } from "@mc/portal-core/admin/history";
import {
  ACTIVITY_TYPES,
  REHEARSAL_KINDS,
  typeLabel,
  type Item,
  setupChoices,
  setupLabel,
} from "@mc/portal-core/reporting/items-format";
import { VenueSetupPicker } from "@/components/VenueSetupPicker";
import { addItem, addProduction, removeProduction, renameProduction } from "./item-actions";
import { loadReportingItems } from "./reporting-queries";
import { ItemsSkeleton } from "./ZoneSkeletons";

// Task 2.4: an AO's events and rehearsals dated inside the chosen period, with the Add forms and productions.
export function ItemsSection({
  orgSlug,
  periodSlug,
  canEnter,
  production,
  dup,
}: {
  orgSlug: string;
  periodSlug: string;
  canEnter: boolean;
  production?: string;
  dup?: string;
}) {
  const query = useQuery({
    queryKey: ["reporting-items", orgSlug, periodSlug],
    queryFn: () => loadReportingItems(orgSlug, periodSlug),
  });
  if (query.isLoading) return <ItemsSkeleton />;
  const data = query.data;
  if (!data) return null;
  if (data.society) {
    return (
      <section data-ui="section" className={sectionClass} aria-labelledby="items-h" id="items">
        <h2 id="items-h">Events and rehearsals</h2>
        <p>Events and rehearsals belong to each AO. Choose an AO to see or add them.</p>
      </section>
    );
  }
  const { org, period, items, values, failed, productions, venues, metrics } = data;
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
  const itemHref = (i: { id: string }) => `/reporting/items/${i.id}?period=${period.slug ?? period.id}`;
  const activeVenues = venues.filter((v) => !v.retired_at);
  // Task 2.4c: the venue choice, and each venue's setups for the Setup choice that follows it on events.
  const venueChoices = activeVenues.map((v) => ({ id: v.id, label: `${v.name}${v.capacity !== null ? `, capacity ${v.capacity}` : ""}` }));
  const setupChoicesByVenue = Object.fromEntries(
    activeVenues.map((v) => [v.id, setupChoices(v.setups).map((x) => ({ id: x.id, label: setupLabel(x) }))]),
  );
  const today = new Date().toLocaleDateString("en-CA", { timeZone: "America/Denver" });
  const defaultDate = today >= period.starts_on && today <= period.ends_on ? today : period.starts_on;

  return (
    <section data-ui="section" className={sectionClass} aria-labelledby="items-h" id="items">
      <h2 id="items-h">Events and rehearsals</h2>
      <p data-ui="hint" className={hintClass}>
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
          <Link href={`/reporting/items/${dup}?period=${period.slug ?? period.id}`}>Open the item that is already there</Link>
        </p>
      )}

      {productions.length > 0 && (
        <Form prefetch={false} action={`/reporting/${org.slug ?? org.id}/${period.slug ?? period.id}`} key={production ?? ""} data-ui="filters" className={filtersClass} aria-label="Filter by production">
          <div data-ui="field" className={fieldClass}>
            <label htmlFor="filter-production">Production</label>
            <select id="filter-production" name="production" defaultValue={production ?? ""} className={selectClass}>
              <option value="">All</option>
              {productions.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name}
                  {p.removed_at ? " (removed)" : ""}
                </option>
              ))}
            </select>
          </div>
          <SubmitButton label="Filter" pendingLabel="Filtering…" variant="outline" />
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
        <div data-ui="table-wrap" className={tableWrapClass}>
          <table className={tableClass} data-ui="table">
            <caption className="sr-only">Events and rehearsals, {shown.length} shown</caption>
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
                  <td className={cellNowrapClass}>{formatDay(i.item_date)}</td>
                  <td>
                    <Link href={itemHref(i)}>{i.name}</Link> {i.cancelled_at && <Badge tone="muted">Cancelled</Badge>}
                  </td>
                  <td>{typeLabel(i)}</td>
                  <td>{prodName(i.production_id)}</td>
                  <td>{venueName(i)}</td>
                  <td className={cellSubClass}>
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
            <details key={kind} data-ui="card" className={`${cardClass} ${itemAddClass}`} id={`add-${kind}`}>
              <summary className={detailsSummaryClass}>{kind === "event" ? "Add an event" : "Add a rehearsal"}</summary>
              <form action={addItem} data-ui="form form-grid" className={formGridClass}>
                <input type="hidden" name="org" value={org.id} />
                <input type="hidden" name="period" value={period.id} />
                <input type="hidden" name="kind" value={kind} />
                <div data-ui="field" className={fieldClass}>
                  <label htmlFor={`${kind}-date`}>Date</label>
                  <input id={`${kind}-date`} name="item_date" type="date" required defaultValue={defaultDate} className={inputClass} />
                </div>
                <div data-ui="field" className={fieldClass}>
                  <label htmlFor={`${kind}-name`}>Name</label>
                  <input
                    id={`${kind}-name`}
                    name="name"
                    required
                    maxLength={200}
                    placeholder={kind === "event" ? "For example, Spring Concert" : "For example, Act 1 blocking"} className={inputClass} />
                </div>
                <div data-ui="field" className={fieldClass}>
                  <label htmlFor={`${kind}-type`}>{kind === "event" ? "Activity type" : "Kind"}</label>
                  <select id={`${kind}-type`} name="type" required defaultValue="" className={selectClass}>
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
                <div data-ui="field" className={fieldClass}>
                  <label htmlFor={`${kind}-venue-other`}>Venue name, if not listed</label>
                  <input id={`${kind}-venue-other`} name="venue_other" maxLength={160} className={inputClass} />
                </div>
                <div data-ui="field" className={fieldClass}>
                  <label htmlFor={`${kind}-production`}>Production</label>
                  <select id={`${kind}-production`} name="production" defaultValue={production ?? ""} className={selectClass}>
                    <option value="">None</option>
                    {activeProductions.map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.name}
                      </option>
                    ))}
                  </select>
                </div>
                <p data-ui="hint" className={hintClass}>
                  {kind === "event"
                    ? "A class or workshop open to the public is an event. One for the group's own members is a rehearsal. The capacity starts from the setup chosen, or else the venue's usual capacity."
                    : "Rehearsals include full-group, sectional, tech and dress rehearsals, and classes or workshops for the group's own members."}{" "}
                  The counts come next, on the item&apos;s own page.
                </p>
                <div data-ui="form-actions" className={formActionsClass}>
                  <SubmitButton label={kind === "event" ? "Add event" : "Add rehearsal"} pendingLabel="Adding…" />
                </div>
              </form>
            </details>
          ))}
        </>
      )}

      <div data-ui="section" className={sectionClass} id="productions">
        <h3>Productions</h3>
        <p data-ui="hint" className={hintClass}>A production groups the events and rehearsals that belong to one show or concert. Name only.</p>
        {activeProductions.length === 0 ? (
          <p>No productions yet.</p>
        ) : (
          <ul className={setupListClass}>
            {activeProductions.map((p) => (
              <li key={p.id}>
                {canEnter ? (
                  <details>
                    <summary className={detailsSummaryClass}>{p.name}</summary>
                    <form action={renameProduction} data-ui="form" className={formClass}>
                      <input type="hidden" name="org" value={org.id} />
                      <input type="hidden" name="period" value={period.id} />
                      <input type="hidden" name="id" value={p.id} />
                      <div data-ui="field" className={fieldClass}>
                        <label htmlFor={`prod-${p.id}`}>Name</label>
                        <input id={`prod-${p.id}`} name="name" required maxLength={160} defaultValue={p.name} className={inputClass} />
                      </div>
                      <div data-ui="form-actions" className={formActionsClass}>
                        <SubmitButton label="Rename" pendingLabel="Saving…" variant="outline" />
                      </div>
                    </form>
                    <form action={removeProduction} data-ui="form" className={formClass}>
                      <input type="hidden" name="org" value={org.id} />
                      <input type="hidden" name="period" value={period.id} />
                      <input type="hidden" name="id" value={p.id} />
                      <div data-ui="field" className={fieldClass}>
                        <label htmlFor={`prod-why-${p.id}`}>Remove, because</label>
                        <input id={`prod-why-${p.id}`} name="reason" required maxLength={1000} className={inputClass} />
                      </div>
                      <div data-ui="form-actions" className={formActionsClass}>
                        <SubmitButton label="Remove production" pendingLabel="Removing…" variant="outline" />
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
          <form action={addProduction} data-ui="form form-grid" className={formGridClass}>
            <input type="hidden" name="org" value={org.id} />
            <input type="hidden" name="period" value={period.id} />
            <div data-ui="field" className={fieldClass}>
              <label htmlFor="new-production">New production</label>
              <input id="new-production" name="name" required maxLength={160} placeholder="For example, Spring Concert 2026" className={inputClass} />
            </div>
            <div data-ui="form-actions" className={formActionsClass}>
              <SubmitButton label="Add production" pendingLabel="Adding…" variant="outline" />
            </div>
          </form>
        )}
      </div>
    </section>
  );
}
