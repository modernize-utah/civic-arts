// Step 14 (docs/tasks/task-14-calendar-criteria.md): the season calendar's plain rules. No database or browser
// access, so the pages, the server actions and the tests use the same functions. The database checks every
// saved row again.
import { parseCsv } from "../imports/csv.ts";

export type Status = "tentative" | "confirmed" | "cancelled";
export const STATUSES: Status[] = ["tentative", "confirmed", "cancelled"];
export const STATUS_LABEL: Record<Status, string> = { tentative: "Tentative", confirmed: "Confirmed", cancelled: "Cancelled" };
// BDG-10: Confirmed good, Tentative warning, Cancelled neutral (Part A.4).
export const STATUS_TONE: Record<Status, "good" | "warn" | "muted"> = { confirmed: "good", tentative: "warn", cancelled: "muted" };

export const MAX_NAME = 120;
export const MAX_NOTES = 1000;
export const MAX_VENUE_NOTE = 120;
export const NOTES_HINT = "Dates and logistics only. No names of youth or private contact details.";

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
export const MONTH_NAMES = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
export const WEEKDAYS = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];

// Dates are calendar days (YYYY-MM-DD), worked out in UTC so no time zone moves them.
export function parseIso(d: string): Date {
  const [y, m, day] = d.split("-").map(Number);
  return new Date(Date.UTC(y, m - 1, day));
}
export function iso(d: Date): string {
  return d.toISOString().slice(0, 10);
}
export function addDays(d: string, n: number): string {
  const x = parseIso(d);
  x.setUTCDate(x.getUTCDate() + n);
  return iso(x);
}
export function isIsoDate(s: unknown): s is string {
  if (typeof s !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(s)) return false;
  return iso(parseIso(s)) === s;
}

// Part B.7: weeks run Sunday to Saturday; week 1 is the week containing January 1 of the date's own year
// (the same rule as the database's app.portal_week).
export function portalWeek(d: string): number {
  const date = parseIso(d);
  const jan1 = new Date(Date.UTC(date.getUTCFullYear(), 0, 1));
  const firstSunday = jan1.getTime() - jan1.getUTCDay() * 86400000;
  return Math.floor((date.getTime() - firstSunday) / (7 * 86400000)) + 1;
}

// "Feb 27", or "Mar 5 to Mar 28"; the year is shown only when a run crosses into another year.
export function dateRange(start: string, end: string): string {
  const s = parseIso(start);
  const e = parseIso(end);
  const one = (d: Date, year: boolean) => `${MONTHS[d.getUTCMonth()]} ${d.getUTCDate()}${year ? `, ${d.getUTCFullYear()}` : ""}`;
  if (start === end) return one(s, false);
  const crosses = s.getUTCFullYear() !== e.getUTCFullYear();
  return `${one(s, crosses)} to ${one(e, crosses)}`;
}

// "7:30 PM"; blank when all-day.
export function timeLabel(t: string | null | undefined): string {
  if (!t) return "";
  const [h, m] = t.split(":").map(Number);
  const hour = h % 12 === 0 ? 12 : h % 12;
  return `${hour}:${String(m).padStart(2, "0")} ${h < 12 ? "AM" : "PM"}`;
}
export function timesLabel(start: string | null, end: string | null): string {
  if (!start) return "All day";
  return end ? `${timeLabel(start)} to ${timeLabel(end)}` : timeLabel(start);
}

// List grouping (Part A.4): events by the month they start in, in date order.
export function groupByMonth<T extends { start_date: string }>(events: T[]): { key: string; label: string; events: T[] }[] {
  const groups = new Map<string, T[]>();
  for (const e of [...events].sort((a, b) => a.start_date.localeCompare(b.start_date))) {
    const key = e.start_date.slice(0, 7);
    groups.set(key, [...(groups.get(key) ?? []), e]);
  }
  return [...groups.entries()].map(([key, list]) => ({
    key,
    label: `${MONTH_NAMES[Number(key.slice(5, 7)) - 1]} ${key.slice(0, 4)}`,
    events: list,
  }));
}

