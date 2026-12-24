"use client";

import { useQuery } from "@tanstack/react-query";
import { resolveOrgPeriod } from "../route-queries";
import { EnrollmentSkeleton, ItemsSkeleton, TotalsSkeleton } from "./ZoneSkeletons";

export function ReportingZoneGate({
  orgSlug,
  periodSlug,
  zone,
  children,
}: {
  orgSlug: string;
  periodSlug: string;
  zone: "items" | "enrollment" | "totals";
  children: React.ReactNode;
}) {
  const query = useQuery({
    queryKey: ["reporting-context", orgSlug, periodSlug],
    queryFn: () => resolveOrgPeriod(orgSlug, periodSlug),
  });
  if (query.isLoading) {
    if (zone === "items") return <ItemsSkeleton />;
    if (zone === "enrollment") return <EnrollmentSkeleton />;
    return <TotalsSkeleton />;
  }
  if (!query.data?.org || !query.data.period) return null;
  return <>{children}</>;
}
