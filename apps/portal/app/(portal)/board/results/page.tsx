import Form from "next/form";
import { cardClass, checkClass, fieldClass, filtersClass, hintClass, inlineFormClass, tableWrapClass, selectClass, textareaClass, inputClass, checkInputClass, messageClass, tableClass } from "@mc/portal-core/ui-classes";
import { answerNumberClass, scoreTableClass as scoreTableAlignClass } from "@mc/portal-core/ui-misc";
import { recsClass, scoreTableClass } from "@mc/portal-core/ui-board";
import { historyTextClass, stackFormClass } from "@mc/portal-core/ui-annual";
import Link from "next/link";
import { redirect } from "next/navigation";
import { Breadcrumb } from "@mc/portal-core/components/Breadcrumb";
import { Notice } from "@mc/portal-core/components/Notice";
import { SubmitButton } from "@mc/portal-core/components/SubmitButton";
import { ScoreCards } from "@/components/ScoreCards";
import { callProcedure, currentActorId, getAccess } from "@/lib/data/client";
import { findOrgByRoute, orgRouteKey } from "@mc/portal-core/org-slug";
import { getDb } from "@mc/db";
import { and } from "@prisma/orm-postgres/orm-client";
import { dayText, endSentence, utahDateTime } from "@mc/portal-core/annual/format";
import { memberScores, scoreText, utahToday, type RubricCriterion } from "@/lib/annual/review";
import type { BoardResults } from "@/lib/annual/report-data";
import { finalizeReport, makeFinalPdf, saveBoardResults } from "../actions";

export const metadata = { title: "Board results" };

type Card = {
  id: string; member_id: string; counted: boolean; conflict: boolean; full_funding: boolean | null;
  rationale: string | null; conditions: string | null; priorities: string | null; updated_at: string;
};

function asIso(value: Date | string | null | undefined) {
  if (value == null) return null;
  return value instanceof Date ? value.toISOString() : String(value);
}
function asDay(value: Date | string | null | undefined) {
  const iso = asIso(value);
  return iso ? iso.slice(0, 10) : null;
}

// Task 4.5 results and Task 4.6 finalize (administrators): every member's scores and the averages (complete,
// counted, no-conflict scorecards only), the Executive Director's scores apart, every recommendation, the
// Board's feedback and funding percentage, and finalizing each report.
export default async function ResultsPage({ searchParams }: { searchParams: Promise<{ year?: string; org?: string; msg?: string }> }) {
  const s = await searchParams;
  const access = await getAccess();
  if (!access?.is_admin) redirect("/board");
  const yearRows = await getDb().orm.portal.ReportYear.all();
  const years = [...yearRows]
    .sort((a, b) => b.year - a.year)
    .map((y) => ({
      id: y.id,
      year: y.year,
      board_review_ends_on: asDay(y.boardReviewEndsOn),
      board_meeting_on: asDay(y.boardMeetingOn),
      finalized_on: asDay(y.finalizedOn),
    }));
  const year = years.find((y) => String(y.year) === s.year) ?? years[0];
  const orgRows = await getDb().orm.platform.Organization.where((row) => and(row.kind.eq("ao"), row.active.eq(true))).all();
  const aos = [...orgRows]
    .map((o) => ({ id: o.id, name: String(o.name), short_name: o.shortName, slug: String(o.slug) }))
    .sort((a, b) => a.name.localeCompare(b.name));
  const org = findOrgByRoute(aos, s.org) ?? aos[0];

  return (
    <>
      <Breadcrumb items={[{ label: "Board review", href: "/board" }, { label: "Board results" }]} />
      <h1>Board results</h1>
      <p data-ui="hint" className={hintClass}>
        Averages count only complete scorecards (all 18 criteria) and leave out members who marked a conflict. The Executive Director&apos;s
        and other administrators&apos; scores are shown apart and not counted. Only administrators see individual scores.
      </p>
      <Notice msg={s.msg} />
      {!year || !org ? <p>No report years or organizations yet.</p> : (
        <>
          <Form prefetch={false} action="/board/results" key={JSON.stringify(s)} data-ui="filters" className={filtersClass} aria-label="Choose a report">
            <div data-ui="field" className={fieldClass}>
              <label htmlFor="br-org">Organization</label>
              <select id="br-org" name="org" defaultValue={orgRouteKey(org)} className={selectClass}>
                {aos.map((o) => <option key={o.id} value={orgRouteKey(o)}>{o.name}</option>)}
              </select>
            </div>
            <div data-ui="field" className={fieldClass}>
              <label htmlFor="br-year">Report year</label>
              <select id="br-year" name="year" defaultValue={year.year} className={selectClass}>
                {years.map((y) => <option key={y.year} value={y.year}>{y.year}</option>)}
              </select>
            </div>
            <SubmitButton label="Open" pendingLabel="Opening…" variant="outline" />
          </Form>
          <p>
            <Link href={`/board/present?year=${year.year}&org=${orgRouteKey(org)}`}>Presentation view for the board meeting</Link>
            {year.board_meeting_on ? ` (meeting ${dayText(year.board_meeting_on)})` : ""}
          </p>
          <Results org={org} year={year} />
        </>
      )}
    </>
  );
}

