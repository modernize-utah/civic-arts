"use server";

import { redirect } from "next/navigation";
import { callProcedure, currentActorId, organizationRouteParam, periodRouteParam, ProcedureError } from "@/lib/data/client";
import { budgetsPath } from "@/lib/org-routes";
import { errorCode } from "@mc/portal-core/admin/messages";
import { budgetProblem } from "@mc/portal-core/finance/budget-format";
import { UUID } from "@mc/portal-core/validation";

// Task 2.6 actions. The database checks every rule again (administrator, fiscal year, lock, amounts,
// the same file twice); these only shape the request.

const DATE = /^\d{4}-\d{2}-\d{2}$/;
const str = (f: FormData, k: string) => String(f.get(k) ?? "").trim();
const code = (error: Parameters<typeof errorCode>[0]) => {
  const p = budgetProblem(error?.message);
  return p ? `budget-${p}` : errorCode(error);
};
const amountOk = (v: unknown) => v === null || (typeof v === "number" && Number.isFinite(v) && v >= 0 && Math.round(v * 100) === v * 100);

async function back(org: string, period: string, msg: string): Promise<never> {
  const key = UUID.test(org) ? await organizationRouteParam(org) : "";
  const periodKey = UUID.test(period) ? await periodRouteParam(period) : "";
  redirect(budgetsPath(key || undefined, periodKey || undefined, msg));
}

function asPgError(error: unknown): Parameters<typeof errorCode>[0] {
  if (error instanceof ProcedureError) return error;
  if (error instanceof Error) return { message: error.message };
  return { message: "failed" };
}

export type ImportInput = {
  org: string;
  period: string;
  fingerprint: string;
  fileName: string;
  lines: { line_id: string; item_name: string; proposed: number | null; projected: number | null; actual: number | null; row: number }[];
  problems: { row: number; reason: string }[];
  warnings: { row: number; label: string; column: string; sheet: number; lines: number; difference: number }[];
  notes: string;
};
export type ImportResult = { status: "saved" } | { status: "problem"; message: string };

// Criteria 8 to 10: saves the lines checked on the administrator's device, all or nothing.
export async function importBudget(input: ImportInput): Promise<ImportResult> {
  if (
    !UUID.test(input.org) || !UUID.test(input.period) || !/^[0-9a-f]{64}$/.test(input.fingerprint) ||
    typeof input.fileName !== "string" || input.fileName.length === 0 || input.fileName.length > 255 ||
    !Array.isArray(input.lines) || input.lines.length === 0 || input.lines.length > 2000 ||
    !input.lines.every(
      (l) => UUID.test(l.line_id) && typeof l.item_name === "string" && l.item_name.length <= 200 && Number.isInteger(l.row) &&
        amountOk(l.proposed) && amountOk(l.projected) && amountOk(l.actual),
    ) ||
    !Array.isArray(input.problems) || input.problems.length > 2000 ||
    !Array.isArray(input.warnings) || input.warnings.length > 500 ||
    typeof input.notes !== "string" || input.notes.length > 2000
  ) {
    return { status: "problem", message: "budget-budget_lines_bad" };
  }
  try {
    await callProcedure(await currentActorId(), "import_budget", {
      p_org: input.org,
      p_period: input.period,
      p_fingerprint: input.fingerprint,
      p_file_name: input.fileName,
      p_lines: input.lines.map(({ line_id, item_name, proposed, projected, actual, row }) => ({ line_id, item_name, proposed, projected, actual, row })),
      p_problems: input.problems.map(({ row, reason }) => ({ row, reason: String(reason).slice(0, 200) })),
      p_total_warnings: input.warnings.map(({ row, label, column, sheet, lines, difference }) => ({
        row, label: String(label).slice(0, 200), column, sheet, lines, difference,
      })),
      p_notes: input.notes,
    });
    return { status: "saved" };
  } catch (error) {
    return { status: "problem", message: code(asPgError(error)) };
  }
}

// Criterion 13: the Board approved the budget on a date; the newest import's Proposed figures become Approved.
export async function approveBudget(formData: FormData) {
  const org = str(formData, "org");
  const period = str(formData, "period");
  const day = str(formData, "decided_on");
  if (!UUID.test(org) || !UUID.test(period) || !DATE.test(day)) await back(org, period, "budget-budget_date");
  try {
    await callProcedure(await currentActorId(), "approve_budget", {
      p_org: org,
      p_period: period,
      p_decided_on: day,
      p_note: str(formData, "note").slice(0, 1000),
    });
    await back(org, period, "budget-approved");
  } catch (error) {
    await back(org, period, code(asPgError(error)));
  }
}

// Criterion 13: an amendment, with every line's amount (blank is not entered).
export async function amendBudget(formData: FormData) {
  const org = str(formData, "org");
  const period = str(formData, "period");
  const day = str(formData, "decided_on");
  const reason = str(formData, "reason");
  if (!UUID.test(org) || !UUID.test(period) || !DATE.test(day)) await back(org, period, "budget-budget_date");
  if (!reason) await back(org, period, "budget-budget_reason");
  const lines: { line_id: string; item_name: string; amount: number | null }[] = [];
  for (const [k, v] of formData.entries()) {
    const m = /^amount:([0-9a-f-]{36}):(.*)$/i.exec(k);
    if (!m) continue;
    const raw = String(v).replace(/[$,\s]/g, "");
    if (raw !== "" && !/^\d+(\.\d{1,2})?$/.test(raw)) await back(org, period, "budget-amend-amount");
    lines.push({ line_id: m[1], item_name: m[2], amount: raw === "" ? null : Number(raw) });
  }
  if (lines.length === 0) await back(org, period, "budget-budget_lines_bad");
  try {
    await callProcedure(await currentActorId(), "amend_budget", {
      p_org: org,
      p_period: period,
      p_decided_on: day,
      p_reason: reason.slice(0, 1000),
      p_lines: lines,
    });
    await back(org, period, "budget-amended");
  } catch (error) {
    await back(org, period, code(asPgError(error)));
  }
}

// Administrators: the organization's Budget & Actuals Google Sheet for the fiscal year (Dillon 2026-11-11).
// An empty link clears it.
export async function saveBudgetSheetUrl(formData: FormData) {
  const org = str(formData, "org");
  const period = str(formData, "period");
  if (!UUID.test(org) || !UUID.test(period)) await back(org, period, "invalid");
  try {
    await callProcedure(await currentActorId(), "save_budget_sheet_url", { p_org: org, p_period: period, p_url: str(formData, "url") });
    await back(org, period, "saved");
  } catch (error) {
    const message = error instanceof Error ? error.message : "";
    await back(org, period, /bad_url/.test(message) ? "annual-bad-url" : code(asPgError(error)));
  }
}
