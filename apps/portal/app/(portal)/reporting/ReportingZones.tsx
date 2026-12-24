"use client";

import { useQuery } from "@tanstack/react-query";
import { resolveOrgPeriod } from "../route-queries";
import { ItemsSection } from "./ItemsSection";
import { EnrollmentSection } from "./EnrollmentSection";
import { TotalsSection } from "./TotalsSection";
import { EnrollmentSkeleton, ItemsSkeleton, TotalsSkeleton } from "./ZoneSkeletons";

export function ReportingPeriodBody({
  orgSlug,
  periodSlug,
  production,
  dup,
}: {
  orgSlug: string;
  periodSlug: string;
  production?: string;
  dup?: string;
}) {
  const query = useQuery({
    queryKey: ["reporting-context", orgSlug, periodSlug],
    queryFn: () => resolveOrgPeriod(orgSlug, periodSlug),
  });
  if (query.isLoading) {
    return (
      <>
        <ItemsSkeleton />
        <EnrollmentSkeleton />
        <TotalsSkeleton />
      </>
    );
  }
  if (!query.data?.org) return <p>That organization is not available.</p>;
  if (!query.data.period) return <p>That period is not available.</p>;
  const orgKey = query.data.orgKey;
  const periodKey = query.data.periodKey;
  return (
    <>
      <ItemsSection orgSlug={orgKey} periodSlug={periodKey} canEnter production={production} dup={dup} />
      <EnrollmentSection orgSlug={orgKey} periodSlug={periodKey} />
      <TotalsSection orgSlug={orgKey} periodSlug={periodKey} />
    </>
  );
}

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
