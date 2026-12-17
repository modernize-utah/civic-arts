// Task 2.6: reading the Budget & Actuals sheet on the device. The layout follows the real Budget Template
// (read 2026-11-06); every amount is a made-up sample.
import { test } from "node:test";
import assert from "node:assert/strict";
import {
  applyMatches,
  categoryTotals,
  parseAmount,
  proposedDiffers,
  readBudget,
  varianceText,
  type BudgetLine,
} from "@mc/portal-core/finance/budget-format";

let n = 0;
const L = (category: BudgetLine["category"], grp: string, name: string, extra: Partial<BudgetLine> = {}): BudgetLine => ({
  id: `00000000-0000-4000-9000-${String(++n).padStart(12, "0")}`, category, grp, name, match_names: [], is_other: false, sort: n, active: true, ...extra,
});
const LINES: BudgetLine[] = [
  L("earned", "Earned Income", "Ticket Sales"),
  L("earned", "Earned Income", "Participant Fees/Tuition", { match_names: ["Paricipant Fees/Tuition"] }),
  L("earned", "Earned Income", "Other", { match_names: ["Other (please itemize)"], is_other: true }),
  L("public", "Public Support", "CASWJ Funding"),
  L("public", "Public Support", "Other", { match_names: ["Other (please itemize)"], is_other: true }),
  L("expense", "Facility", "Facility Rental/Mortgage"),
  L("expense", "Facility", "Other", { is_other: true }),
  L("expense", "Production/Program", "Cast & Artist expenses: Gifts", { match_names: ["Gifts"] }),
  L("expense", "Production/Program", "Other", { match_names: ["Other (Please Itemize)"], is_other: true }),
  L("inkind", "In-kind", "In-kind goods"),
];
const id = (grp: string, name: string) => LINES.find((l) => l.grp === grp && l.name === name)!.id;

