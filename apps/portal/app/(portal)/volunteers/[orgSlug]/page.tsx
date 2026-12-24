import { Breadcrumb } from "@mc/portal-core/components/Breadcrumb";
import { Notice } from "@mc/portal-core/components/Notice";
import { hintClass } from "@mc/portal-core/ui-classes";
import { reportingOrgs } from "../../route-queries";
import { VolunteersPicker } from "@/components/SectionPicker";

export const metadata = { title: "Volunteer hours" };

export default async function VolunteersOrgPage({ params, searchParams }: { params: Promise<{ orgSlug: string }>; searchParams: Promise<{ msg?: string }> }) {
  const [{ orgSlug }, s] = await Promise.all([params, searchParams]);
  const orgs = await reportingOrgs();
  return (
    <>
      <Breadcrumb items={[{ href: "/volunteers", label: "Volunteer hours" }, { label: "Organization" }]} />
      <h1>Volunteer hours</h1>
      <p data-ui="hint" className={hintClass}>Choose a calendar year for this organization.</p>
      <Notice msg={s.msg} />
      <VolunteersPicker orgs={orgs} orgSlug={orgSlug} />
    </>
  );
}
