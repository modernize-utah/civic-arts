import { Suspense } from "react";
import { redirect } from "next/navigation";
import { Breadcrumb } from "@mc/portal-core/components/Breadcrumb";
import { Notice } from "@mc/portal-core/components/Notice";
import { hintClass } from "@mc/portal-core/ui-classes";
import { orgRouteKey } from "@mc/portal-core/org-slug";
import { periodRouteKey } from "@mc/portal-core/period-slug";
import { getAccess } from "@/lib/data/client";
import { reportingPath } from "@/lib/org-routes";
import { UUID } from "@mc/portal-core/validation";
import { reportingOrgs, resolveOrgPeriod } from "../../../route-queries";
import { ReportingPicker } from "../../ReportingPicker";
import { ReportingNumbers } from "../../ReportingNumbers";
import { ReportingZoneGate } from "../../ReportingZones";
import { ItemsSection } from "../../ItemsSection";
import { EnrollmentSection } from "../../EnrollmentSection";
import { TotalsSection } from "../../TotalsSection";
import { EnrollmentSkeleton, ItemsSkeleton, TotalsSkeleton } from "../../ZoneSkeletons";

export const metadata = { title: "Reporting" };

type Search = { msg?: string; production?: string; dup?: string };

export default async function ReportingPeriodPage({
  params,
  searchParams,
}: {
  params: Promise<{ orgSlug: string; periodSlug: string }>;
  searchParams: Promise<Search>;
}) {
  const [{ orgSlug, periodSlug }, s] = await Promise.all([params, searchParams]);
  const [access, orgs, resolved] = await Promise.all([getAccess(), reportingOrgs(), resolveOrgPeriod(orgSlug, periodSlug)]);
  const { org, period, periods } = resolved;
  if (org && period && (orgRouteKey(org) !== orgSlug || periodRouteKey(period) !== periodSlug)) {
    redirect(reportingPath(orgRouteKey(org), periodRouteKey(period), s.msg, { production: s.production, dup: s.dup }));
  }

  return (
    <>
      <Breadcrumb
        items={[
          { href: "/reporting", label: "Reporting" },
          { href: org ? reportingPath(orgRouteKey(org)) : "/reporting", label: org?.short_name ?? "Organization" },
          { label: period?.name ?? "Period" },
        ]}
      />
      <h1>Reporting</h1>
      <p data-ui="hint" className={hintClass}>
        Choose an organization and a period, then enter its numbers. Each number saves on its own. Leave a field empty when the
        number is not known; 0 means zero. Submitting is a separate step.
      </p>
      <Notice msg={s.msg} />
      {orgs.length === 0 ? (
        <p>You do not have access to any organization&apos;s numbers.</p>
      ) : (
        <ReportingPicker orgs={orgs} orgSlug={org ? orgRouteKey(org) : orgSlug} periodSlug={period ? periodRouteKey(period) : periodSlug} />
      )}
      {!org && <p>That organization is not available.</p>}
      {org && !period && <p>That period is not available.</p>}
      {org && period && access && (
        <>
          <ReportingNumbers orgSlug={orgRouteKey(org)} periodSlug={periodRouteKey(period)} />
          <ReportingZoneGate orgSlug={orgRouteKey(org)} periodSlug={periodRouteKey(period)} zone="items">
            <Suspense fallback={<ItemsSkeleton />}>
              <ItemsSection
                org={org}
                period={period}
                canEnter
                production={s.production && UUID.test(s.production) ? s.production : undefined}
                dup={s.dup && UUID.test(s.dup) ? s.dup : undefined}
              />
            </Suspense>
          </ReportingZoneGate>
          <ReportingZoneGate orgSlug={orgRouteKey(org)} periodSlug={periodRouteKey(period)} zone="enrollment">
            <Suspense fallback={<EnrollmentSkeleton />}>
              <EnrollmentSection org={org} period={period} periods={periods} isAdmin={access.is_admin} personName={access.display_name} />
            </Suspense>
          </ReportingZoneGate>
          <ReportingZoneGate orgSlug={orgRouteKey(org)} periodSlug={periodRouteKey(period)} zone="totals">
            <Suspense fallback={<TotalsSkeleton />}>
              <TotalsSection org={org} period={period} periods={periods} personName={access.display_name} />
            </Suspense>
          </ReportingZoneGate>
        </>
      )}
    </>
  );
}
