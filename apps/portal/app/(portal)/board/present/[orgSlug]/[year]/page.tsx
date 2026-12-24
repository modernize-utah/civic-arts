import PresentPage from "../../PresentBody";

export const metadata = { title: "Board meeting view" };

export default async function PresentOrgYearPage({ params }: { params: Promise<{ orgSlug: string; year: string }> }) {
  const { orgSlug, year } = await params;
  return <PresentPage orgSlug={orgSlug} yearParam={year} />;
}
