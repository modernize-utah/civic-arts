import { Breadcrumb } from "@mc/portal-core/components/Breadcrumb";
import { Notice } from "@mc/portal-core/components/Notice";
import { hintClass } from "@mc/portal-core/ui-classes";
import { volunteersPath } from "@/lib/org-routes";
import { reportingOrgs } from "../../../route-queries";
import { VolunteersPicker } from "@/components/SectionPicker";
import { Volunteers } from "../../VolunteersBody";

export const metadata = { title: "Volunteer hours" };

export default async function VolunteersPeriodPage({
  params,
  searchParams,
}: {
  params: Promise<{ orgSlug: string; periodSlug: string }>;
  searchParams: Promise<{ msg?: string }>;
}) {
  const [{ orgSlug, periodSlug }, s] = await Promise.all([params, searchParams]);
  const orgs = await reportingOrgs();
  return (
    <>
      <Breadcrumb items={[{ href: "/volunteers", label: "Volunteer hours" }, { href: volunteersPath(orgSlug), label: "Organization" }, { label: "Year" }]} />
      <h1>Volunteer hours</h1>
      <p data-ui="hint" className={hintClass}>Volunteer hours recorded in Time Track for each organization and calendar year. Paid and professional time is not included.</p>
      <Notice msg={s.msg} />
      <VolunteersPicker orgs={orgs} orgSlug={orgSlug} periodSlug={periodSlug} />
      <Volunteers orgSlug={orgSlug} periodSlug={periodSlug} />
    </>
  );
}
