// Task 6: reading and checking a contact CSV. Plain functions with no database or browser access, so
// the upload screen (in the browser) and the server action run exactly the same checks. The database
// checks every row again on preview and commit.

export const MAX_BYTES = 1024 * 1024; // decision 4: 1 MB
export const MAX_ROWS = 2000; // decision 4: 2,000 rows

export const FIELDS = [
  { key: "name", label: "Name" },
  { key: "email", label: "Email" },
  { key: "phone", label: "Phone" },
  { key: "city_of_residence", label: "City of residence" },
  { key: "category", label: "Category" },
] as const;

export type FieldKey = (typeof FIELDS)[number]["key"];
// One entry per file column: the field it fills, or "" when the column is not used.
export type Mapping = (FieldKey | "")[];
export type ImportRow = { row_number: number } & Partial<Record<FieldKey, string>>;

export const FIELD_LABEL: Record<FieldKey, string> = Object.fromEntries(FIELDS.map((f) => [f.key, f.label])) as Record<
  FieldKey,
  string
>;

export type FileProblem =
  | "not-csv"
  | "too-big"
  | "empty"
  | "no-heading"
  | "too-many-rows"
  | "bad-quotes"
  | "youth-columns";

export const FILE_PROBLEM_TEXT: Record<FileProblem, string> = {
  "not-csv": "Not imported. The file must be a CSV (.csv). In Excel or Google Sheets, use Save as or Download, then CSV.",
  "too-big": "Not imported. The file is larger than 1 MB.",
  empty: "Not imported. The file is empty.",
  "no-heading": "Not imported. The first row must be column headings (for example Name, Email), and at least one row of contacts must follow.",
  "too-many-rows": "Not imported. The file has more than 2,000 rows of contacts.",
  "bad-quotes": "Not imported. The file has a quotation mark that is never closed, so its rows cannot be read reliably.",
  "youth-columns":
    "Not imported. The file has columns that look like youth records. The portal does not hold youth names or individual youth records, so remove those columns (and any youth rows) and try again.",
};

// Splits CSV text into rows of cells (RFC 4180: commas, double quotes, "" inside quotes, CRLF or LF).
// Returns null when a quoted cell is never closed.
export function parseCsv(text: string): string[][] | null {
  const src = text.charCodeAt(0) === 0xfeff ? text.slice(1) : text;
  const rows: string[][] = [];
  let row: string[] = [];
  let cell = "";
  let quoted = false;
  let i = 0;
  while (i < src.length) {
    const ch = src[i];
    if (quoted) {
      if (ch === '"') {
        if (src[i + 1] === '"') {
          cell += '"';
          i += 2;
          continue;
        }
        quoted = false;
        i++;
        continue;
      }
      cell += ch;
      i++;
      continue;
    }
    if (ch === '"' && cell === "") {
      quoted = true;
      i++;
    } else if (ch === ",") {
      row.push(cell);
      cell = "";
      i++;
    } else if (ch === "\r" || ch === "\n") {
      row.push(cell);
      rows.push(row);
      row = [];
      cell = "";
      i += ch === "\r" && src[i + 1] === "\n" ? 2 : 1;
    } else {
      cell += ch;
      i++;
    }
  }
  if (quoted) return null;
  if (cell !== "" || row.length > 0) {
    row.push(cell);
    rows.push(row);
  }
  return rows;
}

const words = (heading: string) =>
  heading
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, " ")
    .trim();

// Criterion 7: headings that look like youth data. A guard, not a guarantee: the mapping also has no
// field that could hold them.
const YOUTH = /\b(youth|child|children|kid|kids|minor|minors|student|students|birth|birthday|birthdate|dob|age|grade|school|guardian|guardians)\b/;

export function youthColumns(headings: string[]): string[] {
  return headings.filter((h) => {
    const w = words(h);
    return YOUTH.test(w) || /\bdate of birth\b/.test(w);
  });
}

