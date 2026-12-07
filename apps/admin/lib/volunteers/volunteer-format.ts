// Task 2.7: reading a Volunteer Log CSV or a Clockify export on the administrator's device. Plain functions
// with no database or browser access, so tests can import them. Youth volunteers are swapped for "Youth 1",
// "Youth 2" here (decision 5), so a youth name or email never leaves the device. The database checks every
// entry again.

import { parseCsv } from "../imports/csv.ts";

export const MAX_BYTES = 3 * 1024 * 1024;
export const MAX_ROWS = 5000; // decision 11

export type Kind = "log" | "clockify";
export type OrgRef = { id: string; name: string; short_name: string };
export type Entry = {
  org: string;
  date: string;
  project: string | null;
  category: string;
  hours: number;
  name: string | null;
  email: string | null;
  youth: string | null;
  entered_by: string | null;
  row: number;
};
export type Problem = { row: number; reason: string };

export type FileProblem = "not-csv" | "too-big" | "empty" | "bad-quotes" | "too-many-rows" | "not-volunteer-file" | "missing-columns";
export const FILE_PROBLEMS: Record<FileProblem, string> = {
  "not-csv": "Not imported. The file must be a CSV (.csv).",
  "too-big": "Not imported. The file is larger than 3 MB.",
  empty: "Not imported. The file is empty.",
  "bad-quotes": "Not imported. The file has a quotation mark that is never closed, so its rows cannot be read reliably.",
  "too-many-rows": "Not imported. The file has more than 5,000 rows.",
  "not-volunteer-file":
    "Not imported. This does not look like a Volunteer Log (Date, Volunteer, Group / Organization, Task Category, Hours) or a Clockify detailed export (Start Date, User, Tags, Duration).",
  "missing-columns": "Not imported. A needed column is missing:",
};

export type ReadResult =
  | {
      ok: true;
      kind: Kind;
      entries: Entry[];
      problems: Problem[];
      orgs: string[];
      youthCount: number;
      adultCount: number;
    }
  | { ok: false; problem: FileProblem; columns?: string[] };

const norm = (s: string) =>
  s
    .toLowerCase()
    .replace(/&/g, " and ")
    .replace(/[^a-z0-9]+/g, " ")
    .trim();

// Dates as the sheet or Clockify writes them: 2026-03-01, 3/1/2026, 03/01/2026.
export function parseDate(raw: string): string | null {
  const t = raw.trim();
  let y: number, m: number, d: number;
  let r = /^(\d{4})-(\d{1,2})-(\d{1,2})/.exec(t);
  if (r) {
    [y, m, d] = [Number(r[1]), Number(r[2]), Number(r[3])];
  } else if ((r = /^(\d{1,2})\/(\d{1,2})\/(\d{4})\b/.exec(t))) {
    [m, d, y] = [Number(r[1]), Number(r[2]), Number(r[3])];
  } else return null;
  const dt = new Date(Date.UTC(y, m - 1, d));
  if (dt.getUTCFullYear() !== y || dt.getUTCMonth() !== m - 1 || dt.getUTCDate() !== d) return null;
  return `${y}-${String(m).padStart(2, "0")}-${String(d).padStart(2, "0")}`;
}

// Hours: a number (2, 2.5), or h:mm(:ss) as Clockify's "Duration (h)" writes it. Rounded to the cent of an hour.
export function parseHours(raw: string): number | null {
  const t = raw.trim();
  if (t === "") return null;
  if (/^\d+(\.\d+)?$/.test(t)) return Math.round(Number(t) * 100) / 100;
  const r = /^(\d+):(\d{2})(?::(\d{2}))?$/.exec(t);
  if (r) return Math.round((Number(r[1]) + Number(r[2]) / 60 + Number(r[3] ?? 0) / 3600) * 100) / 100;
  return null;
}

function timeOf(raw: string): number | null {
  const r = /^(\d{1,2}):(\d{2})(?::\d{2})?\s*(am|pm)?$/i.exec(raw.trim());
  if (!r) return null;
  let h = Number(r[1]);
  const ap = r[3]?.toLowerCase();
  if (ap === "pm" && h < 12) h += 12;
  if (ap === "am" && h === 12) h = 0;
  return h * 60 + Number(r[2]);
}

const tagsOf = (raw: string) =>
  raw
    .split(/[,;]/)
    .map((t) => t.trim())
    .filter(Boolean);

const COL = {
  log: { date: "date", project: "project event", name: "volunteer", org: "group organization", category: "task category", start: "start time", end: "end time", manual: "manual hours", hours: "hours", tags: "tags", entered: "entered by" },
  clockify: { project: "project", name: "user", email: "email", tags: "tags", date: "start date", start: "start time", end: "end time", hours: "duration decimal", hoursH: "duration h" },
} as const;

