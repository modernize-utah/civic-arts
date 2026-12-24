import { redirect } from "next/navigation";
import { getAccess } from "@/lib/data/client";
import { boardPath } from "@/lib/org-routes";
import { tenantReportYears } from "@/lib/annual/years";

export const metadata = { title: "Board review" };

export default async function BoardIndex({ searchParams }: { searchParams: Promise<{ year?: string; org?: string; msg?: string }> }) {
  const access = await getAccess();
  if (!access?.sees_board) redirect("/");
  const s = await searchParams;
  const years = [...(await tenantReportYears())].sort((a, b) => b.year - a.year);
  const year = years.find((y) => String(y.year) === s.year) ?? years[0];
  if (year) redirect(boardPath(year.year, s.org, s.msg));
  const { default: BoardPage } = await import("../BoardBody");
  return <BoardPage msg={s.msg} />;
}
