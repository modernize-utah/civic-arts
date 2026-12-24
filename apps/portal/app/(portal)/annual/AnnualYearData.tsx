"use client";

import { useQuery } from "@tanstack/react-query";
import { annualOrgsForYear } from "../route-queries";

export function AnnualYearData({ orgSlug, year, children }: { orgSlug: string; year: string; children: React.ReactNode }) {
  const query = useQuery({
    queryKey: ["annual", orgSlug, year],
    queryFn: () => annualOrgsForYear(Number(year)),
  });
  if (query.isLoading) return <p>Loading the annual report…</p>;
  const org = query.data?.find((o) => o.slug === orgSlug || o.id === orgSlug);
  if (!org) return <p>That annual report is not available.</p>;
  return <>{children}</>;
}
