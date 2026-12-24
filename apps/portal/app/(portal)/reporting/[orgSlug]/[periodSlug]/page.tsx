import { Breadcrumb } from "@mc/portal-core/components/Breadcrumb";
import { Notice } from "@mc/portal-core/components/Notice";
import { hintClass } from "@mc/portal-core/ui-classes";
import { reportingPath } from "@/lib/org-routes";
import { UUID } from "@mc/portal-core/validation";
import { reportingOrgs } from "../../../route-queries";
import { ReportingPicker } from "../../ReportingPicker";
import { ReportingNumbers } from "../../ReportingNumbers";
import { ReportingPeriodBody } from "../../ReportingZones";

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
  const orgs = await reportingOrgs();

  return (
    <>
      <Breadcrumb
        items={[
          { href: "/reporting", label: "Reporting" },
          { href: reportingPath(orgSlug), label: "Organization" },
          { label: "Period" },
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
        <ReportingPicker orgs={orgs} orgSlug={orgSlug} periodSlug={periodSlug} />
      )}
      {orgs.length > 0 && (
        <>
          <ReportingNumbers orgSlug={orgSlug} periodSlug={periodSlug} />
          <ReportingPeriodBody
            orgSlug={orgSlug}
            periodSlug={periodSlug}
            production={s.production && UUID.test(s.production) ? s.production : undefined}
            dup={s.dup && UUID.test(s.dup) ? s.dup : undefined}
          />
        </>
      )}
    </>
  );
}
