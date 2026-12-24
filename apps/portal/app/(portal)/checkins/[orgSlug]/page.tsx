import { Breadcrumb } from "@mc/portal-core/components/Breadcrumb";
import { Notice } from "@mc/portal-core/components/Notice";
import { hintClass } from "@mc/portal-core/ui-classes";
import { checkinOrgs } from "../../route-queries";
import { CheckinsPicker } from "@/components/SectionPicker";
import { CheckinMonths } from "../CheckinsBody";

export const metadata = { title: "Monthly check-in" };

export default async function CheckinsOrgPage({
  params,
  searchParams,
}: {
  params: Promise<{ orgSlug: string }>;
  searchParams: Promise<{ msg?: string }>;
}) {
  const [{ orgSlug }, s] = await Promise.all([params, searchParams]);
  const orgs = await checkinOrgs();
  return (
    <>
      <Breadcrumb items={[{ href: "/checkins", label: "Monthly check-in" }, { label: "Organization" }]} />
      <h1>Monthly check-in</h1>
      <p data-ui="hint" className={hintClass}>Choose a month for this organization.</p>
      <Notice msg={s.msg} />
      <CheckinsPicker orgs={orgs} orgSlug={orgSlug} />
      <CheckinMonths orgSlug={orgSlug} />
    </>
  );
}
