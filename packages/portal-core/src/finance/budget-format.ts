// Task 2.6: reading an AO's Budget & Actuals sheet, exported as CSV, on the administrator's device.
// Plain functions with no database or browser access, so tests can import them. Only the General
// Operating block is read (decision 16); the Consolidated Event and event blocks are planning tools and
// are never imported. The database checks every line again.

import { parseCsv } from "../imports/csv.ts";

export const MAX_BYTES = 1024 * 1024;
export const MAX_ROWS = 2000;

export type Category = "earned" | "public" | "private" | "expense" | "inkind";
export type BudgetLine = {
  id: string;
  category: Category;
  grp: string;
  name: string;
  match_names: string[];
  is_other: boolean;
  sort: number;
  active: boolean;
};

export const CATEGORY_LABEL: Record<Category, string> = {
  earned: "Earned income",
  public: "Public support",
  private: "Private support",
  expense: "Operating expenses",
  inkind: "In-kind donations",
};
// Catalog metric for each category total (Task 2.2).
export const CATEGORY_METRIC: Record<Category, string> = {
  earned: "Total earned income",
  public: "Total public support",
  private: "Total private support",
  expense: "Total operating expenses",
  inkind: "In-kind donations",
};

export type Column = "proposed" | "projected" | "actual";
export const COLUMN_LABEL: Record<Column, string> = { proposed: "Proposed", projected: "Projected", actual: "Actual" };
export type ColumnMap = Record<Column, number | null>;

export type FileProblem = "not-csv" | "too-big" | "empty" | "bad-quotes" | "too-many-rows" | "not-template";
export const FILE_PROBLEMS: Record<FileProblem, string> = {
  "not-csv": "Not imported. The file must be a CSV (.csv). In Google Sheets, use File, Download, Comma-separated values.",
  "too-big": "Not imported. The file is larger than 1 MB.",
  empty: "Not imported. The file is empty.",
  "bad-quotes": "Not imported. The file has a quotation mark that is never closed, so its rows cannot be read reliably.",
  "too-many-rows": "Not imported. The file has more than 2,000 rows.",
  "not-template":
    "Not imported. This does not look like the Budget Template: rows 1 to 3 need the \"General Operating Budget\" heading and the Proposed Budget, Projected Budget, and Actuals columns.",
};

export type ReadyLine = {
  line_id: string;
  item_name: string;
  proposed: number | null;
  projected: number | null;
  actual: number | null;
  row: number;
};
export type Problem = { row: number; reason: string };
export type TotalWarning = { row: number; label: string; column: Column; sheet: number; lines: number; difference: number };
export type Unrecognized = { row: number; label: string; grp: string | null; amounts: Record<Column, number | null> };
// Rows seen in the file, for the preview's per-row list.
export type SeenRow = { row: number; kind: "group" | "line" | "other-item" | "total" | "notes" | "unrecognized" | "problem"; label: string };

export type ReadResult =
  | {
      ok: true;
      headings: string[];
      columns: ColumnMap;
      skippedBlocks: string[];
      lines: ReadyLine[];
      problems: Problem[];
      warnings: TotalWarning[];
      unrecognized: Unrecognized[];
      notes: string;
      notesCut: boolean;
      rowsSeen: SeenRow[];
    }
  | { ok: false; problem: FileProblem };

export const norm = (s: string) =>
  s
    .toLowerCase()
    .replace(/&/g, " and ")
    .replace(/[^a-z0-9]+/g, " ")
    .trim();

const colLetter = (i: number) => {
  let s = "";
  let n = i + 1;
  while (n > 0) {
    const r = (n - 1) % 26;
    s = String.fromCharCode(65 + r) + s;
    n = Math.floor((n - 1) / 26);
  }
  return s;
};
export const columnName = (headings: string[], i: number) => `${colLetter(i)}${headings[i]?.trim() ? `: ${headings[i].trim()}` : ""}`;

// An amount cell: blank is not entered; "$ -" or "-" is the sheet's way of showing 0. Dollar signs and
// thousands commas are accepted. Parentheses or a minus sign mean a negative amount (refused, decision 9).
export type Amount = { value: number | null } | { problem: string };
export function parseAmount(cell: string | undefined): Amount {
  const raw = (cell ?? "").trim();
  if (raw === "") return { value: null };
  const t = raw.replace(/\$/g, "").replace(/,/g, "").replace(/\s+/g, "");
  if (t === "-" || t === "--") return { value: 0 };
  if (/^\(.*\)$/.test(t) || t.startsWith("-")) return { problem: "Negative amounts are not allowed" };
  if (!/^\d+(\.\d+)?$/.test(t)) return { problem: "Not a number in an amount column" };
  if (/\.\d{3,}$/.test(t)) return { problem: "More than 2 decimal places" };
  return { value: Number(t) };
}