const GUESS: Record<FieldKey, RegExp> = {
  name: /^(name|full name|contact|contact name|display name|first name|last name|first|last|given name|surname|family name)$/,
  email: /^(e ?mail|e ?mail address|email addr)$/,
  phone: /^(phone|phone number|telephone|tel|mobile|cell|cell phone)$/,
  city_of_residence: /^(city|city of residence|town|residence|home city)$/,
  category: /^(category|type|kind|group|role|contact type)$/,
};

// Step 2: a guess for each column. Several columns can fill Name (first and last name are joined);
// every other field takes the first matching column only.
export function guessMapping(headings: string[]): Mapping {
  const used = new Set<FieldKey>();
  return headings.map((h) => {
    const w = words(h);
    for (const f of FIELDS) {
      if (GUESS[f.key].test(w) && (f.key === "name" || !used.has(f.key))) {
        used.add(f.key);
        return f.key;
      }
    }
    return "";
  });
}

export type MappingProblem = "no-name" | "field-twice";

export function checkMapping(mapping: Mapping): MappingProblem | null {
  if (!mapping.includes("name")) return "no-name";
  const others = mapping.filter((m) => m && m !== "name");
  if (new Set(others).size !== others.length) return "field-twice";
  return null;
}

export const MAPPING_PROBLEM_TEXT: Record<MappingProblem, string> = {
  "no-name": "Not imported. Choose at least one column for Name.",
  "field-twice": "Not imported. Email, Phone, City of residence, and Category can each come from one column only.",
};

export type ReadResult =
  | { ok: true; headings: string[]; body: string[][]; rowNumbers: number[] }
  | { ok: false; problem: FileProblem; columns?: string[] };

export function looksLikeCsv(fileName: string, type: string): boolean {
  return /\.csv$/i.test(fileName.trim()) && (type === "" || /^(text\/csv|text\/plain|application\/(vnd\.ms-excel|csv|octet-stream))$/i.test(type));
}

// Steps 1 and 2: the file checks of criterion 10 and the youth-column refusal of criterion 7.
export function readContactFile(fileName: string, type: string, size: number, text: string): ReadResult {
  if (!looksLikeCsv(fileName, type)) return { ok: false, problem: "not-csv" };
  if (size > MAX_BYTES) return { ok: false, problem: "too-big" };
  if (size === 0 || text.trim() === "") return { ok: false, problem: "empty" };
  // A binary file (for example an .xlsx renamed to .csv) has zero bytes in it.
  if (text.includes("\u0000")) return { ok: false, problem: "not-csv" };
  const all = parseCsv(text);
  if (!all) return { ok: false, problem: "bad-quotes" };
  const blank = (r: string[]) => r.every((c) => c.trim() === "");
  const headingIndex = all.findIndex((r) => !blank(r));
  const headings = (all[headingIndex] ?? []).map((h) => h.trim());
  const body: string[][] = [];
  const rowNumbers: number[] = [];
  all.forEach((r, i) => {
    if (i > headingIndex && !blank(r)) {
      body.push(r);
      rowNumbers.push(i + 1);
    }
  });
  if (headingIndex < 0 || headings.filter(Boolean).length === 0 || body.length === 0) return { ok: false, problem: "no-heading" };
  const youth = youthColumns(headings);
  if (youth.length > 0) return { ok: false, problem: "youth-columns", columns: youth };
  if (body.length > MAX_ROWS) return { ok: false, problem: "too-many-rows" };
  return { ok: true, headings, body, rowNumbers };
}

// Step 3 input: the mapped fields for each row. Unused columns are dropped here and never sent on.
export function mapRows(body: string[][], rowNumbers: number[], mapping: Mapping): ImportRow[] {
  return body.map((cells, i) => {
    const row: ImportRow = { row_number: rowNumbers[i] };
    const names: string[] = [];
    mapping.forEach((field, col) => {
      const v = (cells[col] ?? "").trim();
      if (!field || !v) return;
      if (field === "name") names.push(v);
      else row[field] = v;
    });
    if (names.length) row.name = names.join(" ");
    return row;
  });
}
