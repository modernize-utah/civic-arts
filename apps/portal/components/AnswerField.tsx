"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { checkClass, fieldClass, fieldsetFieldClass, fieldProblemClass, hintClass, saveStateClass, saveStateProblemClass, inputClass, textareaClass, checkInputClass, historyClass, rteClass, rteToolbarClass, rteBodyClass, rteLabelClass, reportChoiceClass, reportExtraClass, detailsSummaryClass } from "@mc/portal-core/ui-classes";
import { answerEntriesClass, answerFieldClass, answerLockedClass, answerVenuesClass, historyTextClass, mutedClass } from "@mc/portal-core/ui-annual";
import { answerNumberClass } from "@mc/portal-core/ui-misc";
import { buttonVariants } from "@mc/ui";
import dynamic from "next/dynamic";
import { useRouter } from "next/navigation";
import { RichText } from "@mc/portal-core/components/RichText";
import { cleanDoc, docToText, textToDoc, wordCount, type RichDoc } from "@mc/portal-core/annual/rich-text";
import { saveCheckinAnswer, type AnswerResult } from "@/app/(portal)/checkins/actions";
import { saveAnnualAnswer } from "@/app/(portal)/annual/actions";
import { saveProfileAnswer } from "@/app/(portal)/organizations/actions";
import {
  ANSWER_LIMIT,
  ANSWER_PROBLEMS,
  CAPACITY_CHOICES,
  formKey,
  parseAnswer,
  toForm,
  type AnswerForm,
  type AnswerType,
  type AnswerValue,
} from "@mc/portal-core/annual/format";

// Tasks 4.1 and 4.2: one written answer that saves itself, exactly like Task 2.3's numbers. It saves a moment
// after typing stops and when the person leaves the box; typing not yet confirmed stays in this browser
// (cleared on sign-out); a save names the version it changes, and if someone else saved first the person
// chooses "Keep theirs" or "Use mine". Saving never submits.

type Saved = { value: AnswerValue | null; row_version: number; at: string | null; by: string | null };
export type AnswerHistory = { row_version: number; value: AnswerValue; by: string; at: string };
type Status = "idle" | "typing" | "saving" | "saved" | "invalid" | "problem" | "conflict";
type Theirs = Extract<AnswerResult, { status: "conflict" }>["theirs"];

const DEBOUNCE_MS = 1200;
// FLD-15 editor (Tiptap) in its own bundle, loaded only where an answer can be edited (Step 12, A.13).
const RichTextEditor = dynamic(() => import("@mc/portal-core/components/RichTextEditor"), {
  ssr: false,
  loading: () => <div className={rteClass} aria-hidden="true"><div className={rteToolbarClass} /><div className={`rte-body ${rteBodyClass}`}><span className="inline-block h-4 w-3/5 animate-pulse rounded-md bg-muted" /></div></div>,
});
const time = (iso: string) => new Date(iso).toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit", timeZone: "America/Denver" });
const dateTime = (iso: string) =>
  new Date(iso).toLocaleString("en-US", { month: "short", day: "numeric", year: "numeric", hour: "numeric", minute: "2-digit", timeZone: "America/Denver" });

type Draft = { form: AnswerForm; expected: number };
function readDrafts(key: string): Record<string, Draft> {
  try {
    const raw = window.localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as Record<string, Draft>) : {};
  } catch {
    return {};
  }
}
function writeDraft(key: string, field: string, d: Draft | null) {
  try {
    const all = readDrafts(key);
    if (d) all[field] = d;
    else delete all[field];
    if (Object.keys(all).length === 0) window.localStorage.removeItem(key);
    else window.localStorage.setItem(key, JSON.stringify(all));
  } catch {
    // Storage blocked (private window): autosave still works; only recovery is lost.
  }
}

