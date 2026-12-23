import { callProcedure, currentActorId } from "@/lib/data/client";
import { getDb } from "@mc/db";
import { and } from "@prisma/orm-postgres/orm-client";
import type { BudgetLine, Category } from "@mc/portal-core/finance/budget-format";

// Task 2.6: reading one organization's budget for one fiscal year. The database decides who sees what
// (finance figures only for finance.read holders, CASWJ staff, and a current Treasurer of the organization).

export type FinanceOrg = { id: string; name: string; short_name: string; slug?: string; kind: "society" | "ao" };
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

function asIso(value: Date | string) {
  return value instanceof Date ? value.toISOString() : String(value);
}

function asDay(value: Date | string) {
  const iso = asIso(value);
  return iso.slice(0, 10);
}

export async function myFinanceOrgs(): Promise<FinanceOrg[]> {
  const data = await callProcedure(await currentActorId(), "my_finance_orgs");
  return (data ?? []) as FinanceOrg[];
}

export async function budgetLines(): Promise<BudgetLine[]> {
  const rows = await getDb().orm.portal.BudgetLine.all();
  return rows
    .map((row) => ({
      id: row.id,
      category: row.category as Category,
      grp: row.groupName,
      name: row.name,
      match_names: [...row.matchNames],
      is_other: row.isOther,
      sort: row.sort,
      active: row.active,
    }))
    .sort((left, right) => left.sort - right.sort);
}

export async function loadBudget(orgId: string, periodId: string) {
  const db = getDb();
  let importsFailed = false;
  let approvalsFailed = false;
  let linesFailed = false;
  const actorId = await currentActorId();

  const [importRows, approvalRows, people, submission] = await Promise.all([
    Promise.resolve(db.orm.portal.BudgetImport.where((row) => and(row.organizationId.eq(orgId), row.periodId.eq(periodId))).all())
      .then((rows) => rows.sort((left, right) => Number(right.seq) - Number(left.seq)))
      .catch(() => {
        importsFailed = true;
        return [];
      }),
    Promise.resolve(db.orm.portal.BudgetApproval.where((row) => and(row.organizationId.eq(orgId), row.periodId.eq(periodId))).all())
      .then((rows) => rows.sort((left, right) => right.number - left.number))
      .catch(() => {
        approvalsFailed = true;
        return [];
      }),
    callProcedure(actorId, "finance_people", { p_org: orgId }).catch(() => [] as { id: string; display_name: string }[]),
    Promise.resolve(
      db.orm.portal.ReportSubmission.where((row) => and(row.organizationId.eq(orgId), row.periodId.eq(periodId))).first(),
    ).catch(() => null),
  ]);

  const imps: ImportRow[] = importRows.map((row) => ({
    id: row.id,
    seq: Number(row.seq),
    file_name: row.fileName,
    rows_ready: row.rowsReady,
    rows_problem: row.rowsProblem,
    problems: (row.problems ?? []) as ImportRow["problems"],
    total_warnings: (row.totalWarnings ?? []) as ImportRow["total_warnings"],
    notes: row.notes,
    created_by: row.createdById,
    created_at: asIso(row.createdAt),
  }));
  const current = imps[0] ?? null;
  let lines: ImportLine[] = [];
  if (current) {
    try {
      const data = await db.orm.portal.BudgetImportLine.where((row) => row.importId.eq(current.id)).all();
      lines = data.map((l) => ({
        import_id: l.importId,
        line_id: l.lineId,
        item_name: l.itemName,
        proposed: num(l.proposed),
        projected: num(l.projected),
        actual: num(l.actual),
        row_number: l.rowNumber,
      }));
    } catch {
      linesFailed = true;
    }
  }

  const approvalIds = approvalRows.map((row) => row.id);
  const approvalLines =
    approvalIds.length === 0
      ? []
      : (await Promise.all(approvalIds.map((id) => db.orm.portal.BudgetApprovalLine.where((row) => row.approvalId.eq(id)).all()))).flat();
  const linesByApproval = new Map<string, typeof approvalLines>();
  for (const line of approvalLines) {
    const list = linesByApproval.get(line.approvalId) ?? [];
    list.push(line);
    linesByApproval.set(line.approvalId, list);
  }

  const appr: Approval[] = approvalRows.map((a) => ({
    id: a.id,
    number: a.number,
    kind: a.kind as Approval["kind"],
    decided_on: asDay(a.decidedOn),
    note: a.note,
    reason: a.reason,
    created_by: a.createdById,
    created_at: asIso(a.createdAt),
    lines: (linesByApproval.get(a.id) ?? []).map((l) => ({
      line_id: l.lineId,
      item_name: l.itemName,
      amount: num(l.amount),
    })),
  }));

  const names: Record<string, string> = {};
  for (const p of (people ?? []) as { id: string; display_name: string }[]) names[p.id] = p.display_name;
  return {
    imports: imps,
    current,
    lines,
    approvals: appr,
    inForce: appr[0] ?? null,
    names,
    locked: Boolean(submission?.locked),
    failed: Boolean(importsFailed || approvalsFailed || linesFailed),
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
  try {
    const data = await callProcedure(await currentActorId(), "org_budget_summary", { p_org: orgId, p_period: periodId });
    return data as BudgetSummary;
  } catch {
    return null;
  }
}
