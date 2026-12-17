// Task 2.4: events, rehearsals, productions, and venues. Labels and rules shared by the server and the
// browser. No database access, so tests can import it. The database checks every rule again.

import type { Metric, MetricVersion } from "../admin/metrics-format.ts";

export const ACTIVITY_TYPES = {
  performance: "Performance",
  class: "Class (open to the public)",
  workshop: "Workshop (open to the public)",
  festival_day: "Festival or conference day",
  film_lecture: "Film or lecture",
  exhibition_day: "Venue or exhibition day",
  virtual_live: "Virtual-live",
  audition: "Audition (not a public activity)",
} as const;

export const REHEARSAL_KINDS = {
  full_group: "Full group",
  sectional: "Sectional or small group",
  tech_dress: "Tech or dress rehearsal",
  member_class: "Class or workshop for members",
} as const;

export const RESIDENCY_METHODS = { ticketing: "Ticketing", sign_in: "Sign-in", estimate: "Estimate" } as const;

export type ItemKind = "event" | "rehearsal";

export type Item = {
  id: string;
  organization_id: string;
  kind: ItemKind;
  item_date: string;
  name: string;
  activity_type: keyof typeof ACTIVITY_TYPES | null;
  rehearsal_kind: keyof typeof REHEARSAL_KINDS | null;
  venue_id: string | null;
  venue_other: string | null;
  setup_id: string | null;
  production_id: string | null;
  is_free: boolean | null;
  residency_method: keyof typeof RESIDENCY_METHODS | null;
  cancelled_at: string | null;
  removed_at: string | null;
  removed_reason: string | null;
  row_version: number;
  updated_by: string;
  updated_at: string;
};

export type Venue = {
  id: string;
  name: string;
  street: string | null;
  city: string | null;
  zip: string | null;
  county: string | null;
  capacity: number | null;
  retired_at: string | null;
  updated_at: string;
  setups?: VenueSetup[];
};

// Task 2.4c (docs/tasks/task-2-4c-criteria.md): a named seating layout at a venue, with its own capacity.
export type VenueSetup = {
  id: string;
  venue_id: string;
  name: string;
  capacity: number;
  notes: string | null;
  is_usual: boolean;
  retired_at: string | null;
  updated_at: string;
};

export const MAX_SETUP_NAME = 80;
export const MAX_SETUP_NOTES = 500;

// Criterion 1: name required (up to 80), capacity a whole number 0 or more, notes optional (up to 500).
export type SetupCheck =
  | { ok: true; name: string; capacity: number; notes: string | null }
  | { ok: false; msg: string };

export function checkSetup(name: unknown, capacity: unknown, notes: unknown): SetupCheck {
  const n = typeof name === "string" ? name.trim().replace(/\s+/g, " ") : "";
  const c = typeof capacity === "string" ? capacity.trim() : "";
  const t = typeof notes === "string" ? notes.trim() : "";
  if (!n || n.length > MAX_SETUP_NAME) return { ok: false, msg: "setup-invalid" };
  if (!/^\d{1,7}$/.test(c)) return { ok: false, msg: "setup-invalid" };
  if (t.length > MAX_SETUP_NOTES) return { ok: false, msg: "setup-invalid" };
  return { ok: true, name: n, capacity: Number(c), notes: t || null };
}

// The setups that can be chosen on an event: not retired, usual first, then by name. A retired setup
// already on the event stays in the list (criterion 2).
export function setupChoices(setups: VenueSetup[] | undefined, current: string | null = null): VenueSetup[] {
  return (setups ?? [])
    .filter((s) => !s.retired_at || s.id === current)
    .sort((a, b) => Number(b.is_usual) - Number(a.is_usual) || a.name.localeCompare(b.name));
}

export const setupLabel = (s: Pick<VenueSetup, "name" | "capacity" | "retired_at">) =>
  `${s.name}, capacity ${s.capacity}${s.retired_at ? " (retired)" : ""}`;

export type Production = { id: string; organization_id: string; name: string; removed_at: string | null };

export const typeLabel = (i: Pick<Item, "kind" | "activity_type" | "rehearsal_kind">) =>
  i.kind === "event"
    ? (i.activity_type ? ACTIVITY_TYPES[i.activity_type] : "Event")
    : `Rehearsal: ${i.rehearsal_kind ? REHEARSAL_KINDS[i.rehearsal_kind] : ""}`;

// Counts typed in on each kind of item, in screen order (catalog names; criteria "What each item holds").
export const EVENT_METRICS = [
  "Attendance per event",
  "West Jordan residents at the event",
  "Non-West Jordan residents at the event",
  "Venue capacity for the event",
  "Tickets sold",
  "Complimentary tickets",
  "Tickets checked in",
  "Free or discounted tickets used",
] as const;

