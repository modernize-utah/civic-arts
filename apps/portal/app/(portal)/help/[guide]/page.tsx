import { notFound } from "next/navigation";
import { Breadcrumb } from "@mc/portal-core/components/Breadcrumb";
import { GuideView } from "@/components/GuideView";
import { getAccess } from "@/lib/data/client";
import { GUIDES, guidesFor, type GuideId } from "@/lib/help";
import { loadGuide } from "@/lib/help-files";

export async function generateMetadata({ params }: { params: Promise<{ guide: string }> }) {
  const { guide } = await params;
  return { title: GUIDES.find((g) => g.id === guide)?.title ?? "Help" };
}

// One guide. People see only the guides for their roles (administrators see all, decision 4).
export default async function GuidePage({ params }: { params: Promise<{ guide: string }> }) {
  const { guide } = await params;
  const access = await getAccess();
  const g = GUIDES.find((x) => x.id === guide);
  if (!g || !access || !guidesFor(access).includes(g.id as GuideId)) notFound();
  const blocks = loadGuide(g.id);
  if (!blocks) notFound();
  return (
    <>
      <Breadcrumb items={[{ href: "/help", label: "Help" }, { label: g.title }]} />
      <GuideView blocks={blocks} />
    </>
  );
}
