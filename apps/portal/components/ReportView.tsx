import { Badge } from "@mc/portal-core/components/Notice";
import { cardClass, hintClass, tableWrapClass } from "@mc/portal-core/ui-classes";
import { BUDGET_ANSWER, BUDGET_PROMPT, CAPACITY_CHOICES, fillPrompt, photoCredit, SECTIONS, utahDate, utahDateTime, volunteersText } from "@mc/portal-core/annual/format";
import { ScoreCards } from "./ScoreCards";
import { RichText } from "@mc/portal-core/components/RichText";
import { ProfileView } from "./ProfileView";
import type { ReportData, SnapAnswer, SnapQuestion } from "@/lib/annual/report-data";

// Tasks 4.5 and 4.6: a report drawn read only, in the approved design, from the one report shape (a
// finalized snapshot or live data for the board screen). Comments come in through `extra`.

const Factors = ({ list }: { list: readonly string[] }) => (
  <>
    {list.includes("wellness") && <span className="factor wellness">Wellness factor</span>}
    {list.includes("impact") && <span className="factor impact">Impact factor</span>}
  </>
);

export function answerText(q: SnapQuestion, a: SnapAnswer | undefined, venues: ReportData["venues"]): string[] {
  if (!a) return [];
  if (q.answer_type === "number") return a.number === null || a.number === undefined ? [] : [Number(a.number).toLocaleString("en-US")];
  if (q.answer_type === "entries") return Array.isArray(a.list) ? (a.list as string[]).filter(Boolean) : [];
  if (q.answer_type === "venue_capacity") {
    const v = a.list && !Array.isArray(a.list) ? (a.list as Record<string, string>) : {};
    return venues.filter((x) => v[x.id]).map((x) => `${x.name}: ${CAPACITY_CHOICES.find((c) => c.value === v[x.id])?.label ?? v[x.id]}`);
  }
  return a.text ? [a.text] : [];
}