async function Results({ org, year }: { org: { id: string; name: string; short_name: string }; year: { id: string; year: number; finalized_on: string | null } }) {
  const actorId = await currentActorId();
  const db = getDb();
  const y = year.year;
  const [results, rubricRows, cardRows, peopleRaw, reportRow, finalRows] = await Promise.all([
    callProcedure(actorId, "board_results", { p_org: org.id, p_year: y }).catch(() => null) as Promise<BoardResults | null>,
    db.orm.portal.RubricCriterion.where((row) => row.yearId.eq(year.id)).all(),
    db.orm.portal.BoardScorecard.where((row) => and(row.organizationId.eq(org.id), row.yearId.eq(year.id))).all(),
    callProcedure(actorId, "review_people", { p_org: org.id }).catch(() => []),
    db.orm.portal.AnnualReport.where((row) => and(row.organizationId.eq(org.id), row.yearId.eq(year.id))).first(),
    db.orm.portal.AnnualFinal.where((row) => and(row.organizationId.eq(org.id), row.yearId.eq(year.id))).all(),
  ]);
  const rubric: RubricCriterion[] = [...rubricRows]
    .sort((a, b) => String(b.score).localeCompare(String(a.score)) || a.position - b.position)
    .map((k) => ({
      key: k.key,
      score: k.score as RubricCriterion["score"],
      position: k.position,
      title: k.title,
      prompt: k.prompt,
    }));
  const cards: Card[] = cardRows.map((c) => ({
    id: c.id,
    member_id: c.memberId,
    counted: c.counted,
    conflict: c.conflict,
    full_funding: c.fullFunding,
    rationale: c.rationale,
    conditions: c.conditions,
    priorities: c.priorities,
    updated_at: asIso(c.updatedAt)!,
  }));
  const names = Object.fromEntries(((peopleRaw ?? []) as { id: string; display_name: string }[]).map((p) => [p.id, p.display_name]));
  const report = reportRow
    ? {
        locked: reportRow.locked,
        ready_for_board: reportRow.readyForBoard,
        board_feedback: reportRow.boardFeedback,
        funding_percent: reportRow.fundingPercent == null ? null : Number(reportRow.fundingPercent),
        results_updated_at: asIso(reportRow.resultsUpdatedAt),
      }
    : null;
  const finals = [...finalRows]
    .sort((a, b) => b.version - a.version)
    .map((f) => ({
      id: f.id,
      version: f.version,
      status: f.status,
      reason: f.reason,
      pdf_path: f.pdfPath,
      finalized_at: asIso(f.finalizedAt)!,
    }));
  const scoreRows = cards.length
    ? (
        await Promise.all(
          cards.map((c) => db.orm.portal.BoardScore.where((row) => row.scorecardId.eq(c.id)).all()),
        )
      ).flat().map((r) => ({ scorecard_id: r.scorecardId, criterion_key: r.criterionKey, score: r.score }))
    : [];
  const scoresOf = (id: string) => Object.fromEntries(scoreRows.filter((r) => r.scorecard_id === id).map((r) => [r.criterion_key, r.score]));
  const sorted = [...cards].sort((a, b) => Number(b.counted) - Number(a.counted) || (names[a.member_id] ?? "").localeCompare(names[b.member_id] ?? ""));
  const members = sorted.filter((c) => c.counted);
  const admins = sorted.filter((c) => !c.counted);
  const canFinalize = Boolean(year.finalized_on && utahToday() >= year.finalized_on);

  const status = (c: Card) => {
    const m = memberScores(rubric, scoresOf(c.id));
    return c.conflict ? "Conflict (left out)" : m.complete ? (c.counted ? "Complete, counted" : "Complete, not counted") : `${m.left} left (not counted)`;
  };
  const scoreTable = (list: Card[], caption: string) => (
    <div data-ui="table-wrap" className={tableWrapClass}>
      <table className={`${tableClass} ${scoreTableAlignClass} ${scoreTableClass}`} data-ui="table">
        <caption>{caption}</caption>
        <thead>
          <tr>
            <th scope="col">Criterion</th>
            {list === members && <th scope="col">Average</th>}
            {list.map((c) => <th scope="col" key={c.id}>{names[c.member_id] ?? "A member"}</th>)}
          </tr>
        </thead>
        <tbody>
          {rubric.map((k) => (
            <tr key={k.key}>
              <th scope="row">{k.score === "wellness" ? "W" : "I"}{k.position}. {k.title}</th>
              {list === members && <td><strong>{scoreText(results?.criteria?.[k.key])}</strong></td>}
              {list.map((c) => <td key={c.id}>{scoresOf(c.id)[k.key] ?? "–"}</td>)}
            </tr>
          ))}
          {(["wellness", "impact"] as const).map((kind) => (
            <tr key={kind}>
              <th scope="row">{kind === "wellness" ? "Wellness score" : "Impact score"}</th>
              {list === members && <td><strong>{scoreText(results?.[kind])}</strong></td>}
              {list.map((c) => <td key={c.id}>{scoreText(memberScores(rubric, scoresOf(c.id))[kind].average)}</td>)}
            </tr>
          ))}
          <tr>
            <th scope="row">Overall</th>
            {list === members && <td><strong>{scoreText(results?.overall)}</strong></td>}
            {list.map((c) => <td key={c.id}>{scoreText(memberScores(rubric, scoresOf(c.id)).overall)}</td>)}
          </tr>
          <tr>
            <th scope="row">Scorecard</th>
            {list === members && <td>{results?.members_counted ?? 0} counted</td>}
            {list.map((c) => <td key={c.id}>{status(c)}</td>)}
          </tr>
        </tbody>
      </table>
    </div>
  );

  return (
    <>
      <h2>{org.name}, {y}</h2>
      {!report?.locked && <div className={messageClass} role="status" data-ui="message"><p>{org.short_name} has not submitted its {y} report.</p></div>}
      {report?.locked && !report.ready_for_board && <div className={messageClass} role="status" data-ui="message"><p>Not yet marked ready for the Board on Staff review.</p></div>}
      {results && results.members_counted > 0
        ? <ScoreCards wellness={results.wellness} impact={results.impact} overall={results.overall} note={`Average of ${results.members_counted} complete scorecards.`} />
        : <p>No complete, counted scorecards yet.</p>}

      <section data-ui="card" className={cardClass} aria-labelledby="scores-h">
        <h3 id="scores-h">Each member&apos;s scores</h3>
        {members.length === 0 ? <p>No board member has scored {org.short_name} yet.</p> : scoreTable(members, "Board members (counted when complete)")}
        {admins.length > 0 && scoreTable(admins, "Executive Director and administrators (shown for reference, not counted)")}
      </section>

      <section data-ui="card" className={cardClass} aria-labelledby="recs-h">
        <h3 id="recs-h">Recommendations</h3>
        {sorted.length === 0 ? <p>None yet.</p> : (
          <ul className={recsClass}>
            {sorted.map((c) => (
              <li key={c.id}>
                <p><strong>{names[c.member_id] ?? "A member"}</strong>{!c.counted && " (not counted)"}{c.conflict && " (conflict)"}: full funding {c.full_funding === null ? "not answered" : c.full_funding ? "Yes" : "No"}</p>
                {c.rationale && <p className={historyTextClass}><b>Rationale:</b> {c.rationale}</p>}
                {c.conditions && <p className={historyTextClass}><b>Conditions:</b> {c.conditions}</p>}
                {c.priorities && <p className={historyTextClass}><b>Priorities:</b> {c.priorities}</p>}
              </li>
            ))}
          </ul>
        )}
      </section>

      <section data-ui="card" className={cardClass} id="feedback" aria-labelledby="fb-h">
        <h3 id="fb-h">The Board&apos;s feedback and funding</h3>
        <p data-ui="hint" className={hintClass}>Recorded after the board meeting. The portal does not calculate the percentage. The AO sees these on its final report.</p>
        {report ? (
          <form action={saveBoardResults} className={stackFormClass}>
            <input type="hidden" name="org" value={org.id} />
            <input type="hidden" name="year" value={y} />
            <div data-ui="field" className={fieldClass}>
              <label htmlFor="fb-text">Summarized feedback</label>
              <textarea id="fb-text" name="feedback" rows={6} maxLength={6000} defaultValue={report.board_feedback ?? ""} className={textareaClass} />
            </div>
            <div data-ui="field" className={fieldClass}>
              <label htmlFor="fb-pct">Recommended funding percentage</label>
              <input id="fb-pct" name="percent" inputMode="decimal" defaultValue={report.funding_percent ?? ""} className={`${inputClass} ${answerNumberClass}`} />
            </div>
            {report.results_updated_at && <p data-ui="hint" className={hintClass}>Last saved {utahDateTime(report.results_updated_at)}.</p>}
            <SubmitButton label="Save feedback and funding" pendingLabel="Saving…" />
          </form>
        ) : <p>Nothing to record: {org.short_name} has no {y} report.</p>}
      </section>

      <section data-ui="card" className={cardClass} id="final" aria-labelledby="fin-h">
        <h3 id="fin-h">Final report</h3>
        {finals.length > 0 && (
          <ul className={recsClass}>
            {finals.map((f) => (
              <li key={f.id}>
                <Link href={`/annual/final?org=${orgRouteKey(org)}&year=${y}&v=${f.version}`}>Version {f.version}</Link>
                {f.status === "not_submitted" ? " (not submitted)" : ""}, {utahDateTime(f.finalized_at)}{f.reason ? `. Reason: ${endSentence(f.reason)}` : "."}
                {f.pdf_path ? " PDF ready." : (
                  <form action={makeFinalPdf} data-ui="inline-form" className={inlineFormClass}>
                    <input type="hidden" name="final" value={f.id} />
                    <input type="hidden" name="org" value={org.id} />
                    <input type="hidden" name="year" value={y} />
                    <SubmitButton label="Make the PDF" pendingLabel="Making the PDF…" variant="outline" size="sm" />
                  </form>
                )}
              </li>
            ))}
          </ul>
        )}
        {!canFinalize ? (
          <p>{year.finalized_on ? `Reports can be finalized on or after ${dayText(year.finalized_on)}.` : "Set the finalized date on Report years first."}</p>
        ) : (
          <form action={finalizeReport} className={stackFormClass}>
            <input type="hidden" name="org" value={org.id} />
            <input type="hidden" name="year" value={y} />
            {finals.length > 0 ? (
              <div data-ui="field" className={fieldClass}>
                <label htmlFor="fin-reason">Reason for the amendment (version {finals[0].version + 1})</label>
                <input id="fin-reason" name="reason" required maxLength={1000} className={inputClass} />
              </div>
            ) : (
              <p>
                Finalizing freezes {org.short_name}&apos;s report as it stands now, with the Board&apos;s averages, feedback, and funding percentage,
                and makes its PDF.{!report?.locked && " It was not submitted, so it is finalized as Not submitted with whatever was saved."}
              </p>
            )}
            <FinalizeButton label={finals.length > 0 ? "Make an amended version" : `Finalize ${org.short_name}'s report`} />
          </form>
        )}
      </section>
    </>
  );
}

// Finalizing asks once more (a required checkbox) before it runs.
function FinalizeButton({ label }: { label: string }) {
  return (
    <>
      <label data-ui="check" className={checkClass}>
        <input type="checkbox" name="confirm" required className={checkInputClass} /> I have checked the results and want to freeze this version.
      </label>
      <SubmitButton label={label} pendingLabel="Finalizing and making the PDF…" />
    </>
  );
}