export function valueSummary(type: AnswerType, v: AnswerValue | null | undefined, venueNames: Record<string, string> = {}): string {
  if (!v) return "No answer";
  if (type === "number") return v.number === null || v.number === undefined ? "No answer" : Number(v.number).toLocaleString("en-US");
  if (type === "entries") return v.entries && v.entries.length ? v.entries.join(" / ") : "No answer";
  if (type === "venue_capacity") {
    const e = Object.entries(v.venues ?? {});
    if (!e.length) return "No answer";
    return e.map(([id, c]) => `${venueNames[id] ?? "A venue"}: ${CAPACITY_CHOICES.find((x) => x.value === c)?.label ?? c}`).join("; ");
  }
  return v.text || "No answer";
}

export function AnswerField({
  kind,
  org,
  year,
  month = 0,
  qkey,
  type = "text",
  maxEntries = 3,
  label,
  prompt,
  hint,
  venues = [],
  saved,
  history: initialHistory,
  locked,
  personName,
  storeKey,
}: {
  // Step 13: "profile" is an Organization profile answer (year is not used).
  kind: "checkin" | "annual" | "profile";
  org: string;
  year: number;
  month?: number;
  qkey: string;
  type?: AnswerType;
  maxEntries?: number;
  label: string;
  prompt?: string;
  hint?: string;
  venues?: { id: string; name: string; capacity: number | null }[];
  saved: Saved;
  history: AnswerHistory[];
  locked: boolean;
  personName: string;
  storeKey: string;
}) {
  const id = `a-${qkey}`;
  const venueNames = Object.fromEntries(venues.map((v) => [v.id, v.name]));
  const baseForm = toForm(type, saved.value, maxEntries);
  const [form, setForm] = useState<AnswerForm>(baseForm);
  const [base, setBase] = useState(formKey(type, baseForm));
  const [expected, setExpected] = useState(saved.row_version);
  const [status, setStatus] = useState<Status>("idle");
  const [problem, setProblem] = useState<string>();
  const [savedAt, setSavedAt] = useState(saved.at);
  const [savedBy, setSavedBy] = useState(saved.by);
  const [theirs, setTheirs] = useState<Theirs>(null);
  const [history, setHistory] = useState(initialHistory);
  const [restored, setRestored] = useState(false);
  const [announce, setAnnounce] = useState("");

  const ref = useRef({ form, base, expected, status });
  useEffect(() => {
    ref.current = { form, base, expected, status };
  });
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  const inFlight = useRef(false);
  const again = useRef(false);
  const dirty = () => formKey(type, ref.current.form) !== ref.current.base;
  const saveRef = useRef<() => Promise<void>>(async () => {});

  const save = useCallback(async () => {
    clearTimeout(timer.current);
    if (locked || ref.current.status === "conflict") return;
    if (!dirty()) {
      if (ref.current.status === "typing" || ref.current.status === "invalid") setStatus(savedAt ? "saved" : "idle");
      return;
    }
    const parsed = parseAnswer(type, ref.current.form, maxEntries);
    if (!parsed.ok) {
      setStatus("invalid");
      setProblem(parsed.problem);
      return;
    }
    if (inFlight.current) {
      again.current = true;
      return;
    }
    inFlight.current = true;
    const sentKey = formKey(type, ref.current.form);
    setStatus("saving");
    setProblem(undefined);
    let result: AnswerResult;
    try {
      result = kind === "checkin"
        ? await saveCheckinAnswer({ org, year, month, key: qkey, value: parsed.value, expected: ref.current.expected })
        : kind === "profile"
          ? await saveProfileAnswer({ org, key: qkey, value: parsed.value, expected: ref.current.expected })
          : await saveAnnualAnswer({ org, year, key: qkey, value: parsed.value, expected: ref.current.expected });
    } catch {
      result = { status: "problem", problem: "failed" };
    }
    inFlight.current = false;
    if (result.status === "saved") {
      const newBase = formKey(type, toForm(type, result.value, maxEntries));
      const changedSince = formKey(type, ref.current.form) !== sentKey;
      ref.current.base = newBase;
      ref.current.expected = result.row_version;
      setBase(newBase);
      setExpected(result.row_version);
      setSavedAt(result.updated_at);
      setSavedBy(personName);
      setHistory((h) => [{ row_version: result.row_version, value: result.value, by: personName, at: result.updated_at }, ...h]);
      setStatus(changedSince ? "typing" : "saved");
      writeDraft(storeKey, qkey, changedSince ? { form: ref.current.form, expected: result.row_version } : null);
      if (!changedSince) setAnnounce(`${label}: saved at ${time(result.updated_at)}.`);
    } else if (result.status === "conflict") {
      setTheirs(result.theirs);
      setStatus("conflict");
      setAnnounce(`${label}: not saved. Someone else changed it first.`);
    } else {
      setStatus("problem");
      setProblem(ANSWER_PROBLEMS[result.problem] ?? ANSWER_PROBLEMS.failed);
      setAnnounce(`${label}: not saved.`);
    }
    if (again.current) {
      again.current = false;
      if (result.status === "saved") void saveRef.current();
    } else if (result.status === "saved" && dirty()) {
      timer.current = setTimeout(() => void saveRef.current(), DEBOUNCE_MS);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [kind, label, locked, maxEntries, month, org, personName, qkey, savedAt, storeKey, type, year]);

  useEffect(() => {
    saveRef.current = save;
  }, [save]);

  const change = (next: AnswerForm, debounce = true) => {
    ref.current.form = next;
    setForm(next);
    if (ref.current.status !== "conflict" && ref.current.status !== "saving") setStatus("typing");
    writeDraft(storeKey, qkey, formKey(type, next) !== ref.current.base ? { form: next, expected: ref.current.expected } : null);
    clearTimeout(timer.current);
    if (debounce) timer.current = setTimeout(() => void saveRef.current(), DEBOUNCE_MS);
    else void saveRef.current();
  };

  // Restore typing from an earlier visit that the server never confirmed, then save it.
  useEffect(() => {
    if (locked) return;
    const d = readDrafts(storeKey)[qkey];
    if (!d) return;
    // Typing kept before rich text has no document: it comes back as paragraphs.
    if (type === "text" && !d.form.doc) d.form = { ...d.form, doc: textToDoc(d.form.text) };
    ref.current.form = d.form;
    ref.current.expected = d.expected;
    // restore unsaved draft from local storage on mount
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setForm(d.form);
    setExpected(d.expected);
    setStatus("typing");
    setRestored(true);
    void saveRef.current();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [storeKey, qkey]);

  const key = useMemo(() => formKey(type, form), [type, form]);
  const unsaved = key !== base || status === "saving" || status === "conflict";
  // Tell the submit step whether this answer is filled in (what is saved, not what is being typed).
  // Step 18 (problem 1): on the annual report the section's Approve label ("1 required answer missing") comes
  // from the server, so when a saved answer turns filled or empty the page is fetched again. Typing is kept.
  const router = useRouter();
  const lastFilled = useRef<boolean | null>(null);
  const refreshTimer = useRef<ReturnType<typeof setTimeout>>(undefined);
  useEffect(() => () => clearTimeout(refreshTimer.current), []);
  useEffect(() => {
    const filled = base !== "" && base !== "[]";
    window.dispatchEvent(new CustomEvent("answer-filled", { detail: { key: qkey, filled } }));
    const flipped = kind === "annual" && lastFilled.current !== null && lastFilled.current !== filled;
    lastFilled.current = filled;
    if (!flipped) return;
    // After the save's own request has settled (a refresh started inside it is cancelled). Kept even if another
    // save follows quickly; cleared only when the answer box goes away.
    clearTimeout(refreshTimer.current);
    refreshTimer.current = setTimeout(() => router.refresh(), 500);
  }, [base, qkey, kind, router]);
  useEffect(() => {
    window.dispatchEvent(new CustomEvent("report-unsaved", { detail: { source: `${storeKey}:${qkey}`, n: unsaved ? 1 : 0 } }));
    if (!unsaved) return;
    const warn = (e: BeforeUnloadEvent) => {
      e.preventDefault();
      e.returnValue = "";
    };
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [unsaved, storeKey, qkey]);
  useEffect(() => () => clearTimeout(timer.current), []);

  const bad = status === "invalid" || status === "problem" || status === "conflict";
  // The plain text the database will keep: the 3,000 limit and the word count use it (FLD-15 A.9, B.4).
  const plain = useMemo(() => (type === "text" ? docToText(cleanDoc(form.doc ?? null)) : ""), [type, form.doc]);
  const statusId = `${id}-status`;

  return (
    <div className={answerFieldClass}>
      <p className="sr-only" role="status" aria-live="polite">{announce}</p>
      {restored && <p data-ui="hint" className={hintClass}>Restored typing you had not saved. It is being saved now.</p>}
      {type === "text" && (
        <>
          <span id={`${id}-label`} className={prompt ? "sr-only" : rteLabelClass}>{label}</span>
          {locked ? (
            <div className={answerLockedClass} id={id} role="group" aria-labelledby={`${id}-label`}>
              {form.doc || form.text ? <RichText doc={form.doc} text={form.text} /> : <span className={mutedClass}>No answer</span>}
            </div>
          ) : (
            <RichTextEditor
              id={id}
              labelId={`${id}-label`}
              describedBy={`${statusId}${hint ? ` ${id}-hint` : ""}`}
              invalid={bad}
              value={form.doc ?? null}
              words={wordCount(plain)}
              onChange={(doc: RichDoc) => change({ ...form, doc })}
              onBlur={() => void save()}
            />
          )}
          {!locked && plain.length > ANSWER_LIMIT - 300 && (
            <p data-ui="hint" className={plain.length > ANSWER_LIMIT ? `${hintClass} ${fieldProblemClass}` : hintClass}>
              {plain.length.toLocaleString("en-US")} of {ANSWER_LIMIT.toLocaleString("en-US")} characters
            </p>
          )}
        </>
      )}
      {type === "number" && (
        <>
          <label htmlFor={id} className={prompt ? "sr-only" : undefined}>{label}</label>
          {locked ? (
            <p className={answerLockedClass} id={id}>{form.text || <span className={mutedClass}>No answer</span>}</p>
          ) : (
            <input
              id={id}
              className={`${inputClass} ${answerNumberClass}`}
              inputMode="numeric"
              autoComplete="off"
              value={form.text}
              aria-describedby={statusId}
              aria-invalid={bad || undefined}
              onChange={(e) => change({ ...form, text: e.target.value })}
              onBlur={() => void save()}
            />
          )}
        </>
      )}
      {type === "entries" && (
        <fieldset className={answerEntriesClass}>
          <legend className="sr-only">{label}</legend>
          {form.entries.map((e, i) => (
            <div key={i} data-ui="field" className={fieldClass}>
              <label htmlFor={`${id}-${i}`}>{i === 0 ? "First" : i === 1 ? "Second (optional)" : i === 2 ? "Third (optional)" : `Entry ${i + 1} (optional)`}</label>
              {locked ? (
                <div className={answerLockedClass} id={`${id}-${i}`}>{e || <span className={mutedClass}>No answer</span>}</div>
              ) : (
                <textarea
                  id={`${id}-${i}`}
                  rows={3}
                  value={e}
                  aria-describedby={statusId}
                  onChange={(ev) => {
                    const entries = [...form.entries];
                    entries[i] = ev.target.value;
                    change({ ...form, entries });
                  }}
                  onBlur={() => void save()} className={textareaClass} />
              )}
            </div>
          ))}
        </fieldset>
      )}
      {type === "venue_capacity" && (
        venues.length === 0 ? (
          <p data-ui="hint" className={hintClass}>No venues are listed on this year&apos;s events yet. Add each event&apos;s venue on Reporting, and the venues appear here.</p>
        ) : (
          <div className={answerVenuesClass}>
            {venues.map((v) => (
              <fieldset key={v.id} data-ui="field" className={fieldsetFieldClass}>
                <legend>
                  {v.name}
                  <span data-ui="hint" className={hintClass}> {v.capacity ? `Capacity ${v.capacity.toLocaleString("en-US")}` : "Capacity not entered"}</span>
                </legend>
                {CAPACITY_CHOICES.map((c) => (
                  <label key={c.value} data-ui="check" className={checkClass}>
                    <input
                      type="radio"
                      name={`${id}-${v.id}`}
                      value={c.value}
                      disabled={locked}
                      checked={form.venues[v.id] === c.value}
                      onChange={() => change({ ...form, venues: { ...form.venues, [v.id]: c.value } }, false)} className={checkInputClass} />
                    {c.label}
                  </label>
                ))}
              </fieldset>
            ))}
          </div>
        )
      )}
      {hint && <p data-ui="hint" className={hintClass} id={`${id}-hint`}>{hint}</p>}
      {!locked && (
        <p id={statusId} data-ui="save-state" className={bad ? saveStateProblemClass : saveStateClass}>
          {status === "saving" && "Saving…"}
          {status === "typing" && "Not saved yet"}
          {status === "saved" && savedAt && `Saved at ${time(savedAt)}`}
          {status === "idle" && (savedAt ? `Saved ${dateTime(savedAt)}${savedBy ? ` by ${savedBy}` : ""}` : "No answer yet")}
          {status === "invalid" && `Not saved. ${problem}`}
          {status === "problem" && problem}
          {status === "conflict" &&
            (theirs
              ? `Not saved. Changed by ${theirs.by} at ${dateTime(theirs.at)} to: ${valueSummary(type, theirs.value, venueNames)}`
              : "Not saved. Someone else changed this answer first.")}
        </p>
      )}
      {locked && savedAt && <p data-ui="save-state" className={saveStateClass}>Saved {dateTime(savedAt)}{savedBy ? ` by ${savedBy}` : ""}</p>}
      {status === "problem" && (
        <button type="button" className={buttonVariants({ variant: "outline", size: "sm" })} onClick={() => void save()}>Retry</button>
      )}
      {status === "conflict" && (
        <div className={reportChoiceClass} role="group" aria-label={`Choose for ${label}`}>
          <button
            type="button"
            className={buttonVariants({ variant: "outline", size: "sm" })}
            onClick={() => {
              if (!theirs) {
                ref.current.expected = 0;
                setExpected(0);
                setStatus("typing");
                return;
              }
              const f = toForm(type, theirs.value, maxEntries);
              const k = formKey(type, f);
              ref.current = { ...ref.current, form: f, base: k, expected: theirs.row_version, status: "saved" };
              setForm(f);
              setBase(k);
              setExpected(theirs.row_version);
              setSavedAt(theirs.at);
              setSavedBy(theirs.by);
              setTheirs(null);
              setStatus("saved");
              writeDraft(storeKey, qkey, null);
            }}
          >
            Keep theirs
          </button>
          <button
            type="button"
            className={buttonVariants({ variant: "outline", size: "sm" })}
            onClick={() => {
              const v = theirs ? theirs.row_version : 0;
              ref.current.expected = v;
              ref.current.status = "typing";
              setExpected(v);
              setTheirs(null);
              setStatus("typing");
              void save();
            }}
          >
            Use mine
          </button>
        </div>
      )}
      {history.length > 0 && (
        <details className={reportExtraClass}>
          <summary className={detailsSummaryClass}>History ({history.length})</summary>
          <ol className={historyClass}>
            {history.map((h) => (
              <li key={h.row_version}>
                <span className={historyTextClass}>{valueSummary(type, h.value, venueNames)}</span> by {h.by}, {dateTime(h.at)}
              </li>
            ))}
          </ol>
        </details>
      )}
    </div>
  );
}
