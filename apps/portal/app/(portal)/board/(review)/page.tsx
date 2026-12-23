import Form from "next/form";
import { cardClass, fieldClass, filtersClass, formActionsClass, hintClass, selectClass, messageClass } from "@mc/portal-core/ui-classes";
import { boardGoClass, boardStepsClass, stepNumClass } from "@mc/portal-core/ui-board";
import Link from "next/link";
import { redirect } from "next/navigation";
import { Breadcrumb } from "@mc/portal-core/components/Breadcrumb";
import { Notice, ProblemMessage } from "@mc/portal-core/components/Notice";
import { SubmitButton } from "@mc/portal-core/components/SubmitButton";
import { ReportView } from "@/components/ReportView";
import { ScoringPanel } from "@/components/ScoringPanel";
import { ScoreCards } from "@/components/ScoreCards";
import { CommentThreads } from "@/components/CommentThreads";
import { callProcedure, currentActorId, getAccess } from "@/lib/data/client";
import { findOrgByRoute, orgRouteKey } from "@mc/portal-core/org-slug";
import { listOrgs } from "@mc/portal-core/admin/data";
import { getDb } from "@mc/db";
import { and } from "@prisma/orm-postgres/orm-client";
import { dayText } from "@mc/portal-core/annual/format";
import { boardWindow, utahToday } from "@/lib/annual/review";
import { loadComments, loadReportData, photoLinks, type BoardResults } from "@/lib/annual/report-data";
import { documentLinks } from "@mc/portal-core/annual/profile-data";
import { boardGo } from "../actions";

export const metadata = { title: "Board review" };

type Listed = { organization_id: string; id: string; name: string; short_name: string; slug?: string; my_scored: number; my_conflict: boolean };

function asDay(value: Date | string | null | undefined) {
  if (value == null) return null;
  const iso = value instanceof Date ? value.toISOString() : String(value);
  return iso.slice(0, 10);
}

// Task 4.5: board members and the Executive Director go through each ready report one AO at a time during the
// board review window, read it with the staff comments, and score it with the year's rubric.
export default async function BoardPage({ searchParams }: { searchParams: Promise<{ year?: string; org?: string; msg?: string }> }) {
  const s = await searchParams;
  const access = await getAccess();
  if (!access?.sees_board) redirect("/");
  const actorId = await currentActorId();
  const yearRows = await getDb().orm.portal.ReportYear.all();
  const years = [...yearRows]
    .sort((a, b) => b.year - a.year)
    .map((y) => ({
      id: y.id,
      year: y.year,
      board_review_starts_on: asDay(y.boardReviewStartsOn),
      board_review_ends_on: asDay(y.boardReviewEndsOn),
    }));
  const year = years.find((y) => String(y.year) === s.year) ?? years[0];
  const win = year ? boardWindow(year.board_review_starts_on, year.board_review_ends_on, utahToday()) : "unset";
  const isAdmin = access.is_admin;
  const dates = year?.board_review_starts_on && year.board_review_ends_on
    ? `${dayText(year.board_review_starts_on)} to ${dayText(year.board_review_ends_on)}` : null;

  const header = (
    <>
      <Breadcrumb items={[{ label: "Board review" }]} />
      <h1>Board review</h1>
      <p data-ui="hint" className={hintClass}>
        Read each organization&apos;s annual report and score it with the Board Member Rubric, one organization at a time. Scores save
        when you choose them. Next and Save and exit remember your place; moving on never approves anything.
        {isAdmin && <> Administrators see every member&apos;s scores on <Link href={`/board/results${year ? `?year=${year.year}` : ""}`}>Board results</Link>.</>}
      </p>
      <Notice msg={s.msg} />
    </>
  );
  if (!year) return <>{header}<p>No report years yet.</p></>;
  if (!isAdmin && (win === "unset" || win === "before")) {
    return (
      <>
        {header}
        <div className={messageClass} role="status" data-ui="message">
          <p>{dates ? `The ${year.year} board review opens ${dayText(year.board_review_starts_on!)} and closes ${dayText(year.board_review_ends_on!)}.` : `The ${year.year} board review dates are not set yet.`}</p>
        </div>
      </>
    );
  }

  let listError: unknown = null;
  let list: Listed[] = [];
  try {
    const raw = ((await callProcedure(actorId, "board_review_list", { p_year: year.year })) ?? []) as Omit<Listed, "id">[];
    const orgs = await listOrgs();
    list = raw.map((o) => ({ ...o, id: o.organization_id, slug: orgs.find((org) => org.id === o.organization_id)?.slug }));
  } catch (e) {
    listError = e;
  }

  // After the window closes, board members see the averages only (decision 3).
  if (!isAdmin && win === "closed") {
    const results = await Promise.all(list.map(async (o) => ({
      o,
      r: (await callProcedure(actorId, "board_results", { p_org: o.organization_id, p_year: year.year }).catch(() => null)) as BoardResults | null,
    })));
    return (
      <>
        {header}
        <div className={messageClass} role="status" data-ui="message"><p>The {year.year} board review closed {dayText(year.board_review_ends_on!)}. Scores are read only. These are the Board&apos;s averages.</p></div>
        {results.map(({ o, r }) => (
          <section key={o.organization_id} data-ui="card" className={cardClass} aria-labelledby={`res-${o.organization_id}`}>
            <h2 id={`res-${o.organization_id}`}>{o.name}</h2>
            {r && r.members_counted > 0 ? <ScoreCards wellness={r.wellness} impact={r.impact} overall={r.overall} note={`Average of ${r.members_counted} complete scorecards.`} /> : <p>No complete scorecards.</p>}
          </section>
        ))}
      </>
    );
  }

  const place = await getDb().orm.portal.BoardPlace.where((row) =>
    and(row.yearId.eq(year.id), row.memberId.eq(access.person_id)),
  ).first();
  const current = findOrgByRoute(list, s.org) ?? list.find((o) => o.organization_id === place?.organizationId) ?? list[0];
  const index = current ? list.indexOf(current) : -1;
  const next = index >= 0 && index < list.length - 1 ? list[index + 1] : undefined;

  const windowNote = win === "open"
    ? `Open until ${dayText(year.board_review_ends_on!)}.`
    : win === "closed" ? "The window has closed; scores are read only."
    : dates ? `Opens ${dayText(year.board_review_starts_on!)}. Administrators can look ahead; scoring starts when the window opens.` : "Board review dates are not set.";

  return (
    <>
      {header}
      <Form prefetch={false} action="/board" key={JSON.stringify(s)} data-ui="filters" className={filtersClass} aria-label="Choose a report year">
        <div data-ui="field" className={fieldClass}>
          <label htmlFor="bd-year">Report year</label>
          <select id="bd-year" name="year" defaultValue={year.year} className={selectClass}>
            {years.map((y) => <option key={y.year} value={y.year}>{y.year}</option>)}
          </select>
        </div>
        <SubmitButton label="Show" pendingLabel="Opening…" variant="outline" />
      </Form>
      <p>{windowNote}</p>
      {listError ? (
        <ProblemMessage><p>The list could not be loaded. Reload the page to try again.</p></ProblemMessage>
      ) : list.length === 0 ? (
        <p>No reports are ready for the Board yet. CASWJ staff mark each report ready on Staff review.</p>
      ) : (
        <>
          <nav className={boardStepsClass} aria-label="Organizations to review">
            <ol>
              {list.map((o, i) => (
                <li key={o.organization_id}>
                  <Link href={`/board?year=${year.year}&org=${orgRouteKey(o)}`} aria-current={o === current ? "step" : undefined}>
                    <span className={stepNumClass}>{i + 1}</span>
                    <span>{o.short_name}</span>
                    <span data-ui="hint" className={hintClass}>{o.my_conflict ? "Conflict" : `${o.my_scored} of 18`}</span>
                  </Link>
                </li>
              ))}
            </ol>
          </nav>
          {current && <Review org={current} year={year.year} readOnly={win !== "open"} readOnlyReason={win === "open" ? undefined : windowNote} me={access.person_id} counted={!isAdmin} />}
          {current && (
            <form action={boardGo} className={boardGoClass}>
              <input type="hidden" name="year" value={year.year} />
              <input type="hidden" name="org" value={current.organization_id} />
              <input type="hidden" name="next" value={next?.organization_id ?? ""} />
              <p data-ui="hint" className={hintClass}>{index + 1} of {list.length}. {next ? `Next is ${next.name}.` : "This is the last organization."}</p>
              <div data-ui="form-actions" className={formActionsClass}>
                {next && <SubmitButton label="Next" pendingLabel="Opening…" name="mode" value="next" />}
                <SubmitButton label="Save and exit" pendingLabel="Saving…" variant="outline" name="mode" value="exit" />
              </div>
            </form>
          )}
        </>
      )}
    </>
  );
}

