// Task 2.4b: enrollment counts. Labels, and counting the website's participant export on the person's own
// device. No database or browser access, so tests can import it. The file never leaves the device: only the
// counts below and a fingerprint are sent. The database checks every count again.

import { parseCsv } from "../imports/csv.ts";

export const AGE_RANGES = {
  under_13: "Under 13",
  "13_17": "13 to 17",
  "18_24": "18 to 24",
  "25_34": "25 to 34",
  "35_54": "35 to 54",
  "55_64": "55 to 64",
  "65_over": "65 and over",
} as const;

export const ROLES = {
  musician: "Musician",
  actor: "Actor",
  visual_artist: "Visual artist",
  writer: "Writer",
  crew_tech: "Crew or tech",
  director_leader: "Director or program leader",
  volunteer: "Volunteer",
  other: "Other",
} as const;

export const HEARD = {
  friend_family: "Friend or family",
  another_participant: "Another participant",
  social_media: "Social media",
  caswj_website: "CASWJ website",
  caswj_event: "A CASWJ event",
  audition_rehearsal: "An audition or rehearsal",
  school: "School",
  other: "Other",
} as const;

export type BreakdownRole = "total" | "west_jordan" | "other_residents" | "age_range" | "zip" | "role" | "heard";
export type Count = { role: BreakdownRole; category: string; value: number };

// The order on the screen, with each breakdown's fixed choices (ZIP codes are open).
export const BREAKDOWNS: { role: BreakdownRole; choices: Record<string, string> | null }[] = [
  { role: "total", choices: { all: "Participants enrolled" } },
  { role: "west_jordan", choices: { all: "Live in West Jordan" } },
  { role: "other_residents", choices: { all: "From other communities" } },
  { role: "age_range", choices: AGE_RANGES },
  { role: "role", choices: ROLES },
  { role: "heard", choices: HEARD },
  { role: "zip", choices: null },
];

export const NOT_VALID_ZIP = "not_valid";
export const zipLabel = (c: string) => (c === NOT_VALID_ZIP ? "Not given or not valid" : c);

export function categoryLabel(role: BreakdownRole, category: string): string {
  if (role === "zip") return zipLabel(category);
  return BREAKDOWNS.find((b) => b.role === role)?.choices?.[category] ?? category;
}

// The export's columns this task reads (criterion 8). Every other column is ignored.
export const COLUMNS = {
  id: "ID",
  email: "Email Address",
  age: "Age Range",
  resident: "West Jordan Resident (True/False)",
  roles: "Primary Participant Role(s)",
  zip: "Zip Code",
  programs: "Program(s) Participating In",
  years: "Enrollment Years",
  heard: "How Heard About CASWJ",
} as const;

export const GENERAL_PROGRAM = "General Volunteer/Participant";

// The program label that means this organization (decision 4): its own name, or General
// Volunteer/Participant for CASWJ.
export const programFor = (org: { name: string; kind: "society" | "ao" }) => (org.kind === "society" ? GENERAL_PROGRAM : org.name);

const norm = (s: string) => s.toLowerCase().replace(/\s+/g, " ").trim();

// Several choices in one cell: the website writes ["A","B"]; a plain "A, B" list is accepted too.
export function splitChoices(cell: string): string[] {
  const t = cell.trim();
  if (!t) return [];
  if (t.startsWith("[")) {
    try {
      const v = JSON.parse(t);
      if (Array.isArray(v)) return v.map((x) => String(x).trim()).filter(Boolean);
    } catch {
      // Fall through to a plain list.
    }
  }
  return t
    .replace(/^\[|\]$/g, "")
    .split(/[,;]/)
    .map((x) => x.trim().replace(/^"|"$/g, "").trim())
    .filter(Boolean);
}

const keyOf = (choices: Record<string, string>, label: string) =>
  Object.entries(choices).find(([, l]) => norm(l) === norm(label))?.[0];

export const SKIP_REASONS = {
  other_org: "Not enrolled in this organization",
  other_year: "Not enrolled for this year",
  no_age: "Age range missing or not one of the form's choices",
  repeat: "Repeat of an earlier row (same ID or email)",
} as const;
export type SkipReason = keyof typeof SKIP_REASONS;

export type FileProblem = "not-csv" | "too-big" | "empty" | "bad-quotes" | "too-many-rows" | "missing-columns";
export const FILE_PROBLEMS: Record<FileProblem, string> = {
  "not-csv": "Not counted. The file must be a CSV (.csv) exported from the website's participant list.",
  "too-big": "Not counted. The file is larger than 1 MB.",
  empty: "Not counted. The file has no rows of participants.",
  "bad-quotes": "Not counted. The file has a quotation mark that is never closed, so its rows cannot be read reliably.",
  "too-many-rows": "Not counted. The file has more than 2,000 rows.",
  "missing-columns": "Not counted. The file is missing these columns:",
};

export type CountResult =
  | { ok: false; problem: FileProblem; columns?: string[] }
  | {
      ok: true;
      counts: Count[];
      counted: number;
      skipped: { row: number; reason: SkipReason }[];
      // Choices the form does not have (for example a renamed role), with how many rows had each.
      unknown: { column: string; value: string; rows: number }[];
    };

