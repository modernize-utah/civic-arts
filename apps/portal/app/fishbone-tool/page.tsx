import type { Metadata } from "next";
import { FishboneTool } from "./FishboneTool";

// Public, no-login board for the 2026-11-14 strategy meeting (docs/fishbone-tool-handoff.md).
// Outside the (portal) and (public) layouts so the board gets the whole window. This address is the main board;
// other boards are at /fishbone-tool/<slug>.
export const metadata: Metadata = {
  title: { absolute: "Strategy Session Fishbone" },
  robots: { index: false, follow: false, nocache: true, googleBot: { index: false, follow: false } },
};

export default function Page() {
  return <FishboneTool slug="main" />;
}
