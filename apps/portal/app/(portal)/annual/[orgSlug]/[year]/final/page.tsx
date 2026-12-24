import { redirect } from "next/navigation";
import { organizationByRoute } from "@/lib/data/client";
import { annualFinalPath } from "@/lib/org-routes";
import { FinalReport } from "../../../final/FinalBody";

export const metadata = { title: "Final annual report" };

export default async function AnnualFinalYearPage({
  params,
  searchParams,
}: {
  params: Promise<{ orgSlug: string; year: string }>;
  searchParams: Promise<{ v?: string }>;
}) {
  const [{ orgSlug, year }, s] = await Promise.all([params, searchParams]);
  const org = await organizationByRoute(orgSlug);
  if (org && String(org.slug) !== orgSlug) redirect(annualFinalPath(String(org.slug), year, s.v));
  return <FinalReport orgKey={org ? String(org.slug) : orgSlug} year={year} version={s.v} />;
}
