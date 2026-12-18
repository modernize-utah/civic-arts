"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { fieldClass, hintClass, saveStateClass, saveStateProblemClass, inputClass, selectClass, messageClass, itemFactsClass, reportChoiceClass } from "@mc/portal-core/ui-classes";
import { buttonVariants } from "@mc/ui";
import { saveItemDetails, type DetailsResult, type ItemDetails as Details } from "@/app/(portal)/reporting/item-actions";
import {
  ACTIVITY_TYPES,
  ITEM_PROBLEMS,
  REHEARSAL_KINDS,
  RESIDENCY_METHODS,
  type ItemKind,
} from "@mc/portal-core/reporting/items-format";
import { SAVE_PROBLEMS } from "@mc/portal-core/reporting/reporting-format";

// Task 2.4: an event's or rehearsal's details. They save on their own like the counts: a moment after
// typing stops, at once for choices, and when leaving a field. A save names the version it changes; if
// someone else saved first, the person chooses. Unsaved typing is kept in this browser until confirmed.

type Option = { id: string; label: string };
type Status = "idle" | "typing" | "saving" | "saved" | "problem" | "conflict";
type Theirs = Extract<DetailsResult, { status: "conflict" }>["theirs"];

const DEBOUNCE_MS = 1200;
const time = (iso: string) =>
  new Date(iso).toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit", timeZone: "America/Denver" });
const dateTime = (iso: string) =>
  new Date(iso).toLocaleString("en-US", { month: "short", day: "numeric", year: "numeric", hour: "numeric", minute: "2-digit", timeZone: "America/Denver" });
const same = (a: Details, b: Details) => (Object.keys(a) as (keyof Details)[]).every((k) => a[k].trim() === b[k].trim());

