import { redirect } from "next/navigation";
import { contextualHelpFor } from "@/lib/help-for";

// "Help for this page" (criterion 4): the part of the person's most specific guide that covers the page.
export default async function HelpFor({ searchParams }: { searchParams: Promise<{ page?: string }> }) {
  const { page = "/" } = await searchParams;
  const hit = await contextualHelpFor(page);
  if (hit) redirect(`/help/${hit.guideId}#${hit.sectionId}`);
  redirect("/help");
}
