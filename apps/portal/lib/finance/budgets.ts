import { createClient } from "@/lib/data/client";
import type { BudgetLine, Category } from "./budget-format";

// Task 2.6: reading one organization's budget for one fiscal year. The database decides who sees what
// (finance figures only for finance.read holders, CASWJ staff, and a current Treasurer of the organization).

export type FinanceOrg = { id: string; name: string; short_name: string; kind: "society" | "ao" };
export type ImportRow = {
  id: string;
  seq: number;
  file_name: string;
  rows_ready: number;
  rows_problem: number;
  problems: { row: number; reason: string }[];
  total_warnings: { row: number; label: string; column: string; sheet: number; lines: number; difference: number }[];
  notes: string | null;
  created_by: string;
  created_at: string;
};
export type ImportLine = {
  import_id: string;
  line_id: string;
  item_name: string;
  proposed: number | null;
  projected: number | null;
  actual: number | null;
  row_number: number;
};
export type Approval = {
  id: string;
  number: number;
  kind: "approved" | "amended";
  decided_on: string;
  note: string | null;
  reason: string | null;
  created_by: string;
  created_at: string;
  lines: { line_id: string; item_name: string; amount: number | null }[];
};

const num = (v: unknown) => (v === null || v === undefined ? null : Number(v));

export async function myFinanceOrgs(): Promise<FinanceOrg[]> {
  const db = await createClient();
  const { data } = await db.rpc("my_finance_orgs");
  return (data ?? []) as FinanceOrg[];
}

export async function budgetLines(): Promise<BudgetLine[]> {
  const db = await createClient();
  const { data } = await db
    .from("budget_lines")
    .select("id, category, grp, name, match_names, is_other, sort, active")
    .order("sort");
  return (data ?? []) as BudgetLine[];
}

export async function loadBudget(orgId: string, periodId: string) {
  const db = await createClient();
  const [imports, approvals, people, submission] = await Promise.all([
    db
      .from("budget_imports")
      .select("id, seq, file_name, rows_ready, rows_problem, problems, total_warnings, notes, created_by, created_at")
      .eq("organization_id", orgId)
      .eq("period_id", periodId)
      .order("seq", { ascending: false }),
    db
      .from("budget_approvals")
      .select("id, number, kind, decided_on, note, reason, created_by, created_at, lines:budget_approval_lines(line_id, item_name, amount)")
      .eq("organization_id", orgId)
      .eq("period_id", periodId)
      .order("number", { ascending: false }),
    db.rpc("finance_people", { p_org: orgId }),
    db.from("report_submissions").select("locked").eq("organization_id", orgId).eq("period_id", periodId).maybeSingle(),
  ]);
  const imps = (imports.data ?? []) as ImportRow[];
  const current = imps[0] ?? null;
  let lines: ImportLine[] = [];
  let linesFailed = false;
  if (current) {
    const { data, error } = await db
      .from("budget_import_lines")
      .select("import_id, line_id, item_name, proposed, projected, actual, row_number")
      .eq("import_id", current.id);
    linesFailed = Boolean(error);
    lines = ((data ?? []) as ImportLine[]).map((l) => ({ ...l, proposed: num(l.proposed), projected: num(l.projected), actual: num(l.actual) }));
  }
  const appr = ((approvals.data ?? []) as Approval[]).map((a) => ({
    ...a,
    lines: a.lines.map((l) => ({ ...l, amount: num(l.amount) })),
  }));
  const names: Record<string, string> = {};
  for (const p of (people.data ?? []) as { id: string; display_name: string }[]) names[p.id] = p.display_name;
  return {
    imports: imps,
    current,
    lines,
    approvals: appr,
    inForce: appr[0] ?? null,
    names,
    locked: Boolean((submission.data as { locked?: boolean } | null)?.locked),
    failed: Boolean(imports.error || approvals.error || linesFailed),
  };
}

export type BudgetSummary =
  | { imported: false }
  | {
      imported: true;
      imported_at: string;
      budget_kind: "proposed" | "approved" | "amended";
      budget_number: number | null;
      proposed: Record<Category, number | null>;
      projected: Record<Category, number | null>;
      actual: Record<Category, number | null>;
      actual_missing: Record<Category, number>;
      budget: Record<Category, number | null>;
      caswj_funding: { budget: number | null; actual: number | null };
    };

// Category totals for the Totals section and the draft summary (finance readers only; null otherwise).
export async function budgetSummary(orgId: string, periodId: string): Promise<BudgetSummary | null> {
  const db = await createClient();
  const { data, error } = await db.rpc("org_budget_summary", { p_org: orgId, p_period: periodId });
  return error ? null : (data as BudgetSummary);
}
