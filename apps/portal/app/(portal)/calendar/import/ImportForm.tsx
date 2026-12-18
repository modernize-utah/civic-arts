"use client";

import { useActionState } from "react";
import { fieldClass, formActionsClass, formGridClass, hintClass, sectionClass, tableWrapClass, inputClass, fileInputClass, selectClass, tableClass } from "@mc/portal-core/ui-classes";
import { Badge, ProblemMessage } from "@mc/portal-core/components/Notice";
import { SubmitButton } from "@mc/portal-core/components/SubmitButton";
import { dateRange, STATUS_LABEL, STATUS_TONE } from "@/lib/calendar/format";
import { commitImport, previewImport, type ImportState } from "../actions";

const OUTCOME: Record<string, string> = { add: "Will be added", duplicate: "Duplicate, skipped", problem: "Problem", "other-year": "Other year, skipped" };

// Part C: choose the file, see every row before anything is saved, match the sheet's venue names, then Import.
export function ImportForm({ venues }: { venues: { id: string; name: string }[] }) {
  const [state, preview] = useActionState<ImportState, FormData>(previewImport, {});
  const rows = state.rows ?? [];
  const yearRows = rows.filter((r) => r.outcome !== "other-year");
  const count = (o: string) => rows.filter((r) => r.outcome === o).length;

  return (
    <>
      <form action={preview} data-ui="form form-grid" className={formGridClass}>
        {state.problem && (
          <ProblemMessage className="field-wide">
            <p>{state.problem}</p>
          </ProblemMessage>
        )}
        <div data-ui="field" className={fieldClass}>
          <label htmlFor="imp-year">Year to import</label>
          <input id="imp-year" name="year" type="number" min={2000} max={2100} defaultValue={state.year ?? 2027} required className={inputClass} />
        </div>
        <div data-ui="field" className={fieldClass}>
          <label htmlFor="imp-file">CSV file</label>
          <input id="imp-file" name="file" type="file" accept=".csv,text/csv" required className={fileInputClass} />
        </div>
        <div data-ui="form-actions" className={formActionsClass}>
          <SubmitButton label="Preview" pendingLabel="Reading…" variant="outline" />
        </div>
      </form>

      {state.rows && (
        <form action={commitImport} data-ui="section" className={sectionClass}>
          <h2>Preview of {state.fileName}</h2>
          <p role="status">
            {count("add")} will be added, {count("duplicate")} duplicates skipped, {count("problem")} with problems (not imported),{" "}
            {count("other-year")} from other years skipped. Nothing is saved until you select Import.
          </p>
          <input type="hidden" name="csv" value={state.csv} />
          <input type="hidden" name="file_name" value={state.fileName} />
          <input type="hidden" name="year" value={state.year} />

          <h3>Venues</h3>
          <p data-ui="hint" className={hintClass}>Match each venue name in the sheet to the Venues list. The note keeps the space (for example Full or Lobby). A venue that is not on the list is added on the Venues page first.</p>
          <div data-ui="table-wrap" className={tableWrapClass}>
            <table className={tableClass} data-ui="table">
              <thead>
                <tr>
                  <th scope="col">In the sheet</th>
                  <th scope="col">Venue</th>
                  <th scope="col">Venue note</th>
                </tr>
              </thead>
              <tbody>
                {(state.sheetVenues ?? []).map((name, i) => {
                  const m = state.map?.[name];
                  return (
                    <tr key={name}>
                      <td>{name}</td>
                      <td>
                        <label className="sr-only" htmlFor={`venue_${i}`}>
                          Venue for {name}
                        </label>
                        <select id={`venue_${i}`} name={`venue_${i}`} defaultValue={m?.venue_id ?? ""} required className={selectClass}>
                          <option value="">Choose a venue</option>
                          {venues.map((v) => (
                            <option key={v.id} value={v.id}>
                              {v.name}
                            </option>
                          ))}
                        </select>
                      </td>
                      <td>
                        <label className="sr-only" htmlFor={`note_${i}`}>
                          Venue note for {name}
                        </label>
                        <input id={`note_${i}`} name={`note_${i}`} defaultValue={m?.note ?? ""} maxLength={120} className={inputClass} />
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          <h3>Rows</h3>
          <div data-ui="table-wrap" className={tableWrapClass}>
            <table className={tableClass} data-ui="table">
              <caption className="sr-only">Every row of the file</caption>
              <thead>
                <tr>
                  <th scope="col">Row</th>
                  <th scope="col">Outcome</th>
                  <th scope="col">Organization</th>
                  <th scope="col">Event</th>
                  <th scope="col">Dates</th>
                  <th scope="col">Week</th>
                  <th scope="col">Venue in the sheet</th>
                  <th scope="col">Status</th>
                  <th scope="col">Notes</th>
                </tr>
              </thead>
              <tbody>
                {yearRows.map((r) => (
                  <tr key={r.row}>
                    <td className="num">{r.row}</td>
                    <td>
                      {r.outcome === "problem" ? (
                        <Badge tone="bad">{r.problem}</Badge>
                      ) : (
                        <Badge tone={r.outcome === "add" ? "good" : "muted"}>{OUTCOME[r.outcome]}</Badge>
                      )}
                    </td>
                    <td>{r.owner?.name ?? r.ownerText}</td>
                    <td>{r.name}</td>
                    <td>{r.start && r.end ? dateRange(r.start, r.end) : ""}</td>
                    <td className="num">{r.week ?? ""}</td>
                    <td>{r.sheetVenue}</td>
                    <td>
                      <Badge tone={STATUS_TONE[r.status]}>{STATUS_LABEL[r.status]}</Badge>
                    </td>
                    <td>{r.notes}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <div data-ui="form-actions" className={formActionsClass}>
            {count("add") > 0 ? (
              <SubmitButton label={`Import ${count("add")} ${count("add") === 1 ? "event" : "events"}`} pendingLabel="Importing…" />
            ) : (
              <p>No rows to add.</p>
            )}
          </div>
        </form>
      )}
    </>
  );
}
