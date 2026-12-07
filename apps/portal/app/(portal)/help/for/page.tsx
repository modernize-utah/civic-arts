import { redirect } from "next/navigation";
import { getAccess } from "@/lib/data/client";
import { guidesFor, pageFor, pagesIn } from "@/lib/help";
import { loadGuide } from "@/lib/help-files";

// "Help for this page" (criterion 4): the part of the person's most specific guide that covers the page.
export default async function HelpFor({ searchParams }: { searchParams: Promise<{ page?: string }> }) {
  const { page = "/" } = await searchParams;
  const access = await getAccess();
  const mine = access ? guidesFor(access) : ["getting-started" as const];
  for (const id of mine) {
    const covered = pagesIn(loadGuide(id) ?? []);
    const hit = pageFor(page, covered.map((c) => c.page));
    if (hit) redirect(`/help/${id}#${covered.find((c) => c.page === hit)!.id}`);
  }
  redirect("/help");
}