const isTotal = (label: string) => /^total\b/i.test(label.trim());

// Finds the General Operating block and its three columns from rows 1 to 3 (criterion 3).
export function guessColumns(top: string[][]): { columns: ColumnMap; headings: string[]; skipped: string[] } | null {
  const headingRow = top.findIndex((r) => r.some((c) => /proposed budget/i.test(c)));
  if (headingRow < 0) return null;
  const headings = top[headingRow].map((c) => c.trim());
  const blocks = top.slice(0, headingRow).flatMap((r) => r.map((c, i) => ({ i, text: c.trim() })).filter((c) => c.text));
  const go = blocks.find((b) => /general operating/i.test(b.text));
  if (!go) return null;
  const next = blocks.filter((b) => b.i > go.i && /budget/i.test(b.text)).map((b) => b.i).sort((a, b) => a - b)[0] ?? headings.length;
  const within = (re: RegExp) => {
    for (let i = go.i; i < next; i++) if (re.test(headings[i] ?? "")) return i;
    return null;
  };
  const columns: ColumnMap = { proposed: within(/proposed/i), projected: within(/projected/i), actual: within(/actual/i) };
  if (columns.proposed === null && columns.projected === null && columns.actual === null) return null;
  const skipped = blocks.filter((b) => b.i >= next && /budget/i.test(b.text)).map((b) => b.text.replace(/\s+/g, " "));
  return { columns, headings, skipped };
}

type Ctx = { lines: BudgetLine[] };

function findLine(ctx: Ctx, grp: string | null, label: string): BudgetLine | undefined {
  const n = norm(label);
  const pool = ctx.lines.filter((l) => l.active && (grp === null || l.grp === grp));
  return pool.find((l) => norm(l.name) === n || l.match_names.some((m) => norm(m) === n));
}

const SECTION: Record<string, Category | "notes"> = {
  revenue: "earned",
  expenses: "expense",
  "in kind": "inkind",
  "budget notes required": "notes",
  "budget notes": "notes",
};

