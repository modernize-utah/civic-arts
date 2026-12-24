"use client";

import { useQuery } from "@tanstack/react-query";
import { periodsForOrgSlug } from "../route-queries";

export function ReportingOrgHint({ orgSlug }: { orgSlug: string }) {
  const query = useQuery({
    queryKey: ["reporting-org-hint", orgSlug],
    queryFn: () => periodsForOrgSlug(orgSlug),
  });
  if (query.isLoading) return null;
  if (!query.data?.org) return <p>That organization is not available.</p>;
  if (query.data.periods.length === 0) {
    return <p>There are no reporting periods yet. An administrator adds them on Reporting periods.</p>;
  }
  return null;
}
