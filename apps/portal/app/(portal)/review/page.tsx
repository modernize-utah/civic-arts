import { redirect } from "next/navigation";
import { getAccess } from "@/lib/data/client";
import { reviewPath } from "@/lib/org-routes";
import { tenantReportYears } from "@/lib/annual/years";

export const metadata = { title: "Staff review" };

export default async function ReviewIndex({ searchParams }: { searchParams: Promise<{ year?: string; msg?: string }> }) {
  const access = await getAccess();
  if (!access?.sees_staff_review) redirect("/");
  const s = await searchParams;
  const years = [...(await tenantReportYears())].sort((a, b) => b.year - a.year);
  const year = years.find((y) => String(y.year) === s.year) ?? years[0];
  if (year) redirect(reviewPath(year.year, s.msg));
  const { default: ReviewPage } = await import("./ReviewBody");
  return <ReviewPage msg={s.msg} />;
}
