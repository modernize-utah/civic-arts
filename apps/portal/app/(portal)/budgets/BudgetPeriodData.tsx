"use client";

import { useQuery } from "@tanstack/react-query";
import { resolveFinanceOrgPeriod } from "../route-queries";

export function BudgetPeriodData({ orgSlug, periodSlug, children }: { orgSlug: string; periodSlug: string; children: React.ReactNode }) {
  const query = useQuery({
    queryKey: ["budgets", orgSlug, periodSlug],
    queryFn: () => resolveFinanceOrgPeriod(orgSlug, periodSlug),
  });
  if (query.isLoading) return <p>Loading the budget…</p>;
  if (!query.data?.org || !query.data.period) return <p>That budget is not available.</p>;
  return <>{children}</>;
}
