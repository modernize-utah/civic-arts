"use client";

import { useQuery } from "@tanstack/react-query";
import { resolveOrgPeriod } from "./route-queries";
import type { PeriodLite } from "@mc/portal-core/reporting/reporting-format";

export function PeriodData({
  orgSlug,
  periodSlug,
  kind,
  children,
}: {
  orgSlug: string;
  periodSlug: string;
  kind?: PeriodLite["kind"];
  children: React.ReactNode;
}) {
  const query = useQuery({
    queryKey: ["period-page", orgSlug, periodSlug, kind ?? "any"],
    queryFn: () => resolveOrgPeriod(orgSlug, periodSlug, kind),
  });
  if (query.isLoading) return <p>Loading…</p>;
  if (!query.data?.org || !query.data.period) return <p>That page is not available.</p>;
  return <>{children}</>;
}
