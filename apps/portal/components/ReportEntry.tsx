"use client";

import { Badge } from "@mc/portal-core/components/Notice";
import { cardClass, checkClass, fieldClass, hintClass, saveStateClass, saveStateProblemClass, inputClass, checkInputClass, textareaClass, messageClass, historyClass, reportMetricClass, itemCalcsClass, reportFieldsClass, reportFieldsMonthsClass, reportFieldClass, reportLockedValueClass, reportChoiceClass, reportExtraClass, saveSummaryClass, reportFieldActionClass, detailsSummaryClass } from "@mc/portal-core/ui-classes";
import { buttonVariants } from "@mc/ui";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { saveGoal, saveValue, type SaveResult } from "@/app/(portal)/reporting/actions";
import { saveItemValue } from "@/app/(portal)/reporting/item-actions";
import { saveEnrollmentCount } from "@/app/(portal)/reporting/enrollment-actions";
import { ENROLLMENT_PROBLEMS } from "@mc/portal-core/reporting/enrollment-format";
import { calcText, calculate, ITEM_PROBLEMS, type Calc } from "@mc/portal-core/reporting/items-format";
import {
  displayValue,
  draftKey,
  fieldKey,
  parseValue,
  SAVE_PROBLEMS,
  valueText,
  type Draft,
} from "@mc/portal-core/reporting/reporting-format";
import type { MetricVersion } from "@mc/portal-core/admin/metrics-format";

// Task 2.3: the entry screen. Each field saves itself a moment after typing stops and when the person
// leaves it. Typing the server has not confirmed is kept in this browser until it is. A save names the
// version it changes; if someone else saved first, the person chooses. Saving never submits.
// Task 2.4 reuses it for an event's or rehearsal's counts (itemId), with calculated counts shown live.
// Task 2.4b reuses it for enrollment counts (enrollment), one field per category of a breakdown.
// Task 2.5 reuses it for goals (goal): the number is the goal, and the "Estimate" box is "At most".

export type EntryField = {
  key: string;
  metricId: string;
  month: number;
  // Task 2.4b: the breakdown category (an age range, a ZIP code, ...).
  category?: string;
  label: string;
  saved: { value: number | null; is_estimate: boolean; note: string; row_version: number; at: string | null; by: string | null };
  history: { row_version: number; value: number | null; is_estimate: boolean; note: string | null; by: string; at: string }[];
};

export type EntryMetric = {
  metricId: string;
  name: string;
  unit: MetricVersion["unit"];
  definition: string;
  version: number;
  open: boolean;
  fields: EntryField[];
};

type Status = "idle" | "typing" | "saving" | "saved" | "invalid" | "problem" | "conflict";

type FieldState = {
  text: string;
  is_estimate: boolean;
  note: string;
  expected: number;
  // What the server last confirmed, to know whether anything is unsaved.
  base: { text: string; is_estimate: boolean; note: string };
  status: Status;
  problem?: string;
  savedAt?: string | null;
  savedBy?: string | null;
  theirs?: Extract<SaveResult, { status: "conflict" }>["theirs"];
  history: EntryField["history"];
};

const DEBOUNCE_MS = 1200;
const time = (iso: string) =>
  new Date(iso).toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit", timeZone: "America/Denver" });
const dateTime = (iso: string) =>
  new Date(iso).toLocaleString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
    hour: "numeric",
    minute: "2-digit",
    timeZone: "America/Denver",
  });

const dirty = (f: FieldState) =>
  f.text.trim() !== f.base.text || f.is_estimate !== f.base.is_estimate || f.note.trim() !== f.base.note;

function readDrafts(key: string): Record<string, Draft> {
  try {
    const raw = window.localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as Record<string, Draft>) : {};
  } catch {
    return {};
  }
}

function writeDrafts(key: string, drafts: Record<string, Draft>) {
  try {
    if (Object.keys(drafts).length === 0) window.localStorage.removeItem(key);
    else window.localStorage.setItem(key, JSON.stringify(drafts));
  } catch {
    // Storage may be blocked (private window). Autosave still works; only recovery is lost.
  }
}

export type EntryCalc = { name: string; op: Calc["op"]; metricIds: string[]; definition: string };

