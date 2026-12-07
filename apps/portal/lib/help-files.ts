import "server-only";
import { readFileSync } from "node:fs";
import path from "node:path";
import { cache } from "react";
import { GUIDES, parseGuide, type Block, type GuideId } from "./help";

// Reads a guide file from docs/guide (the same words as in the repository).
export const loadGuide = cache((id: GuideId): Block[] | null => {
  if (!GUIDES.some((g) => g.id === id)) return null;
  try {
    return parseGuide(readFileSync(path.join(process.cwd(), "docs", "guide", `${id}.md`), "utf8"));
  } catch {
    return null;
  }
});
