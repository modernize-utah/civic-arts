import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { FishboneTool } from "../FishboneTool";

// One board at its own address. Slugs come from public.fishbone_new_board() (8 letters and digits);
// "main" lives at /fishbone-tool instead.
export const metadata: Metadata = {
  title: { absolute: "Strategy Session Fishbone" },
  robots: { index: false, follow: false, nocache: true, googleBot: { index: false, follow: false } },
};

export default async function Page({ params }: { params: Promise<{ board: string }> }) {
  const { board } = await params;
  if (!/^[a-z0-9-]{1,40}$/.test(board) || board === "main") notFound();
  return <FishboneTool slug={board} />;
}
