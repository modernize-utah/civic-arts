"use client";

import { useQuery } from "@tanstack/react-query";
import { checkinOrgs } from "../route-queries";

export function CheckinMonthData({ orgSlug, month, children }: { orgSlug: string; month: string; children: React.ReactNode }) {
  const query = useQuery({
    queryKey: ["checkin", orgSlug, month],
    queryFn: () => checkinOrgs(),
  });
  if (query.isLoading) return <p>Loading the check-in…</p>;
  const org = query.data?.find((o) => o.slug === orgSlug || o.id === orgSlug);
  if (!org) return <p>That check-in is not available.</p>;
  return <>{children}</>;
}
