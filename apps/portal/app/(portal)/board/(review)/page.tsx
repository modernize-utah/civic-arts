import Form from "next/form";
import Link from "next/link";
import { redirect } from "next/navigation";
import { Breadcrumb } from "@/components/Breadcrumb";
import { Notice, ProblemMessage } from "@/components/Notice";
import { SubmitButton } from "@/components/SubmitButton";
import { ReportView } from "@/components/ReportView";
import { ScoringPanel } from "@/components/ScoringPanel";
import { ScoreCards } from "@/components/ScoreCards";
import { CommentThreads } from "@/components/CommentThreads";
import { createClient, getAccess } from "@/lib/data/client";
import { dayText } from "@/lib/annual/format";
import { boardWindow, utahToday } from "@/lib/annual/review";
import { loadComments, loadReportData, photoLinks, type BoardResults } from "@/lib/annual/report-data";
import { documentLinks } from "@/lib/annual/profile-data";
import { boardGo } from "../actions";

export const metadata = { title: "Board review" };

type Listed = { organization_id: string; name: string; short_name: string; my_scored: number; my_conflict: boolean };

// Task 4.5: board members and the Executive Director go through each ready report one AO at a time during the
// board review window, read it with the staff comments, and score it with the year's rubric.
export default async function BoardPage({ searchParams }: { searchParams: Promise<{ year?: string; org?: string; msg?: string }> }) {
  const s = await searchParams;
  const access = await getAccess();
  if (!access?.sees_board) redirect("/");
  const db = await createClient();
  const { data: yearsData } = await db.from("report_years").select("year, board_review_starts_on, board_review_ends_on").order("year", { ascending: false });
  const years = (yearsData ?? []) as { year: number; board_review_starts_on: string | null; board_review_ends_on: string | null }[];
  const year = years.find((y) => String(y.year) === s.year) ?? years[0];
  const win = year ? boardWindow(year.board_review_starts_on, year.board_review_ends_on, utahToday()) : "unset";
  const isAdmin = access.is_admin;
  const dates = year?.board_review_starts_on && year.board_review_ends_on
    ? `${dayText(year.board_review_starts_on)} to ${dayText(year.board_review_ends_on)}` : null;

  const header = (
    <>
      <Breadcrumb items={[{ label: "Board review" }]} />
      <h1>Board review</h1>
      <p className="hint">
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
        <div className="message message-info" role="status">
          <p>{dates ? `The ${year.year} board review opens ${dayText(year.board_review_starts_on!)} and closes ${dayText(year.board_review_ends_on!)}.` : `The ${year.year} board review dates are not set yet.`}</p>
        </div>
      </>
    );
  }

  const { data: listData, error: listError } = await db.rpc("board_review_list", { p_year: year.year });
  const list = (listData ?? []) as Listed[];

  // After the window closes, board members see the averages only (decision 3).
  if (!isAdmin && win === "closed") {
    const results = await Promise.all(list.map(async (o) => ({ o, r: (await db.rpc("board_results", { p_org: o.organization_id, p_year: year.year })).data as BoardResults | null })));
    return (
      <>
        {header}
        <div className="message message-info" role="status"><p>The {year.year} board review closed {dayText(year.board_review_ends_on!)}. Scores are read only. These are the Board&apos;s averages.</p></div>
        {results.map(({ o, r }) => (
          <section key={o.organization_id} className="card" aria-labelledby={`res-${o.organization_id}`}>
            <h2 id={`res-${o.organization_id}`}>{o.name}</h2>
            {r && r.members_counted > 0 ? <ScoreCards wellness={r.wellness} impact={r.impact} overall={r.overall} note={`Average of ${r.members_counted} complete scorecards.`} /> : <p>No complete scorecards.</p>}
          </section>
        ))}
      </>
    );
  }

  const { data: placeData } = await db.from("board_places").select("organization_id").eq("year", year.year).maybeSingle();
  const current = list.find((o) => o.organization_id === s.org) ?? list.find((o) => o.organization_id === placeData?.organization_id) ?? list[0];
  const index = current ? list.indexOf(current) : -1;
  const next = index >= 0 && index < list.length - 1 ? list[index + 1] : undefined;

  const windowNote = win === "open"
    ? `Open until ${dayText(year.board_review_ends_on!)}.`
    : win === "closed" ? "The window has closed; scores are read only."
    : dates ? `Opens ${dayText(year.board_review_starts_on!)}. Administrators can look ahead; scoring starts when the window opens.` : "Board review dates are not set.";

  return (
    <>
      {header}
      <Form prefetch={false} action="/board" key={JSON.stringify(s)} className="filters" aria-label="Choose a report year">
        <div className="field">
          <label htmlFor="bd-year">Report year</label>
          <select id="bd-year" name="year" defaultValue={year.year}>
            {years.map((y) => <option key={y.year} value={y.year}>{y.year}</option>)}
          </select>
        </div>
        <SubmitButton label="Show" pendingLabel="Opening…" className="btn btn-secondary" />
      </Form>
      <p>{windowNote}</p>
      {listError ? (
        <ProblemMessage><p>The list could not be loaded. Reload the page to try again.</p></ProblemMessage>
      ) : list.length === 0 ? (
        <p>No reports are ready for the Board yet. CASWJ staff mark each report ready on Staff review.</p>
      ) : (
        <>
          <nav className="board-steps" aria-label="Organizations to review">
            <ol>
              {list.map((o, i) => (
                <li key={o.organization_id}>
                  <Link href={`/board?year=${year.year}&org=${o.organization_id}`} aria-current={o === current ? "step" : undefined}>
                    <span className="step-num">{i + 1}</span>
                    <span>{o.short_name}</span>
                    <span className="hint">{o.my_conflict ? "Conflict" : `${o.my_scored} of 18`}</span>
                  </Link>
                </li>
              ))}
            </ol>
          </nav>
          {current && <Review org={current} year={year.year} readOnly={win !== "open"} readOnlyReason={win === "open" ? undefined : windowNote} me={access.person_id} counted={!isAdmin} />}
          {current && (
            <form action={boardGo} className="board-go">
              <input type="hidden" name="year" value={year.year} />
              <input type="hidden" name="org" value={current.organization_id} />
              <input type="hidden" name="next" value={next?.organization_id ?? ""} />
              <p className="hint">{index + 1} of {list.length}. {next ? `Next is ${next.name}.` : "This is the last organization."}</p>
              <div className="form-actions">
                {next && <SubmitButton label="Next" pendingLabel="Opening…" name="mode" value="next" />}
                <SubmitButton label="Save and exit" pendingLabel="Saving…" className="btn btn-secondary" name="mode" value="exit" />
              </div>
            </form>
          )}
        </>
      )}
    </>
  );
}

