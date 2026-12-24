"use server";

import { getAccess } from "@/lib/data/client";
import { getDb } from "@mc/db";
import { and } from "@prisma/orm-postgres/orm-client";
import { budgetLines, loadBudget } from "@/lib/finance/budgets";
import { resolveFinanceOrgPeriod } from "../route-queries";

export async function loadBudgetPage(orgSlug: string, periodSlug: string) {
  const access = await getAccess();
  const { org, period } = await resolveFinanceOrgPeriod(orgSlug, periodSlug);
  if (!access || !org || !period) return null;
  const [budget, lines, sheet] = await Promise.all([
    loadBudget(org.id, period.id),
    budgetLines(),
    getDb()
      .orm.portal.BudgetSheetLink.where((row) => and(row.organizationId.eq(org.id), row.periodId.eq(period.id)))
      .first(),
  ]);
  return {
    org,
    period,
    budget,
    lines,
    sheetUrl: sheet?.url ?? null,
    isAdmin: access.is_admin,
  };
}
