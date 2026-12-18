"use client";

import { useEffect, useRef, useState } from "react";
import { cardClass, checkClass, fieldClass, fieldsetFieldClass, saveStateClass, saveStateProblemClass, textareaClass, checkInputClass, sectionHeadClass, messageClass } from "@mc/portal-core/ui-classes";
import { adviceClass, bandHighClass, bandLowClass, bandMidClass, bandOnClass, bandSplitClass, bandsClass, criterionClass, scoreGroupClass, scoreLeftClass, scorerClass, scorerHighClass, scorerLowClass, scorerMidClass, scoringClass } from "@mc/portal-core/ui-board";
import { answerLockedClass, factorImpactClass, factorWellnessClass, mutedClass } from "@mc/portal-core/ui-annual";
import { buttonVariants } from "@mc/ui";
import { saveBoardCard, saveBoardScore, type CardField, type CardResult } from "@/app/(portal)/board/actions";
import { BANDS, bandIndex, memberScores, REVIEW_PROBLEMS, scoreTone, varietyNote, type RubricCriterion } from "@/lib/annual/review";
import { ScoreCards } from "./ScoreCards";

const BAND_CLASS = [bandLowClass, bandLowClass, bandMidClass, bandSplitClass, bandHighClass];
const SCORE_BUTTON = { low: scorerLowClass, mid: scorerMidClass, high: scorerHighClass };

// Task 4.5: one member's scorecard for one AO. Each score saves when chosen; the recommendation saves as it
// is typed. Nothing here approves anything, and the variety note never blocks saving.

type Card = { conflict: boolean; full_funding: boolean | null; rationale: string | null; conditions: string | null; priorities: string | null; row_version: number };
type SaveState = { state: "saving" | "saved" | "problem"; at?: string; problem?: string; tried?: number | null };
const DEBOUNCE_MS = 1200;
const time = (iso: string) => new Date(iso).toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit", timeZone: "America/Denver" });
const problemText = (p?: string) => REVIEW_PROBLEMS[p ?? "failed"] ?? REVIEW_PROBLEMS.failed;

function Criterion({
  c, value, disabled, save, status,
}: {
  c: RubricCriterion; value: number | null; disabled: boolean; save: (n: number) => void; status?: SaveState;
}) {
  const refs = useRef<(HTMLButtonElement | null)[]>([]);
  const focusAt = value ?? 0;
  const band = bandIndex(value);
  const id = `c-${c.key}`;
  const onKey = (e: React.KeyboardEvent<HTMLButtonElement>, n: number) => {
    const move = e.key === "ArrowRight" || e.key === "ArrowUp" ? 1 : e.key === "ArrowLeft" || e.key === "ArrowDown" ? -1 : e.key === "Home" ? -n : e.key === "End" ? 10 - n : 0;
    if (!move) return;
    e.preventDefault();
    refs.current[Math.max(0, Math.min(10, n + move))]?.focus();
  };
  return (
    <div data-ui="card" className={`${cardClass} ${criterionClass}`} id={id}>
      <div data-ui="section-head" className={sectionHeadClass}>
        <h4 id={`${id}-h`}>{c.position}. {c.title}</h4>
        <span className={c.score === "wellness" ? factorWellnessClass : factorImpactClass}>{c.score === "wellness" ? "Wellness factor" : "Impact factor"}</span>
      </div>
      <p>{c.prompt}</p>
      <div className={bandsClass} aria-hidden="true">
        {BANDS.map((b, i) => <div key={b.from} className={i === band ? `${BAND_CLASS[i]} ${bandOnClass}` : BAND_CLASS[i]}><b>{b.from} to {b.to}</b>{b.text}</div>)}
      </div>
      <div className={scorerClass} role="radiogroup" aria-labelledby={`${id}-h`} aria-describedby={`${id}-state`}>
        {Array.from({ length: 11 }, (_, n) => (
          <button
            key={n}
            ref={(el) => { refs.current[n] = el; }}
            type="button"
            role="radio"
            aria-checked={value === n}
            aria-label={`${n}, ${BANDS[bandIndex(n)].text}`}
            tabIndex={n === focusAt ? 0 : -1}
            className={SCORE_BUTTON[scoreTone(n)]}
            disabled={disabled}
            onKeyDown={(e) => onKey(e, n)}
            onClick={() => save(n)}
          >
            {n}
          </button>
        ))}
      </div>
      <p id={`${id}-state`} data-ui="save-state" className={status?.state === "problem" ? saveStateProblemClass : saveStateClass}>
        {status?.state === "saving" && "Saving…"}
        {status?.state === "saved" && `Your score: ${value}. Saved at ${status.at ? time(status.at) : ""}.`}
        {status?.state === "problem" && problemText(status.problem)}
        {!status && (value === null ? "Not scored yet" : `Your score: ${value}. Saved.`)}
      </p>
      {status?.state === "problem" && status.tried !== null && status.tried !== undefined && (
        <button type="button" className={buttonVariants({ variant: "outline", size: "sm" })} onClick={() => save(status.tried as number)}>Retry</button>
      )}
    </div>
  );
}