async function Review({ org, year, readOnly, readOnlyReason, me, counted }: { org: Listed; year: number; readOnly: boolean; readOnlyReason?: string; me: string; counted: boolean }) {
  const yearRow = await getDb().orm.portal.ReportYear.where((row) => row.year.eq(year)).first();
  const [data, comments, cardRow] = await Promise.all([
    loadReportData({ id: org.organization_id, name: org.name, short_name: org.short_name }, year),
    loadComments(org.organization_id, year),
    yearRow
      ? getDb().orm.portal.BoardScorecard.where((row) =>
          and(row.organizationId.eq(org.organization_id), row.yearId.eq(yearRow.id), row.memberId.eq(me)),
        ).first()
      : Promise.resolve(null),
  ]);
  const card = cardRow
    ? {
        id: cardRow.id,
        conflict: cardRow.conflict,
        full_funding: cardRow.fullFunding,
        rationale: cardRow.rationale,
        conditions: cardRow.conditions,
        priorities: cardRow.priorities,
        row_version: cardRow.rowVersion,
      }
    : null;
  const scoreRows = card
    ? (await getDb().orm.portal.BoardScore.where((row) => row.scorecardId.eq(card.id)).all()).map((r) => ({
        criterion_key: r.criterionKey,
        score: r.score,
      }))
    : [];
  const urls = await photoLinks(data.photos.map((p) => p.path));
  // Step 13 (C.5): document names open the file from the Board screen, through 5-minute signed links.
  const docUrls = await documentLinks((data.profile?.documents ?? []).map((d) => d.path));
  const extra = (section: string, question: string | null) => {
    const list = comments.filter((c) => c.section === section && (c.question_key ?? null) === question);
    if (list.length === 0) return null;
    return <CommentThreads org={org.organization_id} year={year} section={section} question={question} title={section} comments={list} me={me} canComment={false} canReply={false} readOnly />;
  };
  return (
    <div>
      <div>
        <ReportView data={data} photoUrls={urls} extra={extra} docUrls={docUrls} />
      </div>
      <ScoringPanel
        key={org.organization_id}
        org={org.organization_id}
        year={year}
        orgName={org.name}
        rubric={data.rubric}
        initialScores={Object.fromEntries(scoreRows.map((r) => [r.criterion_key, r.score]))}
        card={card}
        readOnly={readOnly}
        readOnlyReason={readOnlyReason}
        counted={counted}
      />
    </div>
  );
}