export function detectKind(headings: string[]): Kind | null {
  const h = new Set(headings.map(norm));
  if (h.has("start date") && h.has("user") && (h.has("duration decimal") || h.has("duration h"))) return "clockify";
  if (h.has("date") && h.has("volunteer") && h.has("group organization")) return "log";
  return null;
}

export function readVolunteers(
  fileName: string,
  size: number,
  text: string,
  year: { starts_on: string; ends_on: string },
  orgs: OrgRef[],
  categories: string[],
  today: string,
): ReadResult {
  if (!/\.csv$/i.test(fileName.trim())) return { ok: false, problem: "not-csv" };
  if (size > MAX_BYTES) return { ok: false, problem: "too-big" };
  if (size === 0 || text.trim() === "") return { ok: false, problem: "empty" };
  if (text.includes("\u0000")) return { ok: false, problem: "not-csv" };
  const all = parseCsv(text);
  if (!all) return { ok: false, problem: "bad-quotes" };
  const blank = (r: string[]) => r.every((c) => c.trim() === "");
  const headingIndex = all.findIndex((r) => !blank(r));
  if (headingIndex < 0) return { ok: false, problem: "empty" };
  const headings = all[headingIndex].map((h) => h.trim());
  const kind = detectKind(headings);
  if (!kind) return { ok: false, problem: "not-volunteer-file" };
  if (all.length - headingIndex - 1 > MAX_ROWS) return { ok: false, problem: "too-many-rows" };
  // The first column with that heading (the Clockify Import tab repeats some headings further right).
  const idx = (key: string) => headings.findIndex((h) => norm(h) === key);
  const need = kind === "log" ? ["date", "volunteer", "group organization", "task category"] : ["start date", "user", "tags"];
  const missing = need.filter((k) => idx(k) < 0);
  if (missing.length) return { ok: false, problem: "missing-columns", columns: missing };

  const orgByName = (s: string) => {
    const n = norm(s);
    return orgs.find((o) => norm(o.name) === n || norm(o.short_name) === n) ?? null;
  };
  const catByName = (s: string) => categories.find((c) => norm(c) === norm(s)) ?? null;
  const cell = (cells: string[], key: string) => {
    const i = idx(key);
    return i < 0 ? "" : (cells[i] ?? "").trim();
  };

  const entries: Entry[] = [];
  const problems: Problem[] = [];
  const seen = new Map<string, number>();
  // Youth numbering per organization, in the order youth first appear in the file.
  const youthIds = new Map<string, Map<string, number>>();
  const adults = new Set<string>();

  for (let i = headingIndex + 1; i < all.length; i++) {
    const cells = all[i];
    if (blank(cells)) continue;
    const rowNo = i + 1;
    const fail = (reason: string) => problems.push({ row: rowNo, reason });

    const tags = tagsOf(cell(cells, "tags"));
    const youth = tags.some((t) => norm(t) === "youth");
    let org: OrgRef | null = null;
    let category: string | null = null;
    if (kind === "log") {
      const o = cell(cells, COL.log.org);
      if (!o) { fail("No organization"); continue; }
      org = orgByName(o);
      if (!org) { fail(`Unknown organization "${o}"`); continue; }
      const c = cell(cells, COL.log.category);
      category = c ? catByName(c) : null;
      if (!category) { fail(c ? `Unknown task category "${c}"` : "No task category"); continue; }
    } else {
      const orgTags = tags.map(orgByName).filter((o): o is OrgRef => Boolean(o));
      const ids = [...new Set(orgTags.map((o) => o.id))];
      if (ids.length === 0) { fail("No organization tag"); continue; }
      if (ids.length > 1) { fail("More than one organization tag"); continue; }
      org = orgTags[0];
      const cats = [...new Set(tags.map(catByName).filter((c): c is string => Boolean(c)))];
      if (cats.length === 0) { fail("No task category tag"); continue; }
      if (cats.length > 1) { fail("More than one task category tag"); continue; }
      category = cats[0];
    }

    const date = parseDate(cell(cells, kind === "log" ? COL.log.date : COL.clockify.date));
    if (!date) { fail("Missing or unreadable date"); continue; }
    if (date < year.starts_on || date > year.ends_on) { fail("Date outside the chosen year"); continue; }
    if (date > today) { fail("Date in the future"); continue; }

    let hours: number | null;
    if (kind === "log") {
      hours = parseHours(cell(cells, COL.log.hours)) ?? parseHours(cell(cells, COL.log.manual));
    } else {
      hours = parseHours(cell(cells, COL.clockify.hours)) ?? parseHours(cell(cells, COL.clockify.hoursH));
    }
    if (hours === null) {
      const s = timeOf(cell(cells, "start time"));
      const e = timeOf(cell(cells, "end time"));
      if (s !== null && e !== null && e > s) hours = Math.round(((e - s) / 60) * 100) / 100;
    }
    if (hours === null) { fail("No hours"); continue; }
    if (hours <= 0 || hours > 24) { fail("Hours must be more than 0 and at most 24"); continue; }

    const name = cell(cells, kind === "log" ? COL.log.name : COL.clockify.name) || null;
    const emailRaw = kind === "clockify" ? cell(cells, COL.clockify.email) : "";
    const email = emailRaw ? emailRaw.toLowerCase() : null;
    if (!name && !email) { fail("No volunteer"); continue; }
    if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) { fail("Email does not look like an email"); continue; }
    const project = cell(cells, kind === "log" ? COL.log.project : COL.clockify.project) || null;
    const start = cell(cells, "start time");

    const dupKey = [date, norm(email ?? name ?? ""), org.id, norm(project ?? ""), start, hours].join("|");
    const earlier = seen.get(dupKey);
    if (earlier) { fail(`Repeats row ${earlier}`); continue; }
    seen.set(dupKey, rowNo);

    let youthLabel: string | null = null;
    if (youth) {
      const per = youthIds.get(org.id) ?? new Map<string, number>();
      youthIds.set(org.id, per);
      const who = norm(email ?? name ?? "");
      if (!per.has(who)) per.set(who, per.size + 1);
      youthLabel = `Youth ${per.get(who)}`;
    } else {
      adults.add(`${org.id}|${norm(email ?? name ?? "")}`);
    }

    entries.push({
      org: org.id,
      date,
      project: project ? project.slice(0, 200) : null,
      category,
      hours,
      // Decision 5: a youth's name and email stop here.
      name: youth ? null : name ? name.slice(0, 200) : null,
      email: youth ? null : email,
      youth: youthLabel,
      entered_by: kind === "log" ? cell(cells, COL.log.entered).slice(0, 200) || null : null,
      row: rowNo,
    });
  }

  return {
    ok: true,
    kind,
    entries,
    problems,
    orgs: [...new Set(entries.map((e) => e.org))],
    youthCount: [...youthIds.values()].reduce((s, m) => s + m.size, 0),
    adultCount: adults.size,
  };
}

