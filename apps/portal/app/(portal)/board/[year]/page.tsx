import BoardPage from "../BoardBody";

export const metadata = { title: "Board review" };

export default async function BoardYearPage({
  params,
  searchParams,
}: {
  params: Promise<{ year: string }>;
  searchParams: Promise<{ msg?: string }>;
}) {
  const [{ year }, s] = await Promise.all([params, searchParams]);
  return <BoardPage yearParam={year} msg={s.msg} />;
}
