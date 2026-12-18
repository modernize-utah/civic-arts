"use client";

import { ProblemMessage } from "@mc/portal-core/components/Notice";
import { cardClass, fieldClass, fieldsetFieldClass, formActionsClass, hintClass, tableWrapClass, fileInputClass, selectClass, messageClass, tableClass, reportExtraClass, itemAddClass, feedbackBodyClass, detailsSummaryClass } from "@mc/portal-core/ui-classes";
import { buttonVariants } from "@mc/ui";
import { useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { importBudget } from "@/app/(portal)/budgets/actions";
import { MESSAGES } from "@mc/portal-core/admin/messages";
import {
  applyMatches,
  columnName,
  COLUMN_LABEL,
  FILE_PROBLEMS,
  money,
  proposedDiffers,
  readBudget,
  type BudgetLine,
  type Column,
  type ColumnMap,
} from "@mc/portal-core/finance/budget-format";

type FileState = { name: string; size: number; text: string; fingerprint: string };

// Task 2.6, criteria 1 to 10: an administrator chooses the CSV exported from an AO's Budget & Actuals
// sheet. It is read and checked here, on this device; only the matched lines, the row problems, the budget
// notes, and a fingerprint of the file go to the server, after "Import these lines".
export function BudgetCsv({
  org,
  period,
  lines,
  approved,
}: {
  org: { id: string; name: string };
  period: { id: string; name: string };
  lines: BudgetLine[];
  approved: { line_id: string; item_name: string; amount: number | null }[];
}) {
  const router = useRouter();
  const fileRef = useRef<HTMLInputElement>(null);
  const [file, setFile] = useState<FileState | null>(null);
  const [columns, setColumns] = useState<ColumnMap | null>(null);
  const [choices, setChoices] = useState<Record<number, string>>({});
  const [problem, setProblem] = useState<string | null>(null);
  const [state, setState] = useState<"idle" | "reading" | "saving" | "saved">("idle");

  const read = useMemo(() => (file ? readBudget(file.name, file.size, file.text, lines, columns ?? undefined) : null), [file, lines, columns]);
  const ready = read && read.ok ? read : null;
  const matched = ready ? applyMatches(ready.lines, ready.unrecognized, choices, lines) : null;
  const allProblems = ready && matched ? [...ready.problems, ...matched.problems] : [];
  const differs = matched ? proposedDiffers(matched.lines, approved) : 0;
  const lineName = (id: string) => {
    const l = lines.find((x) => x.id === id);
    return l ? (l.name === "Other" ? `${l.grp}: Other` : l.name) : "";
  };

  async function onFile(f: File | undefined) {
    setFile(null);
    setColumns(null);
    setChoices({});
    setProblem(null);
    setState("idle");
    if (!f) return;
    if (!/\.csv$/i.test(f.name)) return fail(FILE_PROBLEMS["not-csv"]);
    if (f.size > 1024 * 1024) return fail(FILE_PROBLEMS["too-big"]);
    setState("reading");
    try {
      const bytes = await f.arrayBuffer();
      const text = new TextDecoder().decode(bytes);
      const r = readBudget(f.name, f.size, text, lines);
      if (!r.ok) return fail(FILE_PROBLEMS[r.problem]);
      const digest = await crypto.subtle.digest("SHA-256", bytes);
      const fingerprint = [...new Uint8Array(digest)].map((b) => b.toString(16).padStart(2, "0")).join("");
      setFile({ name: f.name, size: f.size, text, fingerprint });
      setState("idle");
    } catch {
      fail("Not imported. The file could not be read on this device.");
    }
  }

  function fail(text: string) {
    setProblem(text);
    setState("idle");
    if (fileRef.current) fileRef.current.value = "";
  }

  function cancel() {
    setFile(null);
    setColumns(null);
    setChoices({});
    setProblem(null);
    if (fileRef.current) fileRef.current.value = "";
  }

  async function save() {
    if (!file || !ready || !matched || state === "saving") return;
    if (matched.lines.length === 0) return setProblem("Not imported. No line in the file has an amount.");
    setState("saving");
    setProblem(null);
    const unmatched = ready.unrecognized.filter((u) => !choices[u.row]).map((u) => ({ row: u.row, reason: `Not used: "${u.label}"` }));
    let result;
    try {
      result = await importBudget({
        org: org.id,
        period: period.id,
        fingerprint: file.fingerprint,
        fileName: file.name,
        lines: matched.lines,
        problems: [...allProblems, ...unmatched],
        warnings: ready.warnings,
        notes: ready.notes,
      });
    } catch {
      result = { status: "problem" as const, message: "failed" };
    }
    if (result.status === "saved") {
      setState("saved");
      cancel();
      router.refresh();
    } else {
      setState("idle");
      setProblem(MESSAGES[result.message]?.text ?? "Not imported. The connection failed or something went wrong. The file is still chosen; try again.");
    }
  }

  const byGroup = matched
    ? lines
        .filter((l) => matched.lines.some((m) => m.line_id === l.id))
        .reduce<Record<string, typeof matched.lines>>((acc, l) => {
          acc[l.grp] = [...(acc[l.grp] ?? []), ...matched.lines.filter((m) => m.line_id === l.id)];
          return acc;
        }, {})
    : {};

  return (
    <details data-ui="card" className={`${cardClass} ${itemAddClass}`} open={Boolean(file) || state === "saved" || Boolean(problem) || undefined}>
      <summary className={detailsSummaryClass}>Import from the AO&apos;s sheet (administrators)</summary>
      <p data-ui="hint" className={hintClass}>
        In the AO&apos;s Budget &amp; Actuals sheet, open the {period.name} tab and choose File, Download, Comma-separated values. The file
        is read on this device; only the General Operating lines below are sent. The event columns are planning tools and are not
        imported. A newer file replaces the Projected and Actual figures; earlier imports stay in the history.
      </p>
      {problem && (
        <ProblemMessage>
          <p>{problem}</p>
        </ProblemMessage>
      )}
      {state === "saved" && (
        <div className={messageClass} role="status" data-ui="message">
          <p>{MESSAGES["budget-imported"].text}</p>
        </div>
      )}
      <div data-ui="field" className={fieldClass}>
        <label htmlFor="budget-file">Budget &amp; Actuals tab (CSV)</label>
        <input ref={fileRef} id="budget-file" type="file" accept=".csv,text/csv" onChange={(e) => void onFile(e.target.files?.[0])} aria-describedby="budget-file-hint" className={fileInputClass} />
        <p id="budget-file-hint" data-ui="hint" className={hintClass}>
          {state === "reading" ? "Reading…" : "CSV only, up to 1 MB and 2,000 rows."}
        </p>
      </div>

      {ready && matched && (
        <div aria-live="polite">
          <h3>
            Preview for {org.name}, {period.name}
          </h3>
          <p>
            {matched.lines.length} {matched.lines.length === 1 ? "line" : "lines"} ready from {file?.name};{" "}
            {allProblems.length} with problems; {ready.unrecognized.filter((u) => !choices[u.row]).length} not recognized. Nothing is saved yet.
          </p>
          {ready.skippedBlocks.length > 0 && <p data-ui="hint" className={hintClass}>Not imported (planning tools): {ready.skippedBlocks.join("; ")}.</p>}

          <fieldset data-ui="field" className={fieldsetFieldClass}>
            <legend>Columns (General Operating)</legend>
            {(["proposed", "projected", "actual"] as Column[]).map((col) => (
              <div data-ui="field" className={fieldClass} key={col}>
                <label htmlFor={`budget-col-${col}`}>{COLUMN_LABEL[col]}</label>
                <select
                  id={`budget-col-${col}`}
                  value={ready.columns[col] ?? ""}
                  onChange={(e) => setColumns({ ...ready.columns, [col]: e.target.value === "" ? null : Number(e.target.value) })} className={selectClass}>
                  <option value="">Not used</option>
                  {ready.headings.map((_, i) => (
                    <option key={i} value={i}>
                      {columnName(ready.headings, i)}
                    </option>
                  ))}
                </select>
              </div>
            ))}
          </fieldset>

          {differs > 0 && (
            <div className={messageClass} role="status" data-ui="message">
              <p>
                Proposed differs from the approved budget on {differs} {differs === 1 ? "line" : "lines"}. The approved budget is not
                changed by an import; record an amendment for that.
              </p>
            </div>
          )}

          <div data-ui="table-wrap" className={tableWrapClass}>
            <table className={tableClass} data-ui="table">
              <caption className="sr-only">Lines to be imported</caption>
              <thead>
                <tr>
                  <th scope="col">Row</th>
                  <th scope="col">Line</th>
                  <th scope="col">Proposed</th>
                  <th scope="col">Projected</th>
                  <th scope="col">Actual</th>
                </tr>
              </thead>
              <tbody>
                {Object.entries(byGroup).flatMap(([grp, ls]) => [
                  <tr key={`g:${grp}`}>
                    <th scope="rowgroup" colSpan={5}>
                      {grp}
                    </th>
                  </tr>,
                  ...ls.map((l) => (
                    <tr key={`${l.line_id}:${l.item_name}`}>
                      <td>{l.row}</td>
                      <td>{l.item_name ? `${lineName(l.line_id)}: ${l.item_name}` : lineName(l.line_id)}</td>
                      <td>{money(l.proposed)}</td>
                      <td>{money(l.projected)}</td>
                      <td>{money(l.actual)}</td>
                    </tr>
                  )),
                ])}
              </tbody>
            </table>
          </div>

          {ready.unrecognized.length > 0 && (
            <fieldset data-ui="field" className={fieldsetFieldClass}>
              <legend>Rows not recognized</legend>
              <p data-ui="hint" className={hintClass}>Match each to a template line, or leave it Not used (it is listed in the import history).</p>
              {ready.unrecognized.map((u) => (
                <div data-ui="field" className={fieldClass} key={u.row}>
                  <label htmlFor={`budget-row-${u.row}`}>
                    Row {u.row}: {u.label} ({money(u.amounts.proposed)} proposed)
                  </label>
                  <select id={`budget-row-${u.row}`} value={choices[u.row] ?? ""} onChange={(e) => setChoices({ ...choices, [u.row]: e.target.value })} className={selectClass}>
                    <option value="">Not used</option>
                    {lines
                      .filter((l) => l.active)
                      .map((l) => (
                        <option key={l.id} value={l.id}>
                          {l.grp}: {l.name}
                        </option>
                      ))}
                  </select>
                </div>
              ))}
            </fieldset>
          )}

          {allProblems.length > 0 && (
            <details className={reportExtraClass} open>
              <summary className={detailsSummaryClass}>Rows with problems, not imported ({allProblems.length})</summary>
              <ul>
                {allProblems.map((p) => (
                  <li key={`${p.row}:${p.reason}`}>
                    Row {p.row}: {p.reason}
                  </li>
                ))}
              </ul>
            </details>
          )}
          {ready.warnings.length > 0 && (
            <details className={reportExtraClass} open>
              <summary className={detailsSummaryClass}>Sheet totals that differ from their lines ({ready.warnings.length})</summary>
              <ul>
                {ready.warnings.map((w) => (
                  <li key={`${w.row}:${w.column}`}>
                    Row {w.row}, {w.label} ({COLUMN_LABEL[w.column]}): the sheet says {money(w.sheet)}, the lines add to {money(w.lines)}. The
                    portal uses the lines.
                  </li>
                ))}
              </ul>
            </details>
          )}
          <h4>Budget notes</h4>
          {ready.notes ? (
            <p className={feedbackBodyClass}>{ready.notes}</p>
          ) : (
            <p data-ui="hint" className={hintClass}>Budget notes are empty (the template requires them).</p>
          )}
          {ready.notesCut && <p data-ui="hint" className={hintClass}>The notes are longer than 2,000 characters; only the first 2,000 are kept.</p>}
          <p data-ui="hint" className={hintClass}>Do not include names in the notes.</p>

          <div data-ui="form-actions" className={formActionsClass}>
            <button type="button" className={buttonVariants({ variant: "default" })} onClick={() => void save()} aria-disabled={state === "saving"} disabled={state === "saving"}>
              {state === "saving" ? "Importing…" : "Import these lines"}
            </button>
            <button type="button" className={buttonVariants({ variant: "outline" })} onClick={cancel} disabled={state === "saving"}>
              Cancel
            </button>
          </div>
        </div>
      )}
    </details>
  );
}