function RecText({
  field, label, initial, disabled, saveCard,
}: {
  field: CardField; label: string; initial: string; disabled: boolean;
  saveCard: (field: CardField, value: string | null) => Promise<CardResult>;
}) {
  const [text, setText] = useState(initial);
  const [baseText, setBaseText] = useState(initial);
  const [st, setSt] = useState<SaveState | null>(null);
  const base = useRef(initial);
  const latest = useRef(text);
  useEffect(() => {
    latest.current = text;
  });
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  const saveRef = useRef<() => Promise<void>>(async () => {});
  useEffect(() => () => clearTimeout(timer.current), []);
  const save = async () => {
    clearTimeout(timer.current);
    const sent = latest.current;
    if (sent.trim() === base.current.trim()) return;
    setSt({ state: "saving" });
    const r = await saveCard(field, sent);
    if (r.status === "saved") {
      base.current = sent;
      setBaseText(sent);
      setSt(latest.current === sent ? { state: "saved", at: r.updated_at } : null);
      if (latest.current !== sent) timer.current = setTimeout(() => void saveRef.current(), DEBOUNCE_MS);
    } else setSt({ state: "problem", problem: r.problem });
  };
  useEffect(() => {
    saveRef.current = save;
  });
  const id = `rec-${field}`;
  return (
    <div data-ui="field" className={fieldClass}>
      <label htmlFor={id}>{label}</label>
      {disabled ? (
        <div className={answerLockedClass} id={id}>{text || <span className={mutedClass}>Nothing written</span>}</div>
      ) : (
        <textarea
          id={id}
          rows={4}
          value={text}
          maxLength={3200}
          aria-describedby={`${id}-state`}
          onChange={(e) => { setText(e.target.value); setSt(null); clearTimeout(timer.current); timer.current = setTimeout(() => void saveRef.current(), DEBOUNCE_MS); }}
          onBlur={() => void saveRef.current()} className={textareaClass} />
      )}
      {!disabled && (
        <p id={`${id}-state`} data-ui="save-state" className={st?.state === "problem" ? saveStateProblemClass : saveStateClass}>
          {!st && (text.trim() !== baseText.trim() ? "Not saved yet" : "Saves on its own as you type.")}
          {st?.state === "saving" && "Saving…"}
          {st?.state === "saved" && st.at && `Saved at ${time(st.at)}`}
          {st?.state === "problem" && problemText(st.problem)}
        </p>
      )}
      {st?.state === "problem" && <button type="button" className={buttonVariants({ variant: "outline", size: "sm" })} onClick={() => void saveRef.current()}>Retry</button>}
    </div>
  );
}

