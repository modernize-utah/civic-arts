import { redirect } from "next/navigation";
import { getAccess } from "@/lib/data/client";
import { getDb } from "@mc/db";
import { tenantReportYears } from "@/lib/annual/years";
import { and } from "@prisma/orm-postgres/orm-client";
import { findOrgByRoute, orgRouteKey } from "@mc/portal-core/org-slug";
import { boardResultsPath } from "@/lib/org-routes";

export const metadata = { title: "Board results" };

export default async function ResultsIndex({ searchParams }: { searchParams: Promise<{ year?: string; org?: string; msg?: string }> }) {
  const access = await getAccess();
  if (!access?.is_admin) redirect("/board");
  const s = await searchParams;
  const years = [...(await tenantReportYears())].sort((a, b) => b.year - a.year);
  const year = years.find((y) => String(y.year) === s.year) ?? years[0];
  const orgRows = await getDb().orm.platform.Organization.where((row) => and(row.kind.eq("ao"), row.active.eq(true))).all();
  const aos = [...orgRows].map((o) => ({ id: o.id, name: String(o.name), short_name: o.shortName, slug: String(o.slug) })).sort((a, b) => a.name.localeCompare(b.name));
  const org = findOrgByRoute(aos, s.org) ?? aos[0];
  if (year && org) redirect(boardResultsPath(orgRouteKey(org), year.year, s.msg));
  const { default: ResultsPage } = await import("./ResultsBody");
  return <ResultsPage msg={s.msg} />;
}