// Steps 2 and 3: reads every row of the sheet and sorts it into lines, itemized Other lines, totals, notes,
// row problems, and rows not recognized (which the administrator matches by hand or marks not used).
export function readBudget(fileName: string, size: number, text: string, lines: BudgetLine[], override?: ColumnMap): ReadResult {
  if (!/\.csv$/i.test(fileName.trim())) return { ok: false, problem: "not-csv" };
  if (size > MAX_BYTES) return { ok: false, problem: "too-big" };
  if (size === 0 || text.trim() === "") return { ok: false, problem: "empty" };
  if (text.includes("\u0000")) return { ok: false, problem: "not-csv" };
  const all = parseCsv(text);
  if (!all) return { ok: false, problem: "bad-quotes" };
  if (all.length > MAX_ROWS) return { ok: false, problem: "too-many-rows" };
  const guess = guessColumns(all.slice(0, 5));
  if (!guess) return { ok: false, problem: "not-template" };
  const columns = override ?? guess.columns;
  const headingRow = all.findIndex((r) => r.some((c) => /proposed budget/i.test(c)));
  const groups = new Set(lines.map((l) => l.grp));
  const ctx: Ctx = { lines };

  const ready: ReadyLine[] = [];
  const problems: Problem[] = [];
  const warnings: TotalWarning[] = [];
  const unrecognized: Unrecognized[] = [];
  const rowsSeen: SeenRow[] = [];
  const noteParts: string[] = [];
  let section: Category | "notes" | null = null;
  let grp: string | null = null;
  let afterOther = false;
  // Sums since the last group or section total, for the subtotal check (criterion 7).
  const zero = (): Record<Column, number> => ({ proposed: 0, projected: 0, actual: 0 });
  let groupSum = zero();
  const catSum: Record<Category, Record<Column, number>> = {
    earned: zero(), public: zero(), private: zero(), expense: zero(), inkind: zero(),
  };
  const used = new Set<string>();
  let notItemized = 0;

  for (let i = headingRow + 1; i < all.length; i++) {
    const cells = all[i];
    const rowNo = i + 1;
    const a = (cells[0] ?? "").trim();
    const b = (cells[1] ?? "").trim();
    const c = (cells[2] ?? "").trim();
    const d = (cells[3] ?? "").trim();

    if (section === "notes") {
      const text = cells.map((x) => x.trim()).filter(Boolean).join(" ");
      if (text) {
        noteParts.push(text);
        rowsSeen.push({ row: rowNo, kind: "notes", label: "Budget notes" });
      }
      continue;
    }
    if (a) {
      const s = SECTION[norm(a)];
      if (s) {
        section = s;
        grp = s === "inkind" ? "In-kind" : null;
        afterOther = false;
        groupSum = zero();
        rowsSeen.push({ row: rowNo, kind: "group", label: a });
        continue;
      }
    }
    if (b && !c && !d) {
      // A group heading (for example "Earned Income"), or the in-kind section's explanation.
      if (section === "inkind") continue;
      grp = groups.has(b) ? b : (lines.find((l) => norm(l.grp) === norm(b))?.grp ?? b);
      afterOther = false;
      groupSum = zero();
      rowsSeen.push({ row: rowNo, kind: "group", label: b });
      continue;
    }

    const label = c && !d ? c : d && !c ? d : c || d;
    const amounts = {} as Record<Column, number | null>;
    let bad: string | null = null;
    for (const col of ["proposed", "projected", "actual"] as Column[]) {
      const idx = columns[col];
      const parsed = idx === null ? { value: null } : parseAmount(cells[idx]);
      if ("problem" in parsed) bad = bad ?? `${parsed.problem} (${COLUMN_LABEL[col]})`;
      amounts[col] = "value" in parsed ? parsed.value : null;
    }
    const hasAmount = amounts.proposed !== null || amounts.projected !== null || amounts.actual !== null;

    if (label && isTotal(label)) {
      // Compare the sheet's subtotal with the sum of the lines above it (never stored).
      const n = norm(label);
      const category: Category | null =
        n === "total operating revenue" ? null : n === "total operating expenses" ? "expense" : n.startsWith("total in kind") ? "inkind" : null;
      const expected =
        n === "total operating revenue"
          ? (["earned", "public", "private"] as Category[]).reduce((s, k) => ({
              proposed: s.proposed + catSum[k].proposed, projected: s.projected + catSum[k].projected, actual: s.actual + catSum[k].actual,
            }), zero())
          : category
            ? catSum[category]
            : groupSum;
      for (const col of ["proposed", "projected", "actual"] as Column[]) {
        const sheet = amounts[col];
        if (sheet === null) continue;
        const diff = Math.round((sheet - expected[col]) * 100) / 100;
        if (Math.abs(diff) >= 0.01) {
          warnings.push({ row: rowNo, label, column: col, sheet, lines: Math.round(expected[col] * 100) / 100, difference: diff });
        }
      }
      rowsSeen.push({ row: rowNo, kind: "total", label });
      if (!category && n !== "total operating revenue") groupSum = zero();
      continue;
    }
    if (!label && !hasAmount && !bad) continue;
    if (bad) {
      problems.push({ row: rowNo, reason: bad });
      rowsSeen.push({ row: rowNo, kind: "problem", label: label || "(no name)" });
      continue;
    }
    if (section === null) {
      if (label || hasAmount) {
        unrecognized.push({ row: rowNo, label: label || "(no name)", grp, amounts });
        rowsSeen.push({ row: rowNo, kind: "unrecognized", label: label || "(no name)" });
      }
      continue;
    }
    // "Cast & Artist expenses" is a sub-heading with no amounts of its own.
    if (label && !hasAmount && norm(label) === "cast and artist expenses") {
      rowsSeen.push({ row: rowNo, kind: "group", label });
      continue;
    }

    const match = label ? findLine(ctx, grp, label) : undefined;
    let line: BudgetLine | undefined = match;
    let itemName = "";
    if (match) {
      if (match.is_other) afterOther = true;
    } else if (grp) {
      const other = lines.find((l) => l.active && l.grp === grp && l.is_other);
      if (other && (afterOther || !label)) {
        if (!hasAmount) continue;
        line = other;
        itemName = label || `Not itemized (row ${rowNo})`;
        if (!label) notItemized++;
      }
    }
    if (!line) {
      if (!hasAmount && !label) continue;
      unrecognized.push({ row: rowNo, label: label || "(no name)", grp, amounts });
      rowsSeen.push({ row: rowNo, kind: "unrecognized", label: label || "(no name)" });
      continue;
    }
    if (!hasAmount && !itemName) {
      // A template line left blank: nothing to keep.
      rowsSeen.push({ row: rowNo, kind: "line", label: line.name });
      continue;
    }
    const key = `${line.id}|${norm(itemName)}`;
    if (used.has(key)) {
      problems.push({ row: rowNo, reason: `${line.name}${itemName ? `: ${itemName}` : ""} appears twice` });
      rowsSeen.push({ row: rowNo, kind: "problem", label: label || line.name });
      continue;
    }
    used.add(key);
    ready.push({ line_id: line.id, item_name: itemName, ...amounts, row: rowNo });
    for (const col of ["proposed", "projected", "actual"] as Column[]) {
      groupSum[col] += amounts[col] ?? 0;
      catSum[line.category][col] += amounts[col] ?? 0;
    }
    rowsSeen.push({ row: rowNo, kind: itemName ? "other-item" : "line", label: itemName || line.name });
  }
  void notItemized;

  const notes = noteParts.join("\n");
  return {
    ok: true,
    headings: guess.headings,
    columns,
    skippedBlocks: guess.skipped,
    lines: ready,
    problems,
    warnings,
    unrecognized,
    notes: notes.slice(0, 2000),
    notesCut: notes.length > 2000,
    rowsSeen,
  };
}

