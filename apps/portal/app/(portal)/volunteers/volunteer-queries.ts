"use server";

import { volunteerEntries, volunteerTotals } from "@/lib/volunteers/volunteers";
import { resolveOrgPeriod } from "../route-queries";

export async function loadVolunteerHours(orgSlug: string, periodSlug: string) {
  const { org, period } = await resolveOrgPeriod(orgSlug, periodSlug, "calendar_year");
  if (!org || !period) return null;
  const [totals, entries] = await Promise.all([
    volunteerTotals(org.id, period.starts_on, period.ends_on),
    volunteerEntries(org.id, period.starts_on, period.ends_on),
  ]);
  return { org, period, totals, entries };
}