// 33 columns like the template: A to D labels, E to H General Operating, J to M Consolidated, N on events.
const W = 33;
const row = (cells: Record<number, string>) => Array.from({ length: W }, (_, i) => cells[i] ?? "");
const q = (s: string) => (/[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s);
const csv = (rows: string[][]) => rows.map((r) => r.map(q).join(",")).join("\r\n");
const HEAD = [
  row({ 0: "[Artistic Organization]\n2026-2027 \nBudget & Actuals", 4: " General Operating Budget\n7/1/2026-6/31/2027 ", 9: " Consolidated Event Budget ", 13: " [Event Name] Budget " }),
  row({}),
  row({ 4: " Proposed Budget ", 5: " Projected Budget ", 6: " Actuals ", 7: " Variance (over)/under ", 9: " Proposed Budget ", 10: " Projected Budget ", 11: " Actuals ", 12: " Variance (over)/under " }),
];
const amt = (p: string, pr: string, a: string, more: Record<number, string> = {}) => ({ 4: p, 5: pr, 6: a, 7: "$ -", 9: " $ 999 ", 10: "$ 999", 11: "$ 999", ...more });
const BODY = [
  row({ 0: "REVENUE" }),
  row({ 1: "Earned Income" }),
  row({ 2: "Ticket Sales", ...amt("$1,000.00", "$1,100.00", "$900.00") }),
  row({ 2: "Paricipant Fees/Tuition", ...amt("200", "", "") }),
  row({ 2: "Other (please itemize)" }),
  row({ 2: "Bake sale", ...amt("50", "50", "40") }),
  row({ 3: "Total Earned Income", 4: "$1,250.00", 5: "$1,150.00", 6: "$940.00" }),
  row({ 1: "Public Support" }),
  row({ 2: "CASWJ Funding", ...amt("2,000", "2,000", "2,000") }),
  row({ 3: "Total Public Support", 4: "$2,000.00" }),
  row({}),
  row({ 3: "Total Operating Revenue", 4: "$3,250.00" }),
  row({ 0: "EXPENSES" }),
  row({ 1: "Facility" }),
  row({ 2: "Facility Rental/Mortgage", ...amt("800", "850", "(700)") }),
  row({ 2: "Sound engineer", ...amt("100", "", "") }),
  row({ 3: "Total Facility", 4: "$900.00" }),
  row({ 1: "Production/Program" }),
  row({ 2: "Cast & Artist expenses" }),
  row({ 3: "Gifts", ...amt("30", "30", "abc") }),
  row({ 3: "Other (Please Itemize)" }),
  row({ ...amt("15", "", "") }),
  row({ 0: "IN-KIND" }),
  row({ 1: "In-kind should not be included in the revenue or expense sections, we have broken it out separately here. " }),
  row({ 2: "In-kind goods", 4: "300" }),
  row({ 3: "Total In-kind Donations", 4: "$300.00" }),
  row({}),
  row({ 0: "BUDGET NOTES (Required)" }),
  row({ 1: "Sample note about the season." }),
];
const text = csv([...HEAD, ...BODY]);

test("amounts: blank is not entered, a dash is zero, negatives and three decimals are problems", () => {
  assert.deepEqual(parseAmount(""), { value: null });
  assert.deepEqual(parseAmount(" $ -   "), { value: 0 });
  assert.deepEqual(parseAmount("$1,234.50"), { value: 1234.5 });
  assert.ok("problem" in parseAmount("(700)"));
  assert.ok("problem" in parseAmount("-5"));
  assert.ok("problem" in parseAmount("1.005"));
  assert.ok("problem" in parseAmount("abc"));
});

test("reads only the General Operating block and names the planning blocks it leaves out", () => {
  const r = readBudget("wjs.csv", text.length, text, LINES);
  assert.ok(r.ok);
  if (!r.ok) return;
  assert.deepEqual(r.columns, { proposed: 4, projected: 5, actual: 6 });
  assert.ok(r.skippedBlocks.some((b) => /Consolidated Event/.test(b)));
  const tickets = r.lines.find((l) => l.line_id === id("Earned Income", "Ticket Sales"))!;
  assert.deepEqual([tickets.proposed, tickets.projected, tickets.actual, tickets.row], [1000, 1100, 900, 6]);
  assert.equal(r.lines.some((l) => l.proposed === 999), false, "no amount from the event blocks");
});

test("misspelled template lines match; typed lines under Other are itemized; a nameless amount is Not itemized", () => {
  const r = readBudget("wjs.csv", text.length, text, LINES);
  assert.ok(r.ok);
  if (!r.ok) return;
  const fees = r.lines.find((l) => l.line_id === id("Earned Income", "Participant Fees/Tuition"))!;
  assert.deepEqual([fees.proposed, fees.projected, fees.actual], [200, null, null], "blank is not zero");
  const bake = r.lines.find((l) => l.item_name === "Bake sale")!;
  assert.equal(bake.line_id, id("Earned Income", "Other"));
  const nameless = r.lines.find((l) => l.item_name.startsWith("Not itemized"))!;
  assert.equal(nameless.line_id, id("Production/Program", "Other"));
  assert.equal(r.notes, "Sample note about the season.");
});

test("row problems name the row; unrecognized rows wait for a match; subtotals are checked, never stored", () => {
  const r = readBudget("wjs.csv", text.length, text, LINES);
  assert.ok(r.ok);
  if (!r.ok) return;
  assert.deepEqual(r.problems.map((p) => p.row), [18, 23]);
  assert.match(r.problems[0].reason, /Negative/);
  assert.match(r.problems[1].reason, /Not a number/);
  assert.deepEqual(r.unrecognized.map((u) => [u.row, u.label]), [[19, "Sound engineer"]]);
  // Earned Income's sheet total says 1,250 Proposed; the lines add to 1,250: no warning. Facility's says
  // 900 but only 0 was kept (the rental row has a problem, the engineer row is not matched yet).
  assert.equal(r.warnings.some((w) => w.label === "Total Earned Income" && w.column === "proposed"), false);
  const facility = r.warnings.find((w) => w.label === "Total Facility")!;
  assert.equal(facility.difference, 900);
  assert.equal(r.lines.some((l) => l.row === 10), false, "a total row is never a line");
  const matched = applyMatches(r.lines, r.unrecognized, { 19: id("Facility", "Other") }, LINES);
  const engineer = matched.lines.find((l) => l.row === 19)!;
  assert.equal(engineer.item_name, "Sound engineer");
});

test("not the template, not a CSV, empty, or too big are refused before reading", () => {
  const plain = "Name,Amount\r\nTickets,5";
  const r = readBudget("x.csv", plain.length, plain, LINES);
  assert.deepEqual(r, { ok: false, problem: "not-template" });
  assert.deepEqual(readBudget("x.xlsx", 10, "a", LINES), { ok: false, problem: "not-csv" });
  assert.deepEqual(readBudget("x.csv", 0, "", LINES), { ok: false, problem: "empty" });
  assert.deepEqual(readBudget("x.csv", 2 * 1024 * 1024, text, LINES), { ok: false, problem: "too-big" });
});

test("totals by category keep missing apart from zero; variance is Actual minus Projected in words", () => {
  const t = categoryTotals(
    [
      { line_id: id("Earned Income", "Ticket Sales"), value: 900 },
      { line_id: id("Earned Income", "Other"), value: 40.5 },
      { line_id: id("Public Support", "CASWJ Funding"), value: null },
    ],
    LINES,
  );
  assert.equal(t.earned, 940.5);
  assert.equal(t.public, null);
  assert.equal(varianceText(900, 1100), "$200.00 under projection");
  assert.equal(varianceText(1200, 1100), "$100.00 over projection");
  assert.equal(varianceText(null, 1100), "Not entered");
  assert.equal(varianceText(5, null), "No projection");
});

test("Proposed lines that differ from the approved budget are counted", () => {
  const ready = [
    { line_id: "a", item_name: "", proposed: 10, projected: null, actual: null, row: 1 },
    { line_id: "b", item_name: "", proposed: 5, projected: null, actual: null, row: 2 },
  ];
  assert.equal(proposedDiffers(ready, []), 0);
  assert.equal(proposedDiffers(ready, [{ line_id: "a", item_name: "", amount: 10 }, { line_id: "b", item_name: "", amount: 6 }]), 1);
});