export function ScoringPanel({
  org, year, orgName, rubric, initialScores, card, readOnly, readOnlyReason, counted = true,
}: {
  org: string; year: number; orgName: string; rubric: RubricCriterion[];
  initialScores: Record<string, number>;
  card: Card | null;
  readOnly: boolean;
  readOnlyReason?: string;
  // Administrators (the Executive Director) score, but their scores are shown apart and never counted.
  counted?: boolean;
}) {
  const [scores, setScores] = useState<Record<string, number | null>>(initialScores);
  const [status, setStatus] = useState<Record<string, SaveState>>({});
  const [conflict, setConflict] = useState(card?.conflict ?? false);
  const [funding, setFunding] = useState<boolean | null>(card?.full_funding ?? null);
  const [cardState, setCardState] = useState<SaveState | null>(null);
  const [fundState, setFundState] = useState<SaveState | null>(null);
  const [announce, setAnnounce] = useState("");
  // Recommendation saves go one at a time, each naming the version it changes.
  const version = useRef<number>(card?.row_version ?? 1);
  const chain = useRef<Promise<unknown>>(Promise.resolve());
  const saveCard = (field: CardField, value: string | null): Promise<CardResult> => {
    const run = chain.current.then(async () => {
      let r: CardResult;
      try {
        r = await saveBoardCard({ org, year, field, value, expected: version.current });
      } catch {
        r = { status: "problem", problem: "failed" };
      }
      if (r.status === "saved") version.current = r.row_version;
      return r;
    });
    chain.current = run.catch(() => undefined);
    return run;
  };

  const saveScore = async (key: string, n: number) => {
    if (readOnly || conflict) return;
    const before = scores[key] ?? null;
    setScores((s) => ({ ...s, [key]: n }));
    setStatus((s) => ({ ...s, [key]: { state: "saving" } }));
    let r;
    try {
      r = await saveBoardScore({ org, year, key, score: n });
    } catch {
      r = { status: "problem" as const, problem: "failed" };
    }
    if (r.status === "saved") {
      setStatus((s) => ({ ...s, [key]: { state: "saved", at: r.updated_at } }));
      setAnnounce(`Score ${n} saved.`);
    } else {
      setScores((s) => ({ ...s, [key]: before }));
      setStatus((s) => ({ ...s, [key]: { state: "problem", problem: r.problem, tried: n } }));
      setAnnounce("Score not saved.");
    }
  };

  const mine = memberScores(rubric, scores);
  const locked = readOnly || conflict;
  const group = (kind: "wellness" | "impact") => {
    const list = rubric.filter((k) => k.score === kind);
    const note = varietyNote(rubric, scores, kind);
    return (
      <section className={scoreGroupClass} aria-labelledby={`g-${kind}`}>
        <h3 id={`g-${kind}`}>{kind === "wellness" ? "Wellness" : "Impact"} ({kind === "wellness" ? "40%" : "60%"} of the overall score)</h3>
        {list.map((c) => (
          <Criterion key={c.key} c={c} value={scores[c.key] ?? null} disabled={locked} status={status[c.key]} save={(n) => void saveScore(c.key, n)} />
        ))}
        {note && !conflict && (
          <div className={adviceClass} role="status">
            <b>A check on variety.</b> {note} Scores are most useful when each criterion is judged on its own. You can keep them as they are.
          </div>
        )}
      </section>
    );
  };

  return (
    <div className={scoringClass} aria-labelledby="scoring-h">
      <p className="sr-only" role="status" aria-live="polite">{announce}</p>
      <h2 id="scoring-h">Your scores for {orgName}</h2>
      {readOnlyReason && <div className={messageClass} role="status" data-ui="message"><p>{readOnlyReason}</p></div>}
      <ScoreCards wellness={mine.wellness.average} impact={mine.impact.average} overall={mine.overall} />
      <p className={scoreLeftClass} role="status">
        {conflict ? "You marked a conflict, so your scorecard for this organization is left out of the results."
          : mine.complete ? counted ? `All ${rubric.length} criteria are scored. Your scores count in the Board's averages.` : `All ${rubric.length} criteria are scored. As an administrator, your scores are shown apart for reference and not counted in the averages.`
          : `${mine.left} of ${rubric.length} criteria left to score. Your scores count only when all ${rubric.length} are scored.`}
      </p>
      <div data-ui="field" className={fieldClass + " check-field"}>
        <label data-ui="check" className={checkClass}>
          <input
            type="checkbox"
            checked={conflict}
            disabled={readOnly}
            onChange={async (e) => {
              const v = e.target.checked;
              setConflict(v);
              setCardState({ state: "saving" });
              const r = await saveCard("conflict", v ? "true" : "false");
              if (r.status === "saved") setCardState({ state: "saved", at: r.updated_at });
              else { setConflict(!v); setCardState({ state: "problem", problem: r.problem }); }
            }} className={checkInputClass} />
          I have a conflict of interest with this organization (skip scoring it)
        </label>
        {cardState && (
          <p data-ui="save-state" className={cardState.state === "problem" ? saveStateProblemClass : saveStateClass}>
            {cardState.state === "saving" ? "Saving…" : cardState.state === "saved" ? `Saved at ${cardState.at ? time(cardState.at) : ""}` : problemText(cardState.problem)}
          </p>
        )}
      </div>
      {group("wellness")}
      {group("impact")}
      <section data-ui="card" className={`${cardClass} ${scoreGroupClass}`} aria-labelledby="rec-h">
        <h3 id="rec-h">Your funding recommendation</h3>
        <fieldset data-ui="field" className={fieldsetFieldClass}>
          <legend>Do you recommend full funding as requested?</legend>
          {([true, false] as const).map((v) => (
            <label key={String(v)} data-ui="check" className={checkClass}>
              <input
                type="radio"
                name="full_funding"
                checked={funding === v}
                disabled={readOnly}
                onChange={async () => {
                  const before = funding;
                  setFunding(v);
                  setFundState({ state: "saving" });
                  const r = await saveCard("full_funding", v ? "true" : "false");
                  if (r.status === "saved") setFundState({ state: "saved", at: r.updated_at });
                  else { setFunding(before); setFundState({ state: "problem", problem: r.problem }); }
                }} className={checkInputClass} />
              {v ? "Yes" : "No"}
            </label>
          ))}
          {fundState && (
            <p data-ui="save-state" className={fundState.state === "problem" ? saveStateProblemClass : saveStateClass} role="status">
              {fundState.state === "saving" ? "Saving…" : fundState.state === "saved" ? `Saved at ${fundState.at ? time(fundState.at) : ""}` : problemText(fundState.problem)}
            </p>
          )}
        </fieldset>
        <RecText field="rationale" label="Rationale" initial={card?.rationale ?? ""} disabled={readOnly} saveCard={saveCard} />
        <RecText field="conditions" label="Conditions or expectations" initial={card?.conditions ?? ""} disabled={readOnly} saveCard={saveCard} />
        <RecText field="priorities" label="Priorities" initial={card?.priorities ?? ""} disabled={readOnly} saveCard={saveCard} />
      </section>
    </div>
  );
}