async function Review({ org, year, readOnly, readOnlyReason, me, counted }: { org: Listed; year: number; readOnly: boolean; readOnlyReason?: string; me: string; counted: boolean }) {
  const db = await createClient();
  const [data, comments, cardRes] = await Promise.all([
    loadReportData({ id: org.organization_id, name: org.name, short_name: org.short_name }, year),
    loadComments(org.organization_id, year),
    db.from("board_scorecards").select("id, conflict, full_funding, rationale, conditions, priorities, row_version")
      .eq("organization_id", org.organization_id).eq("year", year).eq("member_id", me).maybeSingle(),
  ]);
  const card = cardRes.data as null | { id: string; conflict: boolean; full_funding: boolean | null; rationale: string | null; conditions: string | null; priorities: string | null; row_version: number };
  const scoreRows = card ? ((await db.from("board_scores").select("criterion_key, score").eq("scorecard_id", card.id)).data ?? []) as { criterion_key: string; score: number }[] : [];
  const urls = await photoLinks(data.photos.map((p) => p.path));
  // Step 13 (C.5): document names open the file from the Board screen, through 5-minute signed links.
  const docUrls = await documentLinks((data.profile?.documents ?? []).map((d) => d.path));
  const extra = (section: string, question: string | null) => {
    const list = comments.filter((c) => c.section === section && (c.question_key ?? null) === question);
    if (list.length === 0) return null;
    return <CommentThreads org={org.organization_id} year={year} section={section} question={question} title={section} comments={list} me={me} canComment={false} canReply={false} readOnly />;
  };
  return (
    <div className="board-review">
      <div className="board-report">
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