export function ReportView({
  data,
  photoUrls,
  extra,
  banner,
  showBoard = false,
  docUrls,
}: {
  data: ReportData;
  photoUrls: Record<string, string>;
  // Read-only staff comments (board screen) for a section, or a question within it.
  extra?: (section: string, question: string | null) => React.ReactNode;
  banner?: React.ReactNode;
  showBoard?: boolean;
  // Step 13: signed links for the Organization documents (board screen only); otherwise names only.
  docUrls?: Record<string, string>;
}) {
  const y = data.year;
  const title = (k: string) => SECTIONS.find((x) => x.key === k)?.title ?? k;
  const n = data.numbers;
  const t = data.tracking;
  const fact = (v: number | null | undefined, word: string) => (v === null || v === undefined ? "Not entered" : `${Number(v).toLocaleString("en-US")}${word}`);
  const head = (key: string, factors: readonly string[]) => {
    const s = data.sections[key];
    return (
      <>
        <div className="section-head">
          <h3>{title(key)}</h3>
          <Factors list={factors} />
          {key !== "agreement" && <Badge tone={s?.approved ? "good" : "muted"}>{s?.approved ? "Approved" : "Not approved"}</Badge>}
        </div>
        {extra?.(key, null)}
      </>
    );
  };
  const question = (q: SnapQuestion) => {
    const a = data.answers[q.key];
    const lines = answerText(q, a, data.venues);
    return (
      <div key={q.key} className="q" id={`q-${q.key}`}>
        {q.title && <h4>{q.label ? `${q.label}. ` : ""}{fillPrompt(q.title, y)}</h4>}
        <p>{fillPrompt(q.prompt, y)}{!q.required && <span data-ui="hint" className={hintClass}> (optional)</span>}</p>
        {q.factors.length > 0 && <p className="meta"><Factors list={q.factors} /></p>}
        {lines.length === 0 ? (
          <div className="answer-locked"><span className="muted">No answer</span></div>
        ) : q.answer_type === "text" && a?.doc ? (
          <div className="answer-locked"><RichText doc={a.doc} text={a.text} /></div>
        ) : lines.map((l, i) => <div key={i} className="answer-locked">{l}</div>)}
        {extra?.(q.section, q.key)}
      </div>
    );
  };
  const complianceBy = data.compliance.reduce<Record<string, { item: string; state: string }[]>>((acc, c) => {
    (acc[c.name] ??= []).push({ item: c.item, state: c.state });
    return acc;
  }, {});
  const r = data.report;
  const board = data.board;

  return (
    <div className="report-view">
      <section className="cover" aria-labelledby="rv-cover-h">
        <div className="cover-art">
          { }
          <img src="/brand/caswj_text_white_transparent.svg" alt="Cultural Arts Society of West Jordan" />
        </div>
        <div className="inner">
          <p className="kicker">Annual report</p>
          <h2 id="rv-cover-h">{y} Annual Report</h2>
          <p className="org">{data.organization.name}</p>
          <div className="due">
            <span>Deadline <strong>{data.dates?.deadline_at ? utahDateTime(data.dates.deadline_at) : "not set"}</strong></span>
            <span>{r?.locked && r.submitted_at ? <>Submitted <strong>{utahDateTime(r.submitted_at)}</strong></> : "Not submitted"}</span>
          </div>
        </div>
      </section>
      {banner}

      {data.profile !== undefined && (
        <section data-ui="card" className={`${cardClass} report-section`} id="v-organization" aria-label={title("organization")}>
          {head("organization", [])}
          <ProfileView profile={data.profile} docUrls={docUrls} />
        </section>
      )}

      <section data-ui="card" className={`${cardClass} report-section`} id="v-data_tracking" aria-label={title("data_tracking")}>
        {head("data_tracking", ["wellness"])}
        {t ? (
          <ul className="tracking">
            <li><strong>Volunteer hours:</strong> Logged in Voluntime{n?.volunteer_hours !== null && n?.volunteer_hours !== undefined ? ` (${fact(n.volunteer_hours, " hours")}${n.volunteers ? `, ${volunteersText(n.volunteers)}` : ""})` : ""}.</li>
            <li><strong>Event attendance:</strong> {t.events_with_attendance} of {t.events} events have attendance entered{n?.attendance !== null && n?.attendance !== undefined ? ` (${fact(n.attendance, "")} attendance)` : ""}.</li>
            <li><strong>Committee roles</strong> as of January 31, {y + 1}: {t.committee_roles} positions recorded.</li>
            <li><strong>Event locations:</strong> {t.events_with_location} of {t.events} events have a venue.</li>
            <li><strong>{y + 1} events:</strong> {t.next_year_events} entered.</li>
          </ul>
        ) : <p data-ui="hint" className={hintClass}>Not available.</p>}
      </section>

      <section data-ui="card" className={`${cardClass} report-section`} id="v-compliance" aria-label={title("compliance")}>
        {head("compliance", ["wellness"])}
        {data.compliance.length === 0 ? <p>No key volunteers or committee members listed.</p> : (
          <div data-ui="table-wrap" className={tableWrapClass}>
            <table className="table">
              <thead><tr><th scope="col">Person</th><th scope="col">Items</th></tr></thead>
              <tbody>
                {Object.entries(complianceBy).map(([name, items]) => (
                  <tr key={name}><td>{name}</td><td>{items.map((i) => `${i.item}: ${i.state === "done" ? "done" : i.state === "due" ? "due" : i.state === "late" ? "late" : "not done"}`).join("; ")}</td></tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {(["reflection", "financial_compliance", "financial_planning"] as const).map((key) => (
        <section key={key} data-ui="card" className={`${cardClass} report-section`} id={`v-${key}`} aria-label={title(key)}>
          {head(key, SECTIONS.find((x) => x.key === key)!.factors)}
          {key === "financial_planning" && (
            <div className="q">
              <h4>1. Budget Completion Status</h4>
              <p>{BUDGET_PROMPT(y)}</p>
              <div className="answer-locked">{BUDGET_ANSWER}</div>
            </div>
          )}
          {data.questions.filter((q) => q.section === key).map(question)}
        </section>
      ))}

      <section data-ui="card" className={`${cardClass} report-section`} id="v-photos" aria-label={title("photos")}>
        {head("photos", [])}
        {data.photos.length === 0 ? <p>No photos.</p> : (
          <ul className="photos">
            {data.photos.map((p) => (
              <li key={p.path} className="photo">
                <div className="ph">
                  {photoUrls[p.path] && p.type !== "image/heic" ? (
                     
                    <img src={photoUrls[p.path]} alt={p.caption ?? `Photo from ${data.organization.short_name}`} />
                  ) : <span data-ui="hint" className={hintClass}>{p.type === "image/heic" ? "HEIC photo (no preview)" : "Photo not available"}</span>}
                </div>
                <div className="photo-meta"><p>{photoCredit(p.photographer)}</p>{p.caption && <p>{p.caption}</p>}</div>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section data-ui="card" className={`${cardClass} report-section`} id="v-agreement" aria-labelledby="v-agree-h">
        <div className="section-head"><h3 id="v-agree-h">Final agreement and acknowledgment</h3></div>
        {extra?.("agreement", null)}
        <dl className="ack">
          <div><dt>Authorized representative</dt><dd>{r?.locked ? r.ack_name : "Not submitted"}</dd></div>
          <div><dt>Role or title</dt><dd>{r?.locked ? r.ack_role : ""}</dd></div>
          <div><dt>Date</dt><dd>{r?.locked && r.ack_date ? utahDate(`${r.ack_date}T12:00:00Z`) : ""}</dd></div>
        </dl>
      </section>

      {showBoard && board && (
        <section data-ui="card" className={`${cardClass} report-section`} id="v-board" aria-labelledby="v-board-h">
          <div className="section-head"><h3 id="v-board-h">The Board&apos;s results</h3></div>
          {board.results && board.results.members_counted > 0 ? (
            <ScoreCards wellness={board.results.wellness} impact={board.results.impact} overall={board.results.overall}
              note={`Average of ${board.results.members_counted} board ${board.results.members_counted === 1 ? "member" : "members"}.`} />
          ) : <p>No complete board scorecards.</p>}
          <h4>Summarized feedback</h4>
          <p className="history-text">{board.feedback ?? "None recorded."}</p>
          <p><strong>Recommended funding:</strong> {board.funding_percent === null || board.funding_percent === undefined ? "Not recorded" : `${Number(board.funding_percent)}%`}</p>
        </section>
      )}
    </div>
  );
}
