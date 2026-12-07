import Link from "next/link";
import { redirect } from "next/navigation";
import { ScoreCards } from "@/components/ScoreCards";
import { createClient, getAccess } from "@/lib/data/client";
import type { BoardResults } from "@/lib/annual/report-data";

export const metadata = { title: "Board meeting view" };

// Task 4.5 decision 8: a presentation view for the board meeting (administrators), one AO at a time, with
// the averages and a summary of the recommendations. Individual names and scores are not shown.
export default async function PresentPage({ searchParams }: { searchParams: Promise<{ year?: string; org?: string }> }) {
  const s = await searchParams;
  const access = await getAccess();
  if (!access?.is_admin) redirect("/board");
  const db = await createClient();
  const year = Number(s.year) || (await db.from("report_years").select("year").order("year", { ascending: false }).limit(1)).data?.[0]?.year;
  if (!year) redirect("/board/results");
  const { data } = await db.rpc("board_review_list", { p_year: year });
  const list = (data ?? []) as { organization_id: string; name: string; short_name: string }[];
  const i = Math.max(0, list.findIndex((o) => o.organization_id === s.org));
  const org = list[i];
  if (!org) {
    return (
      <div className="present">
        <p>No reports are ready for the Board for {year}.</p>
        <p><Link href={`/board/results?year=${year}`}>Back to Board results</Link></p>
      </div>
    );
  }
  const [rRes, cRes, repRes] = await Promise.all([
    db.rpc("board_results", { p_org: org.organization_id, p_year: year }),
    db.from("board_scorecards").select("counted, conflict, full_funding, conditions").eq("organization_id", org.organization_id).eq("year", year),
    db.from("annual_reports").select("board_feedback, funding_percent").eq("organization_id", org.organization_id).eq("year", year).maybeSingle(),
  ]);
  const r = rRes.data as BoardResults | null;
  const cards = ((cRes.data ?? []) as { counted: boolean; conflict: boolean; full_funding: boolean | null; conditions: string | null }[]).filter((c) => c.counted && !c.conflict);
  const yes = cards.filter((c) => c.full_funding === true).length;
  const no = cards.filter((c) => c.full_funding === false).length;
  const prev = list[i - 1];
  const next = list[i + 1];
  return (
    <div className="present">
      <p className="kicker">{year} board review, {i + 1} of {list.length}</p>
      <h1>{org.name}</h1>
      {r && r.members_counted > 0
        ? <ScoreCards wellness={r.wellness} impact={r.impact} overall={r.overall} note={`Average of ${r.members_counted} board members.`} />
        : <p>No complete scorecards.</p>}
      <section className="card" aria-labelledby="pr-h">
        <h2 id="pr-h">Recommendations</h2>
        <p className="present-big">Full funding as requested: <strong>{yes} yes</strong>, <strong>{no} no</strong>{cards.length - yes - no > 0 ? `, ${cards.length - yes - no} not answered` : ""}.</p>
        {repRes.data?.board_feedback && <p className="history-text">{repRes.data.board_feedback}</p>}
        {repRes.data?.funding_percent !== null && repRes.data?.funding_percent !== undefined && <p className="present-big">Recommended funding: <strong>{Number(repRes.data.funding_percent)}%</strong></p>}
      </section>
      <nav className="form-actions" aria-label="Organizations">
        {prev && <Link className="btn btn-secondary" href={`/board/present?year=${year}&org=${prev.organization_id}`}>Previous: {prev.short_name}</Link>}
        {next && <Link className="btn btn-primary" href={`/board/present?year=${year}&org=${next.organization_id}`}>Next: {next.short_name}</Link>}
        <Link className="btn btn-secondary" href={`/board/results?year=${year}&org=${org.organization_id}`}>Back to Board results</Link>
      </nav>
    </div>
  );
}
