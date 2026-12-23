import "server-only";
import { getAccess } from "@/lib/data/client";
import { GUIDES, guidesFor, pageFor, pagesIn, type ContextualHelp } from "@/lib/help";
import { loadGuide } from "@/lib/help-files";

export type { ContextualHelp };

// The guide section for the selected page: the person's most specific matching guide.
export async function contextualHelpFor(page: string): Promise<ContextualHelp | null> {
  const access = await getAccess();
  const mine = access ? guidesFor(access) : (["getting-started"] as const);
  for (const id of mine) {
    const blocks = loadGuide(id);
    if (!blocks) continue;
    const covered = pagesIn(blocks);
    const hit = pageFor(page, covered.map((c) => c.page));
    if (!hit) continue;
    const guide = GUIDES.find((g) => g.id === id);
    const section = covered.find((c) => c.page === hit);
    if (!guide || !section) continue;
    return { guideId: id, title: guide.title, sectionId: section.id, blocks };
  }
  return null;
}
