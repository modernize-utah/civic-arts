import Link from "next/link";
import { cardClass, formActionsClass } from "@mc/portal-core/ui-classes";
import { presentBigClass, presentTitleClass } from "@mc/portal-core/ui-board";
import { historyTextClass, kickerClass } from "@mc/portal-core/ui-annual";
import { buttonVariants } from "@mc/ui";
import { redirect } from "next/navigation";
import { ScoreCards } from "@/components/ScoreCards";
import { callProcedure, currentActorId, getAccess } from "@/lib/data/client";
import { findOrgByRoute, orgRouteKey } from "@mc/portal-core/org-slug";
import { listOrgs } from "@mc/portal-core/admin/data";
import { getDb } from "@mc/db";
import { tenantReportYears } from "@/lib/annual/years";
import { and } from "@prisma/orm-postgres/orm-client";
import type { BoardResults } from "@/lib/annual/report-data";
import { boardPresentPath, boardResultsPath } from "@/lib/org-routes";

export const metadata = { title: "Board meeting view" };

// Task 4.5 decision 8: a presentation view for the board meeting (administrators), one AO at a time, with
// the averages and a summary of the recommendations. Individual names and scores are not shown.
export default async function PresentPage({ yearParam, orgSlug }: { yearParam?: string; orgSlug?: string }) {
  const s = { year: yearParam, org: orgSlug };
  const access = await getAccess();
  if (!access?.is_admin) redirect("/board");
  const actorId = await currentActorId();
  const yearRows = await tenantReportYears();
  const year = Number(s.year) || [...yearRows].sort((a, b) => b.year - a.year)[0]?.year;
  if (!year) redirect("/board/results");
  const yearRow = yearRows.find((y) => y.year === year) ?? null;
  const raw = ((await callProcedure(actorId, "board_review_list", { p_year: year }).catch(() => [])) ?? []) as {
    organization_id: string; name: string; short_name: string;
  }[];
  const orgs = await listOrgs();
  const list = raw.map((o) => ({ ...o, id: o.organization_id, slug: orgs.find((org) => org.id === o.organization_id)?.slug }));
  const matched = findOrgByRoute(list, s.org);
  const i = Math.max(0, matched ? list.indexOf(matched) : 0);
  const org = list[i];
  if (!org) {
    return (
      <div>
        <p>No reports are ready for the Board for {year}.</p>
        <p><Link href={boardResultsPath(undefined, year)}>Back to Board results</Link></p>
      </div>
    );
  }
  const [r, cardRows, report] = await Promise.all([
    callProcedure(actorId, "board_results", { p_org: org.organization_id, p_year: year }).catch(() => null) as Promise<BoardResults | null>,
    yearRow
      ? getDb().orm.portal.BoardScorecard.where((row) =>
          and(row.organizationId.eq(org.organization_id), row.yearId.eq(yearRow.id)),
        ).all()
      : Promise.resolve([]),
    yearRow
      ? getDb().orm.portal.AnnualReport.where((row) =>
          and(row.organizationId.eq(org.organization_id), row.yearId.eq(yearRow.id)),
        ).first()
      : Promise.resolve(null),
  ]);
  const cards = cardRows.filter((c) => c.counted && !c.conflict);
  const yes = cards.filter((c) => c.fullFunding === true).length;
  const no = cards.filter((c) => c.fullFunding === false).length;
  const prev = list[i - 1];
  const next = list[i + 1];
  const fundingPercent = report?.fundingPercent == null ? null : Number(report.fundingPercent);
  return (
    <div>
      <p className={kickerClass}>{year} board review, {i + 1} of {list.length}</p>
      <h1 className={presentTitleClass}>{org.name}</h1>
      {r && r.members_counted > 0
        ? <ScoreCards wellness={r.wellness} impact={r.impact} overall={r.overall} note={`Average of ${r.members_counted} board members.`} />
        : <p>No complete scorecards.</p>}
      <section data-ui="card" className={cardClass} aria-labelledby="pr-h">
        <h2 id="pr-h">Recommendations</h2>
        <p className={presentBigClass}>Full funding as requested: <strong>{yes} yes</strong>, <strong>{no} no</strong>{cards.length - yes - no > 0 ? `, ${cards.length - yes - no} not answered` : ""}.</p>
        {report?.boardFeedback && <p className={historyTextClass}>{report.boardFeedback}</p>}
        {fundingPercent !== null && fundingPercent !== undefined && <p className={presentBigClass}>Recommended funding: <strong>{fundingPercent}%</strong></p>}
      </section>
      <nav data-ui="form-actions" className={formActionsClass} aria-label="Organizations">
        {prev && <Link className={buttonVariants({ variant: "outline" })} href={boardPresentPath(prev, year)}>Previous: {prev.short_name}</Link>}
        {next && <Link className={buttonVariants({ variant: "default" })} href={boardPresentPath(next, year)}>Next: {next.short_name}</Link>}
        <Link className={buttonVariants({ variant: "outline" })} href={boardResultsPath(org, year)}>Back to Board results</Link>
      </nav>
    </div>
  );
}
