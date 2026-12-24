import { redirect } from "next/navigation";
import { getAccess, currentActorId, callProcedure } from "@/lib/data/client";
import { tenantReportYears } from "@/lib/annual/years";
import { findOrgByRoute, orgRouteKey } from "@mc/portal-core/org-slug";
import { listOrgs } from "@mc/portal-core/admin/data";
import { boardPresentPath } from "@/lib/org-routes";

export const metadata = { title: "Board meeting view" };

export default async function PresentIndex({ searchParams }: { searchParams: Promise<{ year?: string; org?: string }> }) {
  const access = await getAccess();
  if (!access?.is_admin) redirect("/board");
  const s = await searchParams;
  const yearRows = await tenantReportYears();
  const year = Number(s.year) || [...yearRows].sort((a, b) => b.year - a.year)[0]?.year;
  if (!year) redirect("/board/results");
  const raw = ((await callProcedure(await currentActorId(), "board_review_list", { p_year: year }).catch(() => [])) ?? []) as { organization_id: string; name: string; short_name: string }[];
  const orgs = await listOrgs();
  const list = raw.map((o) => ({ ...o, id: o.organization_id, slug: orgs.find((org) => org.id === o.organization_id)?.slug }));
  const org = findOrgByRoute(list, s.org) ?? list[0];
  if (org) redirect(boardPresentPath(orgRouteKey(org), year));
  const { default: PresentPage } = await import("./PresentBody");
  return <PresentPage yearParam={String(year)} />;
}