// CAL-01 month grid (Part A.5): the weeks that show a month, Sunday to Saturday, each with its portal week number
// (of its Sunday's year or, for the first row of January, week 1). A run of several days shows on each of its days.
export type GridDay = { date: string; inMonth: boolean };
export type GridWeek = { week: number; days: GridDay[] };
export function monthGrid(year: number, month: number): GridWeek[] {
  const first = new Date(Date.UTC(year, month - 1, 1));
  const last = new Date(Date.UTC(year, month, 0));
  let cur = iso(new Date(first.getTime() - first.getUTCDay() * 86400000));
  const end = iso(new Date(last.getTime() + (6 - last.getUTCDay()) * 86400000));
  const weeks: GridWeek[] = [];
  while (cur <= end) {
    const days: GridDay[] = [];
    for (let i = 0; i < 7; i++) {
      const d = addDays(cur, i);
      days.push({ date: d, inMonth: Number(d.slice(5, 7)) === month && Number(d.slice(0, 4)) === year });
    }
    // The week number of the row as the portal counts it in the shown month's year.
    const inYear = days.find((d) => Number(d.date.slice(0, 4)) === year)!.date;
    weeks.push({ week: portalWeek(inYear), days });
    cur = addDays(cur, 7);
  }
  return weeks;
}
export function eventsOnDay<T extends { start_date: string; end_date: string }>(events: T[], day: string): T[] {
  return events.filter((e) => e.start_date <= day && e.end_date >= day);
}

// Google sync state shown per event (Part A.4): sent, waiting, problem, or not sent.
export type SyncRow = { target: "venue" | "caswj"; sent_version: number | null; cancelled: boolean; last_problem: string | null };
export type SyncState = "sent" | "waiting" | "problem" | "not-sent";
export const SYNC_LABEL: Record<SyncState, string> = { sent: "Sent", waiting: "Waiting", problem: "Problem", "not-sent": "Not sent" };
export function syncState(e: { status: Status; row_version: number }, rows: SyncRow[]): SyncState {
  if (rows.some((r) => r.last_problem)) return "problem";
  if (e.status === "confirmed") {
    if (rows.length === 0) return "waiting";
    return rows.every((r) => !r.cancelled && r.sent_version === e.row_version) ? "sent" : "waiting";
  }
  // Tentative or Cancelled: a copy still on Google is waiting to be cancelled (for example after an AO leader changed a
  // Confirmed event, which sets it back to Tentative; an administrator's next send removes the copy).
  return rows.some((r) => !r.cancelled && r.sent_version !== null) ? "waiting" : "not-sent";
}

// The Google copy (Part D.2): name, organization, venue, dates or times, and the portal link. Notes are never sent.
export function googleEventBody(
  e: { name: string; start_date: string; end_date: string; start_time: string | null; end_time: string | null },
  owner: string,
  venue: string | null,
  link: string,
) {
  const description = [`Organization: ${owner}`, venue ? `Venue: ${venue}` : null, `Managed in the CASWJ Portal: ${link}`]
    .filter(Boolean)
    .join("\n");
  const tz = "America/Denver";
  const hm = (t: string) => (t.length === 5 ? `${t}:00` : t.slice(0, 8));
  const start = e.start_time ? { dateTime: `${e.start_date}T${hm(e.start_time)}`, timeZone: tz } : { date: e.start_date };
  // All-day: Google's end date is the day after the last day. Timed with no end time: the copy ends when it starts.
  const end = e.start_time
    ? { dateTime: `${e.end_date}T${hm(e.end_time ?? e.start_time)}`, timeZone: tz }
    : { date: addDays(e.end_date, 1) };
  return {
    summary: `${e.name} (${owner})`,
    location: venue ?? undefined,
    description,
    start,
    end,
    source: { title: "CASWJ Portal", url: link },
  };
}

// ---- Part C: import from the YoY sheet's Event Calendar Schedule tab ------------------------------------------

export const IMPORT_MAX_BYTES = 512 * 1024;
export const IMPORT_MAX_ROWS = 500;

export type Owner = { id: string; name: string; kind: "society" | "ao" | "partner" };
export type VenueRef = { id: string; name: string };
// Each sheet venue name maps to a Venues list entry and an optional space, kept in the venue note.
export type VenueMap = Record<string, { venue_id: string; note: string | null } | undefined>;

