import { callProcedure, currentActorId } from "@mc/portal-data";
import { getDb } from "@mc/db";
import type { Item, Production, Venue } from "./items-format";
import type { SavedValue } from "./reporting-format";

// Task 2.4: reading events, rehearsals, productions, and venues. The database decides who sees what.

export * from "./items-format";

export type ItemValue = Omit<SavedValue, "month"> & { item_id: string };

function asIso(value: Date | string) {
  return value instanceof Date ? value.toISOString() : String(value);
}

function asDay(value: Date | string) {
  return asIso(value).slice(0, 10);
}

function num(value: unknown) {
  return value === null || value === undefined ? null : Number(value);
}

function mapItem(row: {
  id: string;
  organizationId: string;
  kind: string;
  itemDate: Date | string;
  name: string;
  activityType: string | null;
  rehearsalKind: string | null;
  venueId: string | null;
  venueOther: string | null;
  setupId: string | null;
  productionId: string | null;
  isFree: boolean | null;
  residencyMethod: string | null;
  cancelledAt: Date | string | null;
  removedAt: Date | string | null;
  removedReason: string | null;
  rowVersion: number;
  updatedById: string;
  updatedAt: Date | string;
}): Item {
  return {
    id: row.id,
    organization_id: row.organizationId,
    kind: row.kind as Item["kind"],
    item_date: asDay(row.itemDate),
    name: row.name,
    activity_type: row.activityType as Item["activity_type"],
    rehearsal_kind: row.rehearsalKind as Item["rehearsal_kind"],
    venue_id: row.venueId,
    venue_other: row.venueOther,
    setup_id: row.setupId,
    production_id: row.productionId,
    is_free: row.isFree,
    residency_method: row.residencyMethod as Item["residency_method"],
    cancelled_at: row.cancelledAt ? asIso(row.cancelledAt) : null,
    removed_at: row.removedAt ? asIso(row.removedAt) : null,
    removed_reason: row.removedReason,
    row_version: row.rowVersion,
    updated_by: row.updatedById,
    updated_at: asIso(row.updatedAt),
  };
}

// An organization's items dated inside a period (removed items left out), newest first, with their counts.
export async function listItems(orgId: string, from: string, to: string) {
  const db = getDb();
  let itemsFailed = false;
  let valuesFailed = false;

  let items: Item[] = [];
  try {
    const rows = await db.orm.portal.ProgramItem.where((row) => row.organizationId.eq(orgId)).all();
    items = rows
      .filter((row) => {
        if (row.removedAt) return false;
        const date = asDay(row.itemDate);
        return date >= from && date <= to;
      })
      .map(mapItem)
      .sort((left, right) => right.item_date.localeCompare(left.item_date) || left.name.localeCompare(right.name));
  } catch {
    itemsFailed = true;
  }

  const ids = items.map((item) => item.id);
  let values: { item_id: string; metric_id: string; value: string | number | null }[] = [];
  if (ids.length) {
    try {
      const valueRows = (
        await Promise.all(ids.map((id) => db.orm.portal.ItemValue.where((row) => row.itemId.eq(id)).all()))
      ).flat();
      values = valueRows.map((row) => ({
        item_id: row.itemId,
        metric_id: row.metricId,
        value: num(row.value),
      }));
    } catch {
      valuesFailed = true;
    }
  }

  return {
    items,
    values,
    failed: Boolean(itemsFailed || valuesFailed),
  };
}

export async function listVenues(): Promise<Venue[]> {
  const db = getDb();
  const [venues, setups] = await Promise.all([db.orm.platform.Venue.all(), db.orm.platform.VenueSetup.all()]);
  const setupsByVenue = new Map<string, Venue["setups"]>();
  for (const setup of setups) {
    const list = setupsByVenue.get(setup.venueId) ?? [];
    list!.push({
      id: setup.id,
      venue_id: setup.venueId,
      name: setup.name,
      capacity: setup.capacity,
      notes: setup.notes,
      is_usual: setup.isUsual,
      retired_at: setup.retiredAt ? asIso(setup.retiredAt) : null,
      updated_at: asIso(setup.updatedAt),
    });
    setupsByVenue.set(setup.venueId, list);
  }
  return venues
    .map((row) => ({
      id: row.id,
      name: row.name,
      street: row.street,
      city: row.city,
      zip: row.zip,
      county: row.county,
      capacity: row.capacity,
      retired_at: row.retiredAt ? asIso(row.retiredAt) : null,
      updated_at: asIso(row.updatedAt),
      setups: setupsByVenue.get(row.id) ?? [],
    }))
    .sort((left, right) => left.name.localeCompare(right.name));
}

