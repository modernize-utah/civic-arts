import { redirect } from "next/navigation";
import { getAccess } from "@/lib/data/client";
import { annualYearsPath } from "@/lib/org-routes";
import { tenantReportYears } from "@/lib/annual/years";

export const metadata = { title: "Report years" };

export default async function ReportYearsIndex({ searchParams }: { searchParams: Promise<{ year?: string; msg?: string }> }) {
  const access = await getAccess();
  if (!access?.is_admin) redirect("/annual");
  const s = await searchParams;
  const years = [...(await tenantReportYears())].sort((a, b) => b.year - a.year);
  const year = years.find((y) => String(y.year) === s.year) ?? years[0];
  if (year) redirect(annualYearsPath(year.year, s.msg));
  const { default: ReportYearsPage } = await import("./YearsBody");
  return <ReportYearsPage msg={s.msg} />;
}
