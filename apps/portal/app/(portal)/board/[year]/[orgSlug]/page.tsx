import BoardPage from "../../BoardBody";

export const metadata = { title: "Board review" };

export default async function BoardOrgPage({
  params,
  searchParams,
}: {
  params: Promise<{ year: string; orgSlug: string }>;
  searchParams: Promise<{ msg?: string }>;
}) {
  const [{ year, orgSlug }, s] = await Promise.all([params, searchParams]);
  return <BoardPage yearParam={year} orgSlug={orgSlug} msg={s.msg} />;
}
