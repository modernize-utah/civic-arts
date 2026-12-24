import ReportYearsPage from "../YearsBody";

export const metadata = { title: "Report years" };

export default async function ReportYearPage({
  params,
  searchParams,
}: {
  params: Promise<{ year: string }>;
  searchParams: Promise<{ msg?: string }>;
}) {
  const [{ year }, s] = await Promise.all([params, searchParams]);
  return <ReportYearsPage yearParam={year} msg={s.msg} />;
}
