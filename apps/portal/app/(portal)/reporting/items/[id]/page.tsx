import Link from "next/link";
import { notFound } from "next/navigation";
import { Breadcrumb } from "@/components/Breadcrumb";
import { Badge, Notice, ProblemMessage } from "@/components/Notice";
import { SubmitButton } from "@/components/SubmitButton";
import { ItemDetails } from "@/components/ItemDetails";
import { ReportEntry, type EntryCalc, type EntryMetric } from "@/components/ReportEntry";
import { getAccess } from "@/lib/data/client";
import { formatDay } from "@/lib/admin/history";
import { listMetrics } from "@/lib/admin/metrics";
import {
  ACTIVITY_TYPES,
  EVENT_CALCS,
  itemMetrics,
  itemStoreKey,
  listProductions,
  listVenues,
  loadItem,
  REHEARSAL_CALCS,
  REHEARSAL_KINDS,
  RESIDENCY_METHODS,
  typeLabel,
  versionOn,
  setupChoices,
  setupLabel,
} from "@/lib/reporting/items";
import { DRAFT_PREFIX, fieldKey, utahDay } from "@/lib/reporting/reporting-format";
import { removeItem, setItemCancelled } from "../../item-actions";

export const metadata = { title: "Event or rehearsal" };

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

// Task 2.4: one event or rehearsal: its details and counts (both save on their own), cancel or remove, history.
export default async function ItemPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ period?: string; msg?: string }>;
}) {
  const [{ id }, s] = await Promise.all([params, searchParams]);
  if (!UUID.test(id)) notFound();
  const [access, r, metrics, venues] = await Promise.all([getAccess(), loadItem(id), listMetrics(), listVenues()]);
  if (!r || !access) notFound();
  const { item, names } = r;
  const productions = await listProductions(item.organization_id);
  const name = (pid: string | null | undefined) => (pid ? (names[pid] ?? "someone") : "someone");
  const period = s.period && UUID.test(s.period) ? s.period : "";
  const back = `/reporting?org=${item.organization_id}${period ? `&period=${period}` : ""}#items`;
  const removed = Boolean(item.removed_at);
  const cancelled = Boolean(item.cancelled_at);
  const locked = r.locked || removed || r.failed;
  const kindWord = item.kind === "event" ? "event" : "rehearsal";

  const shown = itemMetrics(metrics, item.kind, item.item_date);
  const entry: EntryMetric[] = shown.map(({ metric, version }) => {
    const v = r.values.find((x) => x.metric_id === metric.id);
    return {
      metricId: metric.id,
      name: metric.name,
      unit: version.unit,
      definition: version.definition,
      version: version.version,
      open: metric.status === "open",
      fields: [
        {
          key: fieldKey(metric.id, 0),
          metricId: metric.id,
          month: 0,
          label: metric.name,
          saved: {
            value: v?.value === null || v?.value === undefined ? null : Number(v.value),
            is_estimate: v?.is_estimate ?? false,
            note: v?.note ?? "",
            row_version: v?.row_version ?? 0,
            at: v?.updated_at ?? null,
            by: v ? name(v.updated_by) : null,
          },
          history: v
            ? r.valueHistory
                .filter((h) => h.value_id === v.id)
                .map((h) => ({
                  row_version: h.row_version,
                  value: h.value === null ? null : Number(h.value),
                  is_estimate: h.is_estimate,
                  note: h.note,
                  by: name(h.changed_by),
                  at: h.changed_at,
                }))
            : [],
        },
      ],
    };
  });
  const idOf = (n: string) => metrics.find((m) => m.name === n)?.id ?? "";
  const calcs: EntryCalc[] = (item.kind === "event" ? EVENT_CALCS : REHEARSAL_CALCS).flatMap((c) => {
    const m = metrics.find((x) => x.name === c.name);
    const v = m && versionOn(m, item.item_date);
    if (!m || !v || c.of.some((n) => !idOf(n))) return [];
    return [{ name: c.name, op: c.op, metricIds: c.of.map(idOf), definition: v.formula ?? v.definition }];
  });

  const venueOpts = venues
    .filter((v) => !v.retired_at || v.id === item.venue_id)
    .map((v) => ({ id: v.id, label: `${v.name}${v.retired_at ? " (retired)" : ""}${v.capacity !== null ? `, capacity ${v.capacity}` : ""}` }));
  // Task 2.4c: each listed venue's setups that can be chosen (a retired one already on this event stays).
  const setupOpts = Object.fromEntries(
    venues.map((v) => [v.id, setupChoices(v.setups, item.setup_id).map((x) => ({ id: x.id, label: setupLabel(x) }))]),
  );
  const allSetups = venues.flatMap((v) => v.setups ?? []);
  const setupName = (id: unknown) => {
    const x = allSetups.find((y) => y.id === id);
    return x ? setupLabel(x) : "";
  };
  const prodOpts = productions
    .filter((p) => !p.removed_at || p.id === item.production_id)
    .map((p) => ({ id: p.id, label: `${p.name}${p.removed_at ? " (removed)" : ""}` }));
  const venueName = item.venue_id ? (venues.find((v) => v.id === item.venue_id)?.name ?? "") : item.venue_other ? `${item.venue_other} (not listed)` : "";
  const prodName = productions.find((p) => p.id === item.production_id)?.name ?? "";

  const actionWord: Record<string, string> = { added: "Added", changed: "Changed", cancelled: "Cancelled", restored: "Restored", removed: "Removed" };

  return (
    <>
      <Breadcrumb items={[{ label: "Reporting", href: back }, { label: item.name }]} />
      <h1>
        {item.name} {cancelled && <Badge tone="muted">Cancelled</Badge>} {removed && <Badge tone="bad">Removed</Badge>}
      </h1>
      <p className="hint">
        {r.org?.short_name} {typeLabel(item)}, {formatDay(item.item_date)}. <Link href={back}>Back to the list</Link>
      </p>
      <Notice msg={s.msg} />
      {r.failed && (
        <ProblemMessage>
          <p>Some of this {kindWord}&apos;s numbers could not be loaded. Reload the page before entering anything.</p>
        </ProblemMessage>
      )}
      {r.locked && !removed && (
        <div className="message message-info" role="status">
          <p>The calendar-year report for this date has been submitted, so this {kindWord} is read-only. An administrator can reopen the report.</p>
        </div>
      )}
      {removed && (
        <div className="message message-info" role="status">
          <p>This {kindWord} was removed and is not counted. Why: {item.removed_reason}</p>
        </div>
      )}

      <section className="section" aria-labelledby="details-h">
        <h2 id="details-h">Details</h2>
        <ItemDetails
          itemId={item.id}
          kind={item.kind}
          initial={{
            item_date: item.item_date,
            name: item.name,
            type: (item.kind === "event" ? item.activity_type : item.rehearsal_kind) ?? "",
            venue: item.venue_id ?? (item.venue_other ? "other" : ""),
            venue_other: item.venue_other ?? "",
            setup: item.setup_id ?? "",
            production: item.production_id ?? "",
            is_free: item.is_free === null ? "" : item.is_free ? "free" : "paid",
            residency_method: item.residency_method ?? "",
          }}
          rowVersion={item.row_version}
          savedAt={item.updated_at}
          savedBy={name(item.updated_by)}
          venues={venueOpts}
          setups={setupOpts}
          productions={prodOpts}
          locked={locked}
          storeKey={`${itemStoreKey(DRAFT_PREFIX, item.id)}:details`}
          names={{ venue: venueName, production: prodName, setup: setupName(item.setup_id) }}
        />
      </section>

      <section className="section" aria-labelledby="counts-h">
        <h2 id="counts-h">Counts</h2>
        <p className="hint">
          Counts only. Do not enter names. Leave a count empty when it is not known; 0 means zero.
          {item.kind === "rehearsal" && " Present and called count performers and crew, not directors or staff."}
        </p>
        {cancelled && !removed ? (
          <p>This {kindWord} is cancelled, so its counts are not entered. Restore it below to enter them.</p>
        ) : (
          <ReportEntry
            key={`${item.id}:${locked}`}
            org={item.organization_id}
            period=""
            itemId={item.id}
            storeKey={itemStoreKey(DRAFT_PREFIX, item.id)}
            metrics={entry}
            calcs={calcs}
            locked={locked}
            personName={access.display_name}
          />
        )}
      </section>

      {!locked && (
        <section className="section" aria-labelledby="status-h" id="status">
          <h2 id="status-h">Cancel or remove</h2>
          <form action={setItemCancelled} className="form">
            <input type="hidden" name="item" value={item.id} />
            <input type="hidden" name="period" value={period} />
            <input type="hidden" name="expected" value={item.row_version} />
            <input type="hidden" name="cancelled" value={cancelled ? "false" : "true"} />
            <p className="hint">
              {cancelled
                ? "Restoring makes it count as an activity again."
                : `Cancel when the ${kindWord} did not happen. It stays on the list, marked Cancelled, and does not count.`}
            </p>
            <div className="form-actions">
              <SubmitButton label={cancelled ? "Restore" : `Mark ${kindWord} cancelled`} pendingLabel="Saving…" className="btn btn-secondary" />
            </div>
          </form>
          <form action={removeItem} className="form">
            <input type="hidden" name="item" value={item.id} />
            <input type="hidden" name="period" value={period} />
            <input type="hidden" name="expected" value={item.row_version} />
            <div className="field">
              <label htmlFor="remove-reason">Remove because it was entered in error. Why?</label>
              <textarea id="remove-reason" name="reason" required maxLength={1000} rows={2} />
            </div>
            <div className="form-actions">
              <SubmitButton label={`Remove ${kindWord}`} pendingLabel="Removing…" className="btn btn-secondary" />
            </div>
          </form>
        </section>
      )}

      <section className="section" aria-labelledby="history-h">
        <h2 id="history-h">History</h2>
        <ol className="history">
          {r.history.map((h) => {
            const d = h.details as Record<string, string | boolean | null>;
            const type =
              item.kind === "event"
                ? ACTIVITY_TYPES[d.activity_type as keyof typeof ACTIVITY_TYPES]
                : REHEARSAL_KINDS[d.rehearsal_kind as keyof typeof REHEARSAL_KINDS];
            const venue = d.venue_id ? (venues.find((v) => v.id === d.venue_id)?.name ?? "a venue") : d.venue_other ? `${d.venue_other} (not listed)` : "no venue";
            const prod = d.production_id ? (productions.find((p) => p.id === d.production_id)?.name ?? "a production") : "no production";
            return (
              <li key={h.row_version}>
                {actionWord[h.action]} by {name(h.changed_by)}, {formatDay(utahDay(h.changed_at))}: {String(d.name)}, {formatDay(String(d.item_date))}, {type},{" "}
                {venue}
                {d.setup_id ? ` (${setupName(d.setup_id) || "a setup"})` : ""}, {prod}
                {item.kind === "event" && d.is_free !== null && d.is_free !== undefined ? `, ${d.is_free ? "free" : "paid"}` : ""}
                {item.kind === "event" && d.residency_method ? `, residency by ${RESIDENCY_METHODS[d.residency_method as keyof typeof RESIDENCY_METHODS]}` : ""}
                {h.reason ? `. Why: ${h.reason}` : ""}
              </li>
            );
          })}
        </ol>
        <p className="hint">Each count&apos;s own history is under the count.</p>
      </section>
    </>
  );
}