function read(key: string): { d: Details; expected: number } | null {
  try {
    const raw = window.localStorage.getItem(key);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}
function write(key: string, value: { d: Details; expected: number } | null) {
  try {
    if (value) window.localStorage.setItem(key, JSON.stringify(value));
    else window.localStorage.removeItem(key);
  } catch {
    // Storage may be blocked; autosave still works.
  }
}

export function ItemDetails({
  itemId,
  kind,
  initial,
  rowVersion,
  savedAt,
  savedBy,
  venues,
  setups = {},
  productions,
  locked,
  storeKey,
  names,
}: {
  itemId: string;
  kind: ItemKind;
  initial: Details;
  rowVersion: number;
  savedAt: string;
  savedBy: string;
  venues: Option[];
  // Task 2.4c: each listed venue's setups that can be chosen, by venue id.
  setups?: Record<string, Option[]>;
  productions: Option[];
  locked: boolean;
  storeKey: string;
  names: { venue: string; production: string; setup?: string };
}) {
  const [d, setD] = useState<Details>(initial);
  const [base, setBase] = useState<Details>(initial);
  const [expected, setExpected] = useState(rowVersion);
  const [status, setStatus] = useState<Status>("idle");
  const [problem, setProblem] = useState("");
  const [at, setAt] = useState<{ at: string; by: string }>({ at: savedAt, by: savedBy });
  const [theirs, setTheirs] = useState<Theirs>(null);
  const [restored, setRestored] = useState(false);
  const ref = useRef({ d, base, expected, status });
  useEffect(() => {
    ref.current = { d, base, expected, status };
  });
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  const busy = useRef(false);
  const saveRef = useRef<() => Promise<void>>(async () => {});

  const save = useCallback(async () => {
    clearTimeout(timer.current);
    const cur = ref.current;
    if (locked || cur.status === "conflict" || busy.current) return;
    if (same(cur.d, cur.base)) {
      if (cur.status === "typing") setStatus("saved");
      return;
    }
    busy.current = true;
    const sent = cur.d;
    setStatus("saving");
    let r: DetailsResult;
    try {
      r = await saveItemDetails(itemId, cur.expected, sent);
    } catch {
      r = { status: "problem", problem: "failed" };
    }
    busy.current = false;
    if (r.status === "saved") {
      // Task 2.4c, decision 7: a new setup refilled the capacity on the server. Reload so the counts below show it
      // with its current version (unsaved counts are kept in this browser and come back).
      if (sent.setup && sent.setup !== cur.base.setup && same(ref.current.d, sent)) {
        write(storeKey, null);
        window.location.reload();
        return;
      }
      setBase(sent);
      setExpected(r.row_version);
      ref.current = { ...ref.current, base: sent, expected: r.row_version };
      setAt({ at: r.updated_at, by: "you" });
      const changed = !same(ref.current.d, sent);
      setStatus(changed ? "typing" : "saved");
      write(storeKey, changed ? { d: ref.current.d, expected: r.row_version } : null);
      if (changed) timer.current = setTimeout(() => void saveRef.current(), DEBOUNCE_MS);
    } else if (r.status === "conflict") {
      setTheirs(r.theirs);
      setStatus("conflict");
    } else {
      setProblem(SAVE_PROBLEMS[r.problem] ?? ITEM_PROBLEMS[r.problem] ?? SAVE_PROBLEMS.failed);
      setStatus("problem");
    }
  }, [itemId, locked, storeKey]);

  useEffect(() => {
    saveRef.current = save;
  }, [save]);

  const change = (p: Partial<Details>, now = false) => {
    const next = { ...ref.current.d, ...p };
    setD(next);
    ref.current = { ...ref.current, d: next };
    if (ref.current.status !== "conflict") setStatus("typing");
    write(storeKey, same(next, ref.current.base) ? null : { d: next, expected: ref.current.expected });
    clearTimeout(timer.current);
    if (now) void saveRef.current();
    else timer.current = setTimeout(() => void saveRef.current(), DEBOUNCE_MS);
  };

  // Restore typing from an earlier visit that was never confirmed, then save it.
  useEffect(() => {
    if (locked) return;
    const draft = read(storeKey);
    if (!draft || same(draft.d, initial)) return;
    // restore unsaved draft from local storage on mount
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setD(draft.d);
    setExpected(draft.expected);
    ref.current = { ...ref.current, d: draft.d, expected: draft.expected };
    setRestored(true);
    void saveRef.current();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [storeKey]);

  const unsaved = !same(d, base) || status === "saving" || status === "conflict";
  useEffect(() => {
    if (!unsaved) return;
    const warn = (e: BeforeUnloadEvent) => {
      e.preventDefault();
      e.returnValue = "";
    };
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [unsaved]);
  useEffect(() => () => clearTimeout(timer.current), []);

  const types: Record<string, string> = kind === "event" ? ACTIVITY_TYPES : REHEARSAL_KINDS;
  const bad = status === "problem" || status === "conflict";

  if (locked) {
    return (
      <dl className={itemFactsClass}>
        <dt>Date</dt>
        <dd>{d.item_date}</dd>
        <dt>Name</dt>
        <dd>{d.name}</dd>
        <dt>{kind === "event" ? "Activity type" : "Kind"}</dt>
        <dd>{types[d.type] ?? "Not entered"}</dd>
        <dt>Venue</dt>
        <dd>{names.venue || "Not entered"}</dd>
        {kind === "event" && names.setup && (
          <>
            <dt>Setup</dt>
            <dd>{names.setup}</dd>
          </>
        )}
        <dt>Production</dt>
        <dd>{names.production || "None"}</dd>
        {kind === "event" && (
          <>
            <dt>Free or paid</dt>
            <dd>{d.is_free === "" ? "Not entered" : d.is_free === "free" ? "Free" : "Paid"}</dd>
            <dt>How residency was known</dt>
            <dd>{d.residency_method ? RESIDENCY_METHODS[d.residency_method as keyof typeof RESIDENCY_METHODS] : "Not entered"}</dd>
          </>
        )}
      </dl>
    );
  }

  return (
    <div>
      {restored && (
        <div className={messageClass} role="status" data-ui="message">
          <p>Restored changes you had not saved. They are being saved now.</p>
        </div>
      )}
      <div className="my-4 grid grid-cols-[repeat(auto-fit,minmax(240px,1fr))] items-start gap-4">
        <div data-ui="field" className={fieldClass}>
          <label htmlFor="d-date">Date</label>
          <input id="d-date" type="date" value={d.item_date} required onChange={(e) => change({ item_date: e.target.value }, true)} className={inputClass} />
        </div>
        <div data-ui="field" className={fieldClass}>
          <label htmlFor="d-name">Name</label>
          <input id="d-name" value={d.name} maxLength={200} required onChange={(e) => change({ name: e.target.value })} onBlur={() => void save()} className={inputClass} />
        </div>
        <div data-ui="field" className={fieldClass}>
          <label htmlFor="d-type">{kind === "event" ? "Activity type" : "Kind"}</label>
          <select id="d-type" value={d.type} onChange={(e) => change({ type: e.target.value }, true)} className={selectClass}>
            {Object.entries(types).map(([k, label]) => (
              <option key={k} value={k}>
                {label}
              </option>
            ))}
          </select>
        </div>
        <div data-ui="field" className={fieldClass}>
          <label htmlFor="d-venue">Venue</label>
          {/* A different venue clears the setup: a setup belongs to one venue (Task 2.4c). */}
          <select id="d-venue" value={d.venue} onChange={(e) => change({ venue: e.target.value, setup: "" }, e.target.value !== "other")} className={selectClass}>
            <option value="">{kind === "event" ? "Choose" : "None"}</option>
            {venues.map((v) => (
              <option key={v.id} value={v.id}>
                {v.label}
              </option>
            ))}
            <option value="other">Not listed</option>
          </select>
        </div>
        {d.venue === "other" && (
          <div data-ui="field" className={fieldClass}>
            <label htmlFor="d-venue-other">Venue name (not listed)</label>
            <input id="d-venue-other" value={d.venue_other} maxLength={160} onChange={(e) => change({ venue_other: e.target.value })} onBlur={() => void save()} className={inputClass} />
          </div>
        )}
        {kind === "event" && (setups[d.venue]?.length ?? 0) > 0 && (
          <div data-ui="field" className={fieldClass}>
            <label htmlFor="d-setup">Setup</label>
            <select id="d-setup" value={d.setup} onChange={(e) => change({ setup: e.target.value }, true)} aria-describedby="d-setup-hint" className={selectClass}>
              <option value="">None (usual capacity)</option>
              {setups[d.venue].map((o) => (
                <option key={o.id} value={o.id}>
                  {o.label}
                </option>
              ))}
            </select>
            <p id="d-setup-hint" data-ui="hint" className={hintClass}>
              Choosing a setup fills the capacity from it. You can still change the capacity below.
            </p>
          </div>
        )}
        <div data-ui="field" className={fieldClass}>
          <label htmlFor="d-production">Production</label>
          <select id="d-production" value={d.production} onChange={(e) => change({ production: e.target.value }, true)} className={selectClass}>
            <option value="">None</option>
            {productions.map((p) => (
              <option key={p.id} value={p.id}>
                {p.label}
              </option>
            ))}
          </select>
        </div>
        {kind === "event" && (
          <>
            <div data-ui="field" className={fieldClass}>
              <label htmlFor="d-free">Free or paid</label>
              <select id="d-free" value={d.is_free} onChange={(e) => change({ is_free: e.target.value as Details["is_free"] }, true)} className={selectClass}>
                <option value="">Not entered</option>
                <option value="free">Free (no charge to attend)</option>
                <option value="paid">Paid</option>
              </select>
            </div>
            <div data-ui="field" className={fieldClass}>
              <label htmlFor="d-residency">How residency was known</label>
              <select id="d-residency" value={d.residency_method} onChange={(e) => change({ residency_method: e.target.value }, true)} className={selectClass}>
                <option value="">Not entered</option>
                {Object.entries(RESIDENCY_METHODS).map(([k, label]) => (
                  <option key={k} value={k}>
                    {label}
                  </option>
                ))}
              </select>
            </div>
          </>
        )}
      </div>
      <p data-ui="save-state" className={bad ? saveStateProblemClass : saveStateClass} role="status" aria-live="polite">
        {status === "saving" && "Saving…"}
        {status === "typing" && "Not saved yet"}
        {status === "saved" && `Saved at ${time(at.at)}`}
        {status === "idle" && `Saved ${dateTime(at.at)} by ${at.by}`}
        {status === "problem" && problem}
        {status === "conflict" &&
          (theirs ? `Not saved. Changed by ${theirs.by} at ${dateTime(theirs.at)}.` : "Not saved. Someone else changed this item first.")}
      </p>
      {status === "problem" && (
        <button type="button" className={buttonVariants({ variant: "outline", size: "sm" })} onClick={() => void save()}>
          Retry
        </button>
      )}
      {status === "conflict" && (
        <div className={reportChoiceClass} role="group" aria-label="Choose for the details">
          <button
            type="button"
            className={buttonVariants({ variant: "outline", size: "sm" })}
            onClick={() => {
              if (theirs) {
                setD(theirs.details);
                setBase(theirs.details);
                setExpected(theirs.row_version);
                ref.current = { ...ref.current, d: theirs.details, base: theirs.details, expected: theirs.row_version, status: "saved" };
                setAt({ at: theirs.at, by: theirs.by });
              }
              write(storeKey, null);
              setTheirs(null);
              setStatus("saved");
            }}
          >
            Keep theirs
          </button>
          <button
            type="button"
            className={buttonVariants({ variant: "outline", size: "sm" })}
            onClick={() => {
              const v = theirs?.row_version ?? ref.current.expected;
              setExpected(v);
              ref.current = { ...ref.current, expected: v, status: "typing" };
              setTheirs(null);
              setStatus("typing");
              void save();
            }}
          >
            Use mine
          </button>
        </div>
      )}
    </div>
  );
}