export const REHEARSAL_METRICS = [
  "Participants present at a rehearsal",
  "Participants called to a rehearsal",
  "Participants enrolled for a rehearsal",
] as const;

// Calculated counts shown on each item, from the catalog's confirmed formulas.
export type Calc = { name: string; op: "minus" | "ratio" | "sum"; of: string[] };
export const EVENT_CALCS: Calc[] = [
  { name: "Residency unknown at the event", op: "minus", of: ["Attendance per event", "West Jordan residents at the event", "Non-West Jordan residents at the event"] },
  { name: "Capacity utilization", op: "ratio", of: ["Attendance per event", "Venue capacity for the event"] },
  { name: "Tickets issued", op: "sum", of: ["Tickets sold", "Complimentary tickets"] },
];
export const REHEARSAL_CALCS: Calc[] = [
  { name: "Rehearsal participation rate", op: "ratio", of: ["Participants present at a rehearsal", "Participants called to a rehearsal"] },
];

// N/A whenever an input is missing, or for a ratio when the divisor is zero. Never a guess.
export function calculate(op: Calc["op"], values: (number | null)[]): number | null {
  if (values.some((v) => v === null || v === undefined)) return null;
  const [a, ...rest] = values as number[];
  if (op === "sum") return [a, ...rest].reduce((s, v) => s + v, 0);
  if (op === "minus") return rest.reduce((s, v) => s - v, a);
  if (rest[0] === 0) return null;
  return Math.round((a / rest[0]) * 1000) / 10;
}

export function calcText(op: Calc["op"], v: number | null): string {
  if (v === null) return "N/A";
  return op === "ratio" ? `${v}%` : v.toLocaleString("en-US");
}

// Decision 7: the newest version that started on or before the item's date.
export function versionOn(m: Pick<Metric, "versions">, date: string): MetricVersion | undefined {
  return [...m.versions].sort((a, b) => b.version - a.version).find((v) => !v.effective_on || v.effective_on <= date);
}

export function itemMetrics(metrics: Metric[], kind: ItemKind, date: string) {
  return (kind === "event" ? EVENT_METRICS : REHEARSAL_METRICS)
    .map((name) => metrics.find((m) => m.name === name))
    .filter((m): m is Metric => Boolean(m) && !m!.retired_at)
    .map((m) => ({ metric: m, version: versionOn(m, date) }))
    .filter((x): x is { metric: Metric; version: MetricVersion } => Boolean(x.version) && !x.version!.calculated);
}

// Database refusals for items, as plain words.
export const ITEM_PROBLEMS: Record<string, string> = {
  item_duplicate: "Not added. This organization already has an item with that name on that date.",
  no_calendar_year: "Not saved. There is no open calendar-year period for that date. An administrator adds it on Reporting periods.",
  items_ao_only: "Not saved. Events and rehearsals belong to an AO, not to CASWJ itself.",
  name_required: "Not saved. Enter a name.",
  item_kind: "Not saved. Choose the type.",
  venue_retired: "Not saved. That venue is retired. Choose another, or Not listed.",
  setup_invalid: "Not saved. That setup is not at this venue or is retired. Choose another setup, or none.",
  production_org: "Not saved. Choose a production of this organization.",
  item_conflict: "Not saved. Someone else changed this item first.",
  item_removed: "Not saved. This item was removed.",
  item_cancelled: "Not saved. This item is cancelled, so its counts are not entered. Restore it first.",
  event_only: "Not saved. Only events have free or paid and the residency method.",
  report_locked: "Not saved. The calendar-year report for this date has been submitted, so it is read-only.",
  residency_over_attendance: "Not saved. West Jordan plus non-West Jordan residents cannot be more than attendance.",
  free_over_attendance: "Not saved. Free or discounted tickets used cannot be more than attendance.",
  checked_in_over_issued: "Not saved. Tickets checked in cannot be more than tickets issued (sold plus complimentary).",
  production_duplicate: "Not saved. This organization already has a production with that name.",
  production_removed: "Not saved. That production was removed.",
  reason_required: "Not saved. Say why.",
  period_archived: "Not saved. The calendar-year period for this date is archived.",
};

export function itemProblem(message: string | undefined): string | undefined {
  return Object.keys(ITEM_PROBLEMS).find((k) => message?.includes(k));
}

// Browser storage key for an item's unsaved typing (shares the Task 2.3 prefix, so sign-out clears it).
export const itemStoreKey = (prefix: string, itemId: string) => `${prefix}item:${itemId}`;
