import { Breadcrumb } from "@mc/portal-core/components/Breadcrumb";
import { Notice } from "@mc/portal-core/components/Notice";
import { hintClass } from "@mc/portal-core/ui-classes";
import { reportingOrgs } from "../../route-queries";
import { ReportingPicker } from "../ReportingPicker";
import { ReportingOrgHint } from "../ReportingOrgHint";

export const metadata = { title: "Reporting" };

export default async function ReportingOrgPage({
  params,
  searchParams,
}: {
  params: Promise<{ orgSlug: string }>;
  searchParams: Promise<{ msg?: string }>;
}) {
  const [{ orgSlug }, s] = await Promise.all([params, searchParams]);
  const orgs = await reportingOrgs();

  return (
    <>
      <Breadcrumb items={[{ href: "/reporting", label: "Reporting" }, { label: "Organization" }]} />
      <h1>Reporting</h1>
      <p data-ui="hint" className={hintClass}>
        Choose a period for this organization, then enter its numbers. Each number saves on its own. Leave a field empty when the
        number is not known; 0 means zero. Submitting is a separate step.
      </p>
      <Notice msg={s.msg} />
      {orgs.length === 0 ? (
        <p>You do not have access to any organization&apos;s numbers.</p>
      ) : (
        <ReportingPicker orgs={orgs} orgSlug={orgSlug} />
      )}
      <ReportingOrgHint orgSlug={orgSlug} />
    </>
  );
}
