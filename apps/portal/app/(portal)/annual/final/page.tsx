import { redirect } from "next/navigation";
import { organizationByRoute } from "@/lib/data/client";
import { annualFinalPath } from "@/lib/org-routes";
import { FinalReport } from "./FinalBody";

export const metadata = { title: "Final annual report" };

export default async function FinalPage({ searchParams }: { searchParams: Promise<{ org?: string; year?: string; v?: string }> }) {
  const s = await searchParams;
  if (s.org && s.year) {
    const org = await organizationByRoute(s.org);
    redirect(annualFinalPath(org ? String(org.slug) : s.org, s.year, s.v));
  }
  return <FinalReport orgKey={s.org} year={s.year} version={s.v} />;
}