// The usual matches (Part C.3), confirmed or changed by the administrator in the preview.
const KNOWN_VENUES: Record<string, { venue: string; note: string | null }> = {
  "cvcucac-full": { venue: "canyon view credit union community & arts center", note: "Full" },
  "cvcucac-gp rooms": { venue: "canyon view credit union community & arts center", note: "GP Rooms" },
  "cvcucac-lobby": { venue: "canyon view credit union community & arts center", note: "Lobby" },
  corner: { venue: "caswj corner", note: null },
  viridian: { venue: "viridian event center", note: null },
  "community room": { venue: "west jordan city hall community room", note: null },
  "veterans memorial park": { venue: "veterans memorial park", note: null },
};
const plain = (s: string) => s.toLowerCase().replace(/[’']/g, "").replace(/\s+/g, " ").trim();

export function guessVenueMap(sheetNames: string[], venues: VenueRef[]): VenueMap {
  const map: VenueMap = {};
  for (const name of sheetNames) {
    const known = KNOWN_VENUES[plain(name)];
    const target = known ? known.venue : plain(name);
    const v = venues.find((x) => plain(x.name) === target);
    map[name] = v ? { venue_id: v.id, note: known?.note ?? null } : undefined;
  }
  return map;
}

// "5/22/2027" (the sheet's dates) to 2027-05-22.
export function sheetDate(s: string | undefined): string | null {
  const m = /^\s*(\d{1,2})\/(\d{1,2})\/(\d{4})\s*$/.exec(s ?? "");
  if (!m) return null;
  const d = `${m[3]}-${m[1].padStart(2, "0")}-${m[2].padStart(2, "0")}`;
  return isIsoDate(d) ? d : null;
}

// Part C.4: a row with a question in its notes or name, a backup or fallback date, an option, or no event name
// comes in as Tentative. Others come in as Confirmed.
const OPEN = /\?|\bconfirm\b|\boptions?\b|\bfall ?back\b|\bback-?up\b/i;
export function isOpenRow(name: string, notes: string): boolean {
  return name === "" || OPEN.test(name) || OPEN.test(notes);
}

export const normName = (s: string) => s.trim().replace(/\s+/g, " ").toLowerCase();
export const dupKey = (owner: string, start: string, name: string) => `${owner}|${start}|${normName(name)}`;

export type PreviewRow = {
  row: number;
  owner: Owner | null;
  ownerText: string;
  name: string;
  sheetVenue: string;
  start: string | null;
  end: string | null;
  week: number | null;
  status: "tentative" | "confirmed";
  notes: string;
  outcome: "add" | "duplicate" | "problem" | "other-year";
  problem?: string;
};

export type FileRead =
  | { ok: true; rows: PreviewRow[]; sheetVenues: string[] }
  | { ok: false; problem: string };

const HEADINGS = ["year", "artistic organization", "venue", "event name", "start date", "end date", "notes"] as const;

// Reads the CSV and checks every row against the organizations, partners and the year. Venues are checked
// separately (checkVenues), since their mapping is chosen in the preview.
export function readSheet(
  text: string,
  year: number,
  owners: Owner[],
  existing: Set<string>,
): FileRead {
  if (text.length > IMPORT_MAX_BYTES) return { ok: false, problem: "The file is larger than 512 KB." };
  const cells = parseCsv(text);
  if (!cells) return { ok: false, problem: "The file has a quotation mark that is never closed, so its rows cannot be read." };
  const body = cells.filter((r) => r.some((c) => c.trim() !== ""));
  if (body.length < 2) return { ok: false, problem: "The file has no rows of events under the headings." };
  const head = body[0].map((h) => plain(h));
  const col: Record<string, number> = {};
  for (const h of HEADINGS) {
    const i = head.indexOf(h);
    if (i < 0 && h !== "notes") {
      return { ok: false, problem: "The first row must be the Event Calendar Schedule headings (Year, Artistic Organization, Venue, Event Name, Start Date, End Date, Notes)." };
    }
    col[h] = i;
  }
  if (body.length - 1 > IMPORT_MAX_ROWS) return { ok: false, problem: `The file has more than ${IMPORT_MAX_ROWS} rows.` };
  const get = (r: string[], h: (typeof HEADINGS)[number]) => (col[h] >= 0 ? (r[col[h]] ?? "").trim() : "");

  const seen = new Set<string>();
  const rows: PreviewRow[] = [];
  const venues = new Set<string>();
  body.slice(1).forEach((r, i) => {
    const rowNo = i + 2;
    const ownerText = get(r, "artistic organization");
    const owner = owners.find((o) => plain(o.name) === plain(ownerText)) ?? null;
    let name = get(r, "event name").replace(/\s+/g, " ");
    const notes = get(r, "notes");
    const open = isOpenRow(name, notes);
    if (name === "" && owner) name = `${owner.name} concert`;
    const start = sheetDate(get(r, "start date"));
    const end = sheetDate(get(r, "end date")) ?? start;
    const sheetVenue = get(r, "venue");
    const base: PreviewRow = {
      row: rowNo,
      owner,
      ownerText,
      name,
      sheetVenue,
      start,
      end,
      week: start ? portalWeek(start) : null,
      status: open ? "tentative" : "confirmed",
      notes,
      outcome: "add",
    };
    const y = Number(get(r, "year")) || (start ? Number(start.slice(0, 4)) : NaN);
    if (y !== year) return rows.push({ ...base, outcome: "other-year" });
    if (sheetVenue) venues.add(sheetVenue);
    let problem: string | undefined;
    if (!owner) problem = `Unknown organization "${ownerText || "(blank)"}"`;
    else if (!start) problem = "Missing or unreadable start date";
    else if (!end || end < start) problem = "End date before start date";
    else if (name.length > MAX_NAME) problem = `Event name longer than ${MAX_NAME} characters`;
    else if (notes.length > MAX_NOTES) problem = `Notes longer than ${MAX_NOTES} characters`;
    else if (!sheetVenue) problem = "Missing venue";
    if (problem) return rows.push({ ...base, outcome: "problem", problem });
    const key = dupKey(owner!.id, start!, name);
    if (existing.has(key) || seen.has(key)) return rows.push({ ...base, outcome: "duplicate" });
    seen.add(key);
    rows.push(base);
  });
  return { ok: true, rows, sheetVenues: [...venues].sort() };
}

// Part C.3: the import stops until every sheet venue name in the year's rows is mapped to the Venues list.
export function unmappedVenues(sheetVenues: string[], map: VenueMap): string[] {
  return sheetVenues.filter((v) => !map[v]);
}

// The rows the database is asked to save, in the shape import_season_events expects.
export function importPayload(rows: PreviewRow[], map: VenueMap) {
  return rows
    .filter((r) => r.outcome === "add")
    .map((r) => {
      const v = map[r.sheetVenue]!;
      return {
        row: r.row,
        organization_id: r.owner!.kind === "partner" ? null : r.owner!.id,
        partner_id: r.owner!.kind === "partner" ? r.owner!.id : null,
        name: r.name,
        venue_id: v.venue_id,
        venue_note: v.note,
        start_date: r.start,
        end_date: r.end,
        status: r.status,
        notes: r.notes || null,
      };
    });
}

export function failedPayload(rows: PreviewRow[]) {
  return rows.filter((r) => r.outcome === "problem").map((r) => ({ row: r.row, reason: r.problem }));
}

// Event form checks shared by the page and the server action.
export type EventInput = {
  owner: string; // "org:<id>" or "partner:<id>"
  name: string;
  venue_id: string | null;
  venue_note: string | null;
  start_date: string;
  end_date: string;
  start_time: string | null;
  end_time: string | null;
  notes: string | null;
};
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const TIME = /^([01]\d|2[0-3]):[0-5]\d$/;
export function checkEvent(f: Record<string, string | undefined>): { ok: true; value: EventInput } | { ok: false; msg: string } {
  const s = (k: string) => (f[k] ?? "").trim();
  const owner = s("owner");
  const [kind, id] = owner.split(":");
  if (!(kind === "org" || kind === "partner") || !UUID.test(id ?? "")) return { ok: false, msg: "calendar-owner" };
  const name = s("name").replace(/\s+/g, " ");
  if (!name || name.length > MAX_NAME) return { ok: false, msg: "calendar-name" };
  const start = s("start_date");
  const end = s("end_date") || start;
  if (!isIsoDate(start) || !isIsoDate(end)) return { ok: false, msg: "calendar-dates" };
  if (end < start) return { ok: false, msg: "calendar-end-before-start" };
  const st = s("start_time") || null;
  const et = s("end_time") || null;
  if ((st && !TIME.test(st)) || (et && !TIME.test(et)) || (et && !st) || (st && et && start === end && et <= st)) {
    return { ok: false, msg: "calendar-times" };
  }
  const venue = s("venue_id") || null;
  if (venue && !UUID.test(venue)) return { ok: false, msg: "calendar-venue" };
  const vn = s("venue_note") || null;
  if (vn && vn.length > MAX_VENUE_NOTE) return { ok: false, msg: "calendar-venue" };
  const notes = s("notes") || null;
  if (notes && notes.length > MAX_NOTES) return { ok: false, msg: "calendar-notes" };
  return { ok: true, value: { owner, name, venue_id: venue, venue_note: vn, start_date: start, end_date: end, start_time: st, end_time: et, notes } };
}

// The organization or partner an event belongs to, and its venue in words.
export function ownerOf<O extends { id: string }, P extends { id: string }>(e: { organization_id: string | null; partner_id: string | null }, orgs: O[], partners: P[]): O | P | null {
  return orgs.find((o) => o.id === e.organization_id) ?? partners.find((p) => p.id === e.partner_id) ?? null;
}
export function venueText(e: { venue_id: string | null; venue_note: string | null }, venues: { id: string; name: string }[]): string {
  const v = venues.find((x) => x.id === e.venue_id);
  return [v?.name, e.venue_note].filter(Boolean).join(", ");
}