// Preview totals per organization (criterion 7).
export function previewTotals(entries: Entry[]) {
  const out = new Map<string, { entries: number; hours: number; volunteers: number; months: Map<string, number>; categories: Map<string, number> }>();
  const people = new Map<string, Set<string>>();
  for (const e of entries) {
    const t = out.get(e.org) ?? { entries: 0, hours: 0, volunteers: 0, months: new Map(), categories: new Map() };
    t.entries++;
    t.hours = Math.round((t.hours + e.hours) * 100) / 100;
    const m = e.date.slice(0, 7);
    t.months.set(m, Math.round(((t.months.get(m) ?? 0) + e.hours) * 100) / 100);
    t.categories.set(e.category, Math.round(((t.categories.get(e.category) ?? 0) + e.hours) * 100) / 100);
    const set = people.get(e.org) ?? new Set();
    set.add(e.email ?? (e.name ? `n:${e.name.toLowerCase()}` : `y:${e.youth}`));
    people.set(e.org, set);
    t.volunteers = set.size;
    out.set(e.org, t);
  }
  return out;
}

export const VOLUNTEER_PROBLEMS: Record<string, string> = {
  volunteer_file_used: "Not imported. This file was already imported for this year.",
  volunteer_entries_bad: "Not imported. Some entries could not be saved; nothing from the file was kept. Check the file and try again.",
  volunteer_calendar_year: "Volunteer hours belong to a calendar year. Choose a calendar-year period.",
};

export function volunteerProblem(message: string | undefined): string | null {
  if (!message) return null;
  return Object.keys(VOLUNTEER_PROBLEMS).find((k) => message.includes(k)) ?? null;
}

export const MONTH_NAMES = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
export const monthLabel = (ym: string) => `${MONTH_NAMES[Number(ym.slice(5, 7)) - 1]} ${ym.slice(0, 4)}`;
export const hoursText = (h: number | null) =>
  h === null ? "Not imported" : `${h.toLocaleString("en-US", { maximumFractionDigits: 2 })} ${h === 1 ? "hour" : "hours"}`;