// Counts one organization's enrollment for one calendar year from the export's text (criterion 6).
export function countEnrollment(text: string, org: { name: string; kind: "society" | "ao" }, year: number): CountResult {
  const rows = parseCsv(text);
  if (rows === null) return { ok: false, problem: "bad-quotes" };
  const body = rows.filter((r) => r.some((c) => c.trim() !== ""));
  if (body.length < 2) return { ok: false, problem: "empty" };
  if (body.length - 1 > 2000) return { ok: false, problem: "too-many-rows" };
  const head = body[0].map((h) => norm(h));
  const col: Record<keyof typeof COLUMNS, number> = Object.fromEntries(
    Object.entries(COLUMNS).map(([k, label]) => [k, head.indexOf(norm(label))]),
  ) as Record<keyof typeof COLUMNS, number>;
  const missing = Object.entries(COLUMNS)
    .filter(([k]) => col[k as keyof typeof COLUMNS] < 0)
    .map(([, label]) => label);
  if (missing.length) return { ok: false, problem: "missing-columns", columns: missing };

  const program = norm(programFor(org));
  const yearText = String(year);
  const seenIds = new Set<string>();
  const seenEmails = new Set<string>();
  const tally = new Map<string, number>();
  const add = (role: BreakdownRole, category: string) => tally.set(`${role}|${category}`, (tally.get(`${role}|${category}`) ?? 0) + 1);
  const unknown = new Map<string, number>();
  const skipped: { row: number; reason: SkipReason }[] = [];
  let counted = 0;

  body.slice(1).forEach((r, i) => {
    const row = i + 2; // spreadsheet row; the heading is row 1
    const cell = (k: keyof typeof COLUMNS) => (r[col[k]] ?? "").trim();
    if (!splitChoices(cell("programs")).some((p) => norm(p) === program)) return skipped.push({ row, reason: "other_org" });
    if (!splitChoices(cell("years")).some((y) => y.replace(/\.0$/, "") === yearText)) return skipped.push({ row, reason: "other_year" });
    const age = keyOf(AGE_RANGES, cell("age"));
    if (!age) return skipped.push({ row, reason: "no_age" });
    const id = cell("id");
    const email = cell("email").toLowerCase().replace(/\s+/g, "");
    if ((id && seenIds.has(id)) || (email && seenEmails.has(email))) return skipped.push({ row, reason: "repeat" });
    if (id) seenIds.add(id);
    if (email) seenEmails.add(email);

    counted++;
    add("total", "all");
    add(/^(true|yes|1)$/i.test(cell("resident")) ? "west_jordan" : "other_residents", "all");
    add("age_range", age);
    const zip = cell("zip").match(/^(\d{5})(-\d{4})?$/)?.[1];
    add("zip", zip ?? NOT_VALID_ZIP);
    for (const [column, choices, role] of [
      ["roles", ROLES, "role"],
      ["heard", HEARD, "heard"],
    ] as const) {
      const keys = new Set<string>();
      for (const label of splitChoices(cell(column))) {
        const k = keyOf(choices, label);
        if (k) keys.add(k);
        else unknown.set(`${COLUMNS[column]}|${label}`, (unknown.get(`${COLUMNS[column]}|${label}`) ?? 0) + 1);
      }
      keys.forEach((k) => add(role, k));
    }
  });

  // Every fixed choice is sent, 0 when nobody chose it; ZIP codes only when someone gave them.
  const counts: Count[] = [];
  for (const b of BREAKDOWNS) {
    const cats = b.choices ? Object.keys(b.choices) : [...tally.keys()].filter((k) => k.startsWith("zip|")).map((k) => k.slice(4)).sort();
    for (const c of cats) counts.push({ role: b.role, category: c, value: tally.get(`${b.role}|${c}`) ?? 0 });
  }
  return {
    ok: true,
    counts,
    counted,
    skipped,
    unknown: [...unknown.entries()].map(([k, rows]) => {
      const [column, value] = k.split("|");
      return { column, value, rows };
    }),
  };
}

// Database refusals as plain words for the field or the banner.
export const ENROLLMENT_PROBLEMS: Record<string, string> = {
  age_over_total: "Not saved. The age ranges add up to more than the participants enrolled.",
  zip_over_total: "Not saved. The ZIP codes add up to more than the participants enrolled.",
  residency_over_total: "Not saved. West Jordan plus other residents add up to more than the participants enrolled.",
  enrollment_calendar_year: "Not saved. Enrollment is counted by calendar year; choose a calendar-year period.",
  enrollment_category: "Not saved. That is not one of the form's choices, or the ZIP code is not 5 digits.",
  enrollment_file_used: "Not saved. This exact file was already counted for this organization and year. Export again to count newer enrollments.",
  enrollment_counts_bad: "Not saved. The counts could not be read. Choose the file again.",
};

export function enrollmentProblem(message: string | undefined): string | undefined {
  return Object.keys(ENROLLMENT_PROBLEMS).find((k) => message?.includes(k));
}