export function ReportEntry({
  org,
  period,
  metrics,
  locked,
  personName,
  itemId,
  storeKey: storeKeyOverride,
  calcs = [],
  enrollment = false,
  goal = false,
}: {
  org: string;
  period: string;
  metrics: EntryMetric[];
  locked: boolean;
  personName: string;
  itemId?: string;
  storeKey?: string;
  calcs?: EntryCalc[];
  enrollment?: boolean;
  goal?: boolean;
}) {
  const storeKey = storeKeyOverride ?? draftKey(org, period);
  const allFields = useMemo(() => metrics.flatMap((m) => m.fields.map((f) => ({ ...f, unit: m.unit }))), [metrics]);
  const unitOf = useMemo(() => Object.fromEntries(allFields.map((f) => [f.key, f.unit])), [allFields]);
  const fieldOf = useMemo(() => Object.fromEntries(allFields.map((f) => [f.key, f])), [allFields]);

  const [fields, setFields] = useState<Record<string, FieldState>>(() =>
    Object.fromEntries(
      allFields.map((f) => {
        const base = { text: valueText(f.saved.value), is_estimate: f.saved.is_estimate, note: f.saved.note };
        return [
          f.key,
          {
            ...base,
            base,
            expected: f.saved.row_version,
            status: "idle" as Status,
            savedAt: f.saved.at,
            savedBy: f.saved.by,
            history: f.history,
          },
        ];
      }),
    ),
  );
  const [restored, setRestored] = useState(0);
  const [announce, setAnnounce] = useState("");

  // Latest state for timers and callbacks.
  const stateRef = useRef(fields);
  const timers = useRef<Record<string, ReturnType<typeof setTimeout>>>({});
  const inFlight = useRef<Record<string, boolean>>({});
  const again = useRef<Record<string, boolean>>({});

  // Every change goes through here, so the ref is always the newest state (timers read it).
  const patch = useCallback((key: string, p: Partial<FieldState>) => {
    const next = { ...stateRef.current, [key]: { ...stateRef.current[key], ...p } };
    stateRef.current = next;
    setFields(next);
  }, []);

  const keepDraft = useCallback(
    (key: string, f: FieldState) => {
      const drafts = readDrafts(storeKey);
      if (dirty(f)) drafts[key] = { text: f.text, is_estimate: f.is_estimate, note: f.note, expected: f.expected };
      else delete drafts[key];
      writeDrafts(storeKey, drafts);
    },
    [storeKey],
  );

  const saveRef = useRef<(key: string) => Promise<void>>(async () => {});

  const save = useCallback(
    async (key: string) => {
      clearTimeout(timers.current[key]);
      const f = stateRef.current[key];
      if (!f || locked || f.status === "conflict") return;
      if (!dirty(f)) {
        if (f.status === "typing" || f.status === "invalid") patch(key, { status: f.savedAt ? "saved" : "idle", problem: undefined });
        return;
      }
      const parsed = parseValue(unitOf[key], f.text);
      if (!parsed.ok) {
        patch(key, { status: "invalid", problem: parsed.problem });
        return;
      }
      if (f.note.trim().length > 500) {
        patch(key, { status: "invalid", problem: "The note is longer than 500 characters." });
        return;
      }
      if (inFlight.current[key]) {
        again.current[key] = true;
        return;
      }
      inFlight.current[key] = true;
      const sent = { text: f.text.trim(), is_estimate: f.is_estimate, note: f.note.trim() };
      patch(key, { status: "saving", problem: undefined });
      const meta = fieldOf[key];
      let result: SaveResult;
      try {
        result = goal
          ? await saveGoal({
              org,
              period,
              metric: meta.metricId,
              target: parsed.value,
              at_most: sent.is_estimate,
              note: sent.note,
              expected: f.expected,
            })
          : enrollment
          ? await saveEnrollmentCount({
              org,
              period,
              metric: meta.metricId,
              category: meta.category ?? "all",
              value: parsed.value,
              is_estimate: sent.is_estimate,
              note: sent.note,
              expected: f.expected,
            })
          : itemId
          ? await saveItemValue({
              item: itemId,
              metric: meta.metricId,
              value: parsed.value,
              is_estimate: sent.is_estimate,
              note: sent.note,
              expected: f.expected,
            })
          : await saveValue({
              org,
              period,
              metric: meta.metricId,
              month: meta.month,
              value: parsed.value,
              is_estimate: sent.is_estimate,
              note: sent.note,
              expected: f.expected,
            });
      } catch {
        result = { status: "problem", problem: "failed" };
      }
      inFlight.current[key] = false;
      const now = stateRef.current[key];
      if (result.status === "saved") {
        const base = { text: valueText(result.value), is_estimate: result.is_estimate, note: result.note ?? "" };
        const changedSince = now.text.trim() !== sent.text || now.is_estimate !== sent.is_estimate || now.note.trim() !== sent.note;
        const next: FieldState = {
          ...now,
          base,
          expected: result.row_version,
          status: changedSince ? "typing" : "saved",
          savedAt: result.updated_at,
          savedBy: personName,
          history: [
            { row_version: result.row_version, value: result.value, is_estimate: result.is_estimate, note: result.note, by: personName, at: result.updated_at },
            ...now.history,
          ],
        };
        patch(key, next);
        keepDraft(key, next);
        if (!changedSince) setAnnounce(`${meta.label}: saved at ${time(result.updated_at)}.`);
      } else if (result.status === "conflict") {
        const t = result.theirs;
        const history =
          t && !now.history.some((h) => h.row_version === t.row_version)
            ? [{ row_version: t.row_version, value: t.value, is_estimate: t.is_estimate, note: t.note, by: t.by, at: t.at }, ...now.history]
            : now.history;
        patch(key, { status: "conflict", theirs: t, history });
        setAnnounce(`${meta.label}: not saved. Someone else changed it first.`);
      } else {
        patch(key, { status: "problem", problem: SAVE_PROBLEMS[result.problem] ?? ITEM_PROBLEMS[result.problem] ?? ENROLLMENT_PROBLEMS[result.problem] ?? SAVE_PROBLEMS.failed });
        setAnnounce(`${meta.label}: not saved.`);
      }
      if (again.current[key]) {
        again.current[key] = false;
        if (result.status === "saved") void saveRef.current(key);
      } else if (result.status === "saved" && dirty(stateRef.current[key])) {
        timers.current[key] = setTimeout(() => void saveRef.current(key), DEBOUNCE_MS);
      }
    },
    [enrollment, fieldOf, goal, itemId, keepDraft, locked, org, patch, period, personName, unitOf],
  );

  useEffect(() => {
    saveRef.current = save;
  }, [save]);

  const change = (key: string, p: Partial<Pick<FieldState, "text" | "is_estimate" | "note">>, debounce = true) => {
    const next = { ...stateRef.current[key], ...p };
    if (next.status !== "conflict" && next.status !== "saving") next.status = "typing";
    patch(key, next);
    keepDraft(key, next);
    clearTimeout(timers.current[key]);
    if (debounce) timers.current[key] = setTimeout(() => void saveRef.current(key), DEBOUNCE_MS);
    else void saveRef.current(key);
  };

  // Restore typing from an earlier visit that was never confirmed, then save it.
  useEffect(() => {
    if (locked) return;
    const drafts = readDrafts(storeKey);
    const keys = Object.keys(drafts).filter((k) => stateRef.current[k]);
    if (keys.length === 0) return;
    for (const k of keys) {
      const d = drafts[k];
      patch(k, { text: d.text, is_estimate: d.is_estimate, note: d.note, expected: d.expected, status: "typing" });
    }
    setRestored(keys.length);
    keys.forEach((k) => void saveRef.current(k));
    // Only on first load of this report.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [storeKey]);

  // Ask before leaving with unsaved changes.
  const unsaved = Object.values(fields).filter((f) => dirty(f) || f.status === "saving" || f.status === "conflict").length;
  useEffect(() => {
    if (unsaved === 0) return;
    const warn = (e: BeforeUnloadEvent) => {
      e.preventDefault();
      e.returnValue = "";
    };
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [unsaved]);

  useEffect(() => {
    const t = timers.current;
    return () => Object.values(t).forEach(clearTimeout);
  }, []);

  // Tell the submit area whether everything is saved.
  useEffect(() => {
    window.dispatchEvent(new CustomEvent("report-unsaved", { detail: { source: storeKey, n: unsaved } }));
  }, [unsaved, storeKey]);

  const states = Object.values(fields);
  const saving = states.some((f) => f.status === "saving");
  const failing = states.filter((f) => f.status === "problem" || f.status === "conflict" || f.status === "invalid").length;
  const lastSaved = states.map((f) => f.savedAt).filter((x): x is string => Boolean(x)).sort().pop();

  return (
    <div>
      <p className="sr-only" role="status" aria-live="polite">
        {announce}
      </p>
      {restored > 0 && (
        <div className={messageClass} role="status" data-ui="message">
          <p>
            Restored changes you had not saved ({restored} {restored === 1 ? "field" : "fields"}). They are being saved now.
          </p>
        </div>
      )}
      {!locked && (
        <p className={saveSummaryClass} aria-hidden="true">
          {saving
            ? "Saving…"
            : failing > 0
              ? `Not saved: ${failing} ${failing === 1 ? "field needs" : "fields need"} attention.`
              : unsaved > 0
                ? "Changes not saved yet."
                : lastSaved
                  ? `All changes saved. Last saved at ${time(lastSaved)}.`
                  : goal
                    ? "Goals save on their own as you type. Leave a goal empty for no goal."
                    : "Numbers save on their own as you type. Leave a field empty if the number is not known."}
        </p>
      )}

      {calcs.length > 0 && (
        <section data-ui="card" className={`${cardClass} ${reportMetricClass}`} aria-labelledby="calcs-h">
          <h3 id="calcs-h">Calculated</h3>
          <dl className={itemCalcsClass}>
            {calcs.map((c) => {
              const values = c.metricIds.map((id) => {
                const f = fields[fieldKey(id, 0)];
                if (!f) return null;
                const typed = parseValue("count", f.text);
                return typed.ok ? typed.value : f.base.text === "" ? null : Number(f.base.text);
              });
              return (
                <div key={c.name}>
                  <dt>{c.name}</dt>
                  <dd>
                    {calcText(c.op, calculate(c.op, values))}
                    <span data-ui="hint" className={hintClass}> {c.definition}</span>
                  </dd>
                </div>
              );
            })}
          </dl>
        </section>
      )}

      {metrics.map((m) => (
        <section key={m.metricId} data-ui="card" className={`${cardClass} ${reportMetricClass}`} aria-labelledby={`m-${m.metricId}`}>
          <h3 id={`m-${m.metricId}`}>
            {m.name}{" "}
            {m.open && <Badge tone="warn">Open: definition not confirmed</Badge>}
          </h3>
          <p data-ui="hint" className={hintClass}>
            {m.definition} Unit: {m.unit === "dollars" ? "dollars" : m.unit === "count" ? "count (whole number)" : m.unit}. Version {m.version}.
          </p>
          <div className={m.fields.length > 1 ? `${reportFieldsClass} ${reportFieldsMonthsClass}` : reportFieldsClass}>
            {m.fields.filter((f) => fields[f.key]).map((f) => (
              <Field
                key={f.key}
                id={f.key.replace(":", "-")}
                label={m.fields.length > 1 || (f.category && f.category !== "all") ? f.label.split(", ").pop()! : m.name}
                fullLabel={f.label}
                unit={m.unit}
                state={fields[f.key]}
                locked={locked}
                goal={goal}
                onChange={(p, debounce) => change(f.key, p, debounce)}
                onLeave={() => void save(f.key)}
                onRetry={() => void save(f.key)}
                onKeepTheirs={() => {
                  const t = stateRef.current[f.key].theirs;
                  if (!t) {
                    patch(f.key, { status: "typing", theirs: undefined, expected: 0 });
                    return;
                  }
                  const base = { text: valueText(t.value), is_estimate: t.is_estimate, note: t.note ?? "" };
                  const next = { ...stateRef.current[f.key], ...base, base, expected: t.row_version, status: "saved" as Status, theirs: undefined, savedAt: t.at, savedBy: t.by };
                  patch(f.key, next);
                  keepDraft(f.key, next);
                }}
                onUseMine={() => {
                  const t = stateRef.current[f.key].theirs;
                  patch(f.key, { status: "typing", theirs: undefined, expected: t ? t.row_version : 0 });
                  void save(f.key);
                }}
              />
            ))}
          </div>
        </section>
      ))}
    </div>
  );
}

function Field({
  id,
  label,
  fullLabel,
  unit,
  state: f,
  locked,
  onChange,
  onLeave,
  onRetry,
  onKeepTheirs,
  onUseMine,
  goal = false,
}: {
  goal?: boolean;
  id: string;
  label: string;
  fullLabel: string;
  unit: MetricVersion["unit"];
  state: FieldState;
  locked: boolean;
  onChange: (p: Partial<Pick<FieldState, "text" | "is_estimate" | "note">>, debounce?: boolean) => void;
  onLeave: () => void;
  onRetry: () => void;
  onKeepTheirs: () => void;
  onUseMine: () => void;
}) {
  const statusId = `${id}-status`;
  const bad = f.status === "invalid" || f.status === "problem" || f.status === "conflict";
  const mark = goal ? " (at most)" : " (estimate)";
  const empty = goal ? "No goal set" : "Not entered";
  const shown = (v: number | string | null) => (v === null || v === "" ? empty : displayValue(unit, v));
  return (
    <div data-ui="field" className={`${fieldClass} ${reportFieldClass}`}>
      <label htmlFor={`${id}-value`}>
        {label}
        {unit === "dollars" ? " ($)" : ""}
        {f.is_estimate && !locked ? mark : ""}
      </label>
      {locked ? (
        <p className={reportLockedValueClass} id={`${id}-value`}>
          {shown(f.base.text === "" ? null : f.base.text)}
          {f.base.is_estimate && f.base.text !== "" ? mark : ""}
        </p>
      ) : (
        <input
          id={`${id}-value`}
          inputMode={unit === "count" ? "numeric" : "decimal"}
          autoComplete="off"
          value={f.text}
          placeholder={empty}
          aria-describedby={statusId}
          aria-invalid={bad || undefined}
          onChange={(e) => onChange({ text: e.target.value })}
          onBlur={onLeave} className={inputClass} />
      )}
      <p id={statusId} data-ui="save-state" className={bad ? saveStateProblemClass : saveStateClass}>
        {f.status === "saving" && "Saving…"}
        {f.status === "typing" && "Not saved yet"}
        {f.status === "saved" && f.savedAt && `Saved at ${time(f.savedAt)}`}
        {f.status === "idle" && (f.savedAt ? `Saved ${dateTime(f.savedAt)}${f.savedBy ? ` by ${f.savedBy}` : ""}` : empty)}
        {f.status === "invalid" && `Not saved. ${f.problem}`}
        {f.status === "problem" && f.problem}
        {f.status === "conflict" &&
          (f.theirs
            ? `Not saved. Changed by ${f.theirs.by} at ${dateTime(f.theirs.at)} to ${shown(f.theirs.value)}${f.theirs.is_estimate ? mark : ""}.`
            : "Not saved. Someone else changed this number first.")}
      </p>
      {f.status === "problem" && (
        <button type="button" className={`${buttonVariants({ variant: "outline", size: "sm" })} ${reportFieldActionClass}`} onClick={onRetry}>
          Retry
        </button>
      )}
      {f.status === "conflict" && (
        <div className={reportChoiceClass} aria-label={`Choose for ${fullLabel}`} role="group">
          <button type="button" className={buttonVariants({ variant: "outline", size: "sm" })} onClick={onKeepTheirs}>
            Keep theirs
          </button>
          <button type="button" className={buttonVariants({ variant: "outline", size: "sm" })} onClick={onUseMine}>
            Use mine
          </button>
        </div>
      )}
      {!locked && (
        <details className={reportExtraClass}>
          <summary className={detailsSummaryClass}>{goal ? "At least or at most, and note" : "Estimate and note"}</summary>
          <label data-ui="check" className={checkClass}>
            <input
              type="checkbox"
              checked={f.is_estimate}
              onChange={(e) => onChange({ is_estimate: e.target.checked }, false)} className={checkInputClass} />
            {goal ? "At most (less is better). Leave unticked for at least (more is better)." : "Estimate (a good-faith estimate, not an exact count)"}
          </label>
          <label htmlFor={`${id}-note`}>{goal ? "Note (optional). Do not enter names." : "Note (optional)"}</label>
          <textarea
            id={`${id}-note`}
            rows={2}
            maxLength={500}
            value={f.note}
            onChange={(e) => onChange({ note: e.target.value })}
            onBlur={onLeave} className={textareaClass} />
        </details>
      )}
      {locked && f.base.note && <p data-ui="hint" className={hintClass}>Note: {f.base.note}</p>}
      {f.history.length > 0 && (
        <details className={reportExtraClass}>
          <summary className={detailsSummaryClass}>History ({f.history.length})</summary>
          <ol className={historyClass}>
            {f.history.map((h) => (
              <li key={h.row_version}>
                {shown(h.value)}
                {h.is_estimate && h.value !== null ? mark : ""} by {h.by}, {dateTime(h.at)}
                {h.note ? `. Note: ${h.note}` : ""}
              </li>
            ))}
          </ol>
        </details>
      )}
    </div>
  );
}
