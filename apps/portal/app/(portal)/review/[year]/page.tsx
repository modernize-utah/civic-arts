import ReviewPage from "../ReviewBody";

export const metadata = { title: "Staff review" };

export default async function ReviewYearPage({
  params,
  searchParams,
}: {
  params: Promise<{ year: string }>;
  searchParams: Promise<{ msg?: string }>;
}) {
  const [{ year }, s] = await Promise.all([params, searchParams]);
  return <ReviewPage yearParam={year} msg={s.msg} />;
}