// The administrator's choice for each row not recognized: a template line, or not used.
export function applyMatches(ready: ReadyLine[], unrecognized: Unrecognized[], choices: Record<number, string>, lines: BudgetLine[]) {
  const out = [...ready];
  const problems: Problem[] = [];
  const used = new Set(out.map((l) => `${l.line_id}|${norm(l.item_name)}`));
  for (const u of unrecognized) {
    const id = choices[u.row];
    if (!id) continue;
    const line = lines.find((l) => l.id === id);
    if (!line) continue;
    const item_name = line.is_other ? (u.label === "(no name)" ? `Not itemized (row ${u.row})` : u.label) : "";
    const key = `${line.id}|${norm(item_name)}`;
    if (used.has(key)) {
      problems.push({ row: u.row, reason: `${line.name} appears twice` });
      continue;
    }
    used.add(key);
    out.push({ line_id: line.id, item_name, ...u.amounts, row: u.row });
  }
  return { lines: out, problems };
}

export type LineFigures = { line_id: string; item_name: string; proposed: number | null; projected: number | null; actual: number | null };

// Totals by category for one column; null when no line has a number (missing is not zero).
export function categoryTotals(figs: { line_id: string; value: number | null }[], lines: BudgetLine[]) {
  const out: Record<Category, number | null> = { earned: null, public: null, private: null, expense: null, inkind: null };
  for (const f of figs) {
    const l = lines.find((x) => x.id === f.line_id);
    if (!l || f.value === null) continue;
    out[l.category] = Math.round(((out[l.category] ?? 0) + f.value) * 100) / 100;
  }
  return out;
}

// Variance (decision 5): Actual minus Projected, in words, never color alone.
export function varianceText(actual: number | null, projected: number | null): string {
  if (actual === null) return "Not entered";
  if (projected === null) return "No projection";
  const d = Math.round((actual - projected) * 100) / 100;
  if (d === 0) return "On projection";
  return `${money(Math.abs(d))} ${d > 0 ? "over" : "under"} projection`;
}

export function money(v: number | null): string {
  if (v === null) return "Not entered";
  return v.toLocaleString("en-US", { style: "currency", currency: "USD" });
}

// Criterion 14: how many lines' Proposed amounts differ from the approved budget.
export function proposedDiffers(ready: ReadyLine[], approved: { line_id: string; item_name: string; amount: number | null }[]): number {
  if (approved.length === 0) return 0;
  const key = (l: { line_id: string; item_name: string }) => `${l.line_id}|${norm(l.item_name)}`;
  const a = new Map(approved.map((x) => [key(x), x.amount]));
  const keys = new Set([...a.keys(), ...ready.map(key)]);
  let n = 0;
  for (const k of keys) {
    const r = ready.find((x) => key(x) === k);
    if ((r?.proposed ?? null) !== (a.get(k) ?? null)) n++;
  }
  return n;
}

export const BUDGET_PROBLEMS: Record<string, string> = {
  budget_file_used: "Not imported. This file was already imported for this organization and fiscal year.",
  budget_lines_bad: "Not imported. Some lines could not be saved; nothing from the file was kept. Check the file and try again.",
  budget_fiscal_year: "Budgets belong to a fiscal year (July to June). Choose a fiscal-year period.",
  budget_already_approved: "This budget is already approved. Record an amendment instead.",
  budget_not_approved: "Approve the budget before recording an amendment.",
  budget_no_import: "Import the AO's sheet before approving its budget.",
  budget_date: "Enter the date of the Board meeting (today or earlier).",
  budget_reason: "Say why the budget is being amended.",
};

export function budgetProblem(message: string | undefined): string | null {
  if (!message) return null;
  return Object.keys(BUDGET_PROBLEMS).find((k) => message.includes(k)) ?? null;
}
