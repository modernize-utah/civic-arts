import { Breadcrumb } from "@mc/portal-core/components/Breadcrumb";
import { Notice } from "@mc/portal-core/components/Notice";
import { hintClass } from "@mc/portal-core/ui-classes";
import { checkinsPath } from "@/lib/org-routes";
import { checkinOrgs } from "../../../route-queries";
import { CheckinsPicker } from "@/components/SectionPicker";
import { Checkin } from "../../CheckinsBody";

export const metadata = { title: "Monthly check-in" };

export default async function CheckinsMonthPage({
  params,
  searchParams,
}: {
  params: Promise<{ orgSlug: string; month: string }>;
  searchParams: Promise<{ msg?: string }>;
}) {
  const [{ orgSlug, month }, s] = await Promise.all([params, searchParams]);
  const orgs = await checkinOrgs();
  return (
    <>
      <Breadcrumb items={[{ href: "/checkins", label: "Monthly check-in" }, { href: checkinsPath(orgSlug), label: "Organization" }, { label: "Month" }]} />
      <h1>Monthly check-in</h1>
      <p data-ui="hint" className={hintClass}>
        A short report for each month: the month&apos;s numbers from the portal, five written answers, and photos. Answers save on
        their own as you type. Submitting is a separate step. Each month is due the second Wednesday of the next month.
      </p>
      <Notice msg={s.msg} />
      <CheckinsPicker orgs={orgs} orgSlug={orgSlug} month={month} />
      <Checkin orgSlug={orgSlug} month={month} />
    </>
  );
}
