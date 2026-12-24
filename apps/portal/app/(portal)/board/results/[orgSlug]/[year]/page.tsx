import ResultsPage from "../../ResultsBody";

export const metadata = { title: "Board results" };

export default async function ResultsOrgYearPage({
  params,
  searchParams,
}: {
  params: Promise<{ orgSlug: string; year: string }>;
  searchParams: Promise<{ msg?: string }>;
}) {
  const [{ orgSlug, year }, s] = await Promise.all([params, searchParams]);
  return <ResultsPage orgSlug={orgSlug} yearParam={year} msg={s.msg} />;
}
