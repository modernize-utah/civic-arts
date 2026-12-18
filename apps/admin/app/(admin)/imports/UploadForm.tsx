"use client";

import Link from "next/link";
import { fieldClass, fieldProblemBannerClass, formActionsClass, formClass, hintClass, tableWrapClass, selectClass, fileInputClass, tableClass, cellSubClass, mappingClass, mappingExampleClass } from "@mc/portal-core/ui-classes";
import { buttonVariants } from "@mc/ui";
import { useActionState, useRef, useState } from "react";
import { SubmitButton } from "@mc/portal-core/components/SubmitButton";
import { formatDay } from "@mc/portal-core/admin/history";
import {
  checkMapping,
  FIELDS,
  FILE_PROBLEM_TEXT,
  MAPPING_PROBLEM_TEXT,
  guessMapping,
  readContactFile,
  type FieldKey,
  type Mapping,
} from "@mc/portal-core/imports/csv";
import { previewImport, type UploadState } from "./actions";
import { ProblemMessage } from "@mc/portal-core/components/Notice";

type Read = { headings: string[]; examples: string[][]; rows: number };

// Steps 1 and 2: choose the organization and file, then match columns to fields. The file is read in
// the browser only to show the columns; the server reads and checks it again.
export function UploadForm({ orgs }: { orgs: { id: string; name: string }[] }) {
  const [state, action] = useActionState<UploadState, FormData>(previewImport, {});
  const [read, setRead] = useState<Read | null>(null);
  const [problem, setProblem] = useState<string | null>(null);
  const [mapping, setMapping] = useState<Mapping>([]);
  const fileRef = useRef<HTMLInputElement>(null);
  const [prevState, setPrevState] = useState(state);

  // After a refusal React clears the form, so clear the columns with it.
  if (state !== prevState) {
    setPrevState(state);
    if (state.problem) {
      setRead(null);
      setMapping([]);
    }
  }

  async function onFile(file: File | undefined) {
    setRead(null);
    setProblem(null);
    if (!file) return;
    const text = await file.text();
    const r = readContactFile(file.name, file.type, file.size, text);
    if (!r.ok) {
      const cols = r.columns?.length ? ` Columns: ${r.columns.join(", ")}.` : "";
      setProblem(FILE_PROBLEM_TEXT[r.problem] + cols);
      if (fileRef.current) fileRef.current.value = "";
      return;
    }
    setRead({ headings: r.headings, examples: r.body.slice(0, 2), rows: r.body.length });
    setMapping(guessMapping(r.headings));
  }

  const mapProblem = read ? checkMapping(mapping) : null;

  return (
    <form action={action} data-ui="form" className={formClass + " import-form"}>
      {state.problem && (
        <ProblemMessage>
          <p>{state.problem}</p>
          {state.earlier && (
            <p>
              It was imported {state.earlier.at ? `on ${formatDay(state.earlier.at)}` : "before"}
              {state.earlier.by ? ` by ${state.earlier.by}` : ""}.{" "}
              <Link href={`/imports/${state.earlier.id}`}>Open that import</Link>
            </p>
          )}
        </ProblemMessage>
      )}

      <div className="my-4 grid grid-cols-[repeat(auto-fit,minmax(240px,1fr))] items-start gap-4">
        <div data-ui="field" className={fieldClass}>
          <label htmlFor="org">Organization</label>
          <select id="org" name="organization_id" required defaultValue="" className={selectClass}>
            <option value="" disabled>
              Choose
            </option>
            {orgs.map((o) => (
              <option key={o.id} value={o.id}>
                {o.name}
              </option>
            ))}
          </select>
        </div>
        <div data-ui="field" className={fieldClass}>
          <label htmlFor="file">CSV file</label>
          <input
            ref={fileRef}
            id="file"
            name="file"
            type="file"
            accept=".csv,text/csv"
            required
            aria-describedby="file-hint"
            onChange={(e) => onFile(e.currentTarget.files?.[0])} className={fileInputClass} />
          <p id="file-hint" data-ui="hint" className={hintClass}>
            Sample contacts only, adults only. Up to 1 MB and 2,000 rows. The first row must be column headings.
          </p>
        </div>
      </div>

      {problem && (
        <ProblemMessage>
          <p>{problem}</p>
        </ProblemMessage>
      )}

      {read && (
        <fieldset className={mappingClass}>
          <legend>Match the columns ({read.rows} {read.rows === 1 ? "row" : "rows"} of contacts)</legend>
          <p data-ui="hint" className={hintClass}>
            Check the guess for each column. Columns set to Not used are never stored. If first and last names are in
            separate columns, set both to Name.
          </p>
          <div data-ui="table-wrap" className={tableWrapClass}>
            <table className={tableClass} data-ui="table">
              <thead>
                <tr>
                  <th scope="col">Column in the file</th>
                  <th scope="col">Portal field</th>
                </tr>
              </thead>
              <tbody>
                {read.headings.map((h, i) => (
                  <tr key={i}>
                    <th scope="row">
                      {h || `Column ${i + 1} (no heading)`}
                      <span className={`${cellSubClass} ${mappingExampleClass}`}>
                        Example:{" "}
                        {read.examples
                          .map((r) => (r[i] ?? "").trim())
                          .filter(Boolean)
                          .join(", ") || "blank"}
                      </span>
                    </th>
                    <td>
                      <select
                        name={`map_${i}`}
                        aria-label={`Portal field for ${h || `column ${i + 1}`}`}
                        value={mapping[i] ?? ""}
                        onChange={(e) => {
                          const next = [...mapping];
                          next[i] = e.currentTarget.value as FieldKey | "";
                          setMapping(next);
                        }} className={selectClass}>
                        <option value="">Not used</option>
                        {FIELDS.map((f) => (
                          <option key={f.key} value={f.key}>
                            {f.label}
                          </option>
                        ))}
                      </select>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          {mapProblem && (
            <p data-ui="field-problem" className={fieldProblemBannerClass} role="alert">
              {MAPPING_PROBLEM_TEXT[mapProblem].replace("Not imported. ", "")}
            </p>
          )}
        </fieldset>
      )}

      <div data-ui="form-actions" className={formActionsClass}>
        {read && !mapProblem ? (
          <SubmitButton label="Check rows" pendingLabel="Checking…" />
        ) : (
          <button type="submit" className={buttonVariants({ variant: "default" })} disabled aria-disabled="true">
            Check rows
          </button>
        )}
      </div>
      <p data-ui="hint" className={hintClass}>Checking saves no contacts. You will see every row&apos;s result before anything is saved.</p>
    </form>
  );
}