export async function listProductions(orgId: string): Promise<Production[]> {
  const rows = await getDb().orm.portal.Production.where((row) => row.organizationId.eq(orgId)).all();
  return rows
    .map((row) => ({
      id: row.id,
      organization_id: row.organizationId,
      name: row.name,
      removed_at: row.removedAt ? asIso(row.removedAt) : null,
    }))
    .sort((left, right) => left.name.localeCompare(right.name));
}

export type ItemHistory = {
  row_version: number;
  action: "added" | "changed" | "cancelled" | "restored" | "removed";
  details: Record<string, unknown>;
  reason: string | null;
  changed_by: string;
  changed_at: string;
};

export async function loadItem(id: string) {
  const db = getDb();
  const actorId = await currentActorId();
  const itemRow = await db.orm.portal.ProgramItem.where((row) => row.id.eq(id)).first();
  if (!itemRow) return null;
  const item = mapItem(itemRow);

  let valuesFailed = false;
  let historyFailed = false;
  let valueHistoryFailed = false;
  let lockedFailed = false;

  const [valueRows, historyRows, locked, people, org] = await Promise.all([
    Promise.resolve(db.orm.portal.ItemValue.where((row) => row.itemId.eq(id)).all()).catch(() => {
      valuesFailed = true;
      return [];
    }),
    Promise.resolve(db.orm.portal.ProgramItemHistory.where((row) => row.itemId.eq(id)).all()).catch(() => {
      historyFailed = true;
      return [];
    }),
    callProcedure(actorId, "program_item_locked", { p_item: id }).catch(() => {
      lockedFailed = true;
      return false;
    }),
    callProcedure(actorId, "report_people", { p_org: item.organization_id }).catch(() => [] as { id: string; display_name: string }[]),
    db.orm.platform.Organization.where((row) => row.id.eq(item.organization_id)).first(),
  ]);

  const values: ItemValue[] = valueRows.map((row) => ({
    id: row.id,
    item_id: row.itemId,
    metric_id: row.metricId,
    metric_version_id: row.metricVersionId,
    value: num(row.value),
    is_estimate: row.isEstimate,
    note: row.note,
    row_version: row.rowVersion,
    updated_by: row.updatedById,
    updated_at: asIso(row.updatedAt),
  }));

  const valueIds = new Set(values.map((value) => value.id));
  let valueHistory: {
    value_id: string;
    row_version: number;
    value: string | number | null;
    is_estimate: boolean;
    note: string | null;
    changed_by: string;
    changed_at: string;
  }[] = [];
  try {
    const history = (
      await Promise.all(values.map((value) => db.orm.portal.ItemValueHistory.where((row) => row.valueId.eq(value.id)).all()))
    ).flat();
    valueHistory = history
      .filter((row) => valueIds.has(row.valueId))
      .map((row) => ({
        value_id: row.valueId,
        row_version: row.rowVersion,
        value: num(row.value),
        is_estimate: row.isEstimate,
        note: row.note,
        changed_by: row.changedById,
        changed_at: asIso(row.changedAt),
      }))
      .sort((left, right) => right.row_version - left.row_version);
  } catch {
    valueHistoryFailed = true;
  }

  const names: Record<string, string> = {};
  for (const person of (people ?? []) as { id: string; display_name: string }[]) names[person.id] = person.display_name;

  return {
    item,
    org: org
      ? { id: org.id, name: String(org.name), short_name: org.shortName, kind: org.kind }
      : null,
    values,
    history: historyRows
      .map((row) => ({
        row_version: row.rowVersion,
        action: row.action as ItemHistory["action"],
        details: (row.details ?? {}) as Record<string, unknown>,
        reason: row.reason,
        changed_by: row.changedById,
        changed_at: asIso(row.changedAt),
      }))
      .sort((left, right) => right.row_version - left.row_version) as ItemHistory[],
    valueHistory,
    locked: Boolean(locked),
    names,
    failed: Boolean(valuesFailed || historyFailed || valueHistoryFailed || lockedFailed),
  };
}
