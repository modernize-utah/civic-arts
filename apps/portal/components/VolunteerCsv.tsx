"use client";

import { useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { importVolunteerHours } from "@/app/(portal)/volunteers/actions";
import { MESSAGES } from "@/lib/admin/messages";
import { FILE_PROBLEMS, hoursText, monthLabel, previewTotals, readVolunteers, type OrgRef } from "@/lib/volunteers/volunteer-format";
import { ProblemMessage } from "@/components/Notice";

type Ready = Extract<ReturnType<typeof readVolunteers>, { ok: true }> & { fingerprint: string; fileName: string };

// Task 2.7, criteria 1 to 12: an administrator chooses a Volunteer Log CSV or a Clockify export. It is read
// here, on this device; youth volunteers become "Youth 1", "Youth 2" before anything is sent. Only the
// checked entries and a fingerprint of the file go to the server, after "Import these entries".
export function VolunteerCsv({
  period,
  orgs,
  categories,
  today,
}: {
  period: { id: string; name: string; starts_on: string; ends_on: string };
  orgs: OrgRef[];
  categories: string[];
  today: string;
}) {
  const router = useRouter();
  const fileRef = useRef<HTMLInputElement>(null);
  const [ready, setReady] = useState<Ready | null>(null);
  const [problem, setProblem] = useState<string | null>(null);
  const [state, setState] = useState<"idle" | "reading" | "saving" | "saved">("idle");
  const orgName = (id: string) => orgs.find((o) => o.id === id)?.name ?? "Unknown";

  async function onFile(file: File | undefined) {
    setReady(null);
    setProblem(null);
    setState("idle");
    if (!file) return;
    if (!/\.csv$/i.test(file.name)) return fail(FILE_PROBLEMS["not-csv"]);
    if (file.size > 3 * 1024 * 1024) return fail(FILE_PROBLEMS["too-big"]);
    setState("reading");
    try {
      const bytes = await file.arrayBuffer();
      const r = readVolunteers(file.name, file.size, new TextDecoder().decode(bytes), period, orgs, categories, today);
      if (!r.ok) return fail(FILE_PROBLEMS[r.problem] + (r.columns ? ` ${r.columns.join(", ")}.` : ""));
      const digest = await crypto.subtle.digest("SHA-256", bytes);
      const fingerprint = [...new Uint8Array(digest)].map((b) => b.toString(16).padStart(2, "0")).join("");
      setReady({ ...r, fingerprint, fileName: file.name });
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
    setReady(null);
    setProblem(null);
    if (fileRef.current) fileRef.current.value = "";
  }

  async function save() {
    if (!ready || state === "saving") return;
    if (ready.entries.length === 0) return setProblem("Not imported. No row in the file could be used.");
    setState("saving");
    setProblem(null);
    let result;
    try {
      result = await importVolunteerHours({
        period: period.id,
        kind: ready.kind,
        fingerprint: ready.fingerprint,
        fileName: ready.fileName,
        entries: ready.entries,
        problems: ready.problems,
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

  const totals = ready ? previewTotals(ready.entries) : null;

  return (
    <details className="card item-add" open={Boolean(ready) || state === "saved" || Boolean(problem) || undefined}>
      <summary>Import a Volunteer Log or Clockify file (administrators)</summary>
      <p className="hint">
        Choose the Volunteer Log tab exported as CSV, or a Clockify detailed report exported as CSV. It is read on this device. Entries tagged
        Youth are kept only as &quot;Youth 1&quot;, &quot;Youth 2&quot;, with no name or email. Importing replaces {period.name} for every
        organization in the file; the earlier entries stay in the history.
      </p>
      {problem && (
        <ProblemMessage>
          <p>{problem}</p>
        </ProblemMessage>
      )}
      {state === "saved" && (
        <div className="message message-info" role="status">
          <p>{MESSAGES["volunteer-imported"].text}</p>
        </div>
      )}
      <div className="field">
        <label htmlFor="volunteer-file">Volunteer file (CSV)</label>
        <input ref={fileRef} id="volunteer-file" type="file" accept=".csv,text/csv" onChange={(e) => void onFile(e.target.files?.[0])} aria-describedby="volunteer-file-hint" />
        <p id="volunteer-file-hint" className="hint">
          {state === "reading" ? "Reading…" : "CSV only, up to 3 MB and 5,000 rows."}
        </p>
      </div>

      {ready && totals && (
        <div aria-live="polite">
          <h3>Preview for {period.name}</h3>
          <p>
            {ready.kind === "log" ? "Volunteer Log" : "Clockify export"} {ready.fileName}: {ready.entries.length} entries ready,{" "}
            {ready.problems.length} rows with problems. {ready.adultCount} adult volunteers, {ready.youthCount} youth volunteers. Nothing is saved yet.
          </p>
          <div className="table-wrap">
            <table className="table">
              <caption className="visually-hidden">Hours by organization</caption>
              <thead>
                <tr>
                  <th scope="col">Organization</th>
                  <th scope="col">Entries</th>
                  <th scope="col">Hours</th>
                  <th scope="col">Different volunteers</th>
                  <th scope="col">By month</th>
                  <th scope="col">By task category</th>
                </tr>
              </thead>
              <tbody>
                {[...totals.entries()].map(([org, t]) => (
                  <tr key={org}>
                    <th scope="row">{orgName(org)}</th>
                    <td>{t.entries}</td>
                    <td>{hoursText(t.hours)}</td>
                    <td>{t.volunteers}</td>
                    <td>
                      {[...t.months.entries()]
                        .sort()
                        .map(([m, h]) => `${monthLabel(m)}: ${h}`)
                        .join("; ")}
                    </td>
                    <td>{[...t.categories.entries()].map(([c, h]) => `${c}: ${h}`).join("; ")}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          {ready.problems.length > 0 && (
            <details className="report-extra" open>
              <summary>Rows with problems, not imported ({ready.problems.length})</summary>
              <ul>
                {ready.problems.slice(0, 200).map((p) => (
                  <li key={`${p.row}:${p.reason}`}>
                    Row {p.row}: {p.reason}
                  </li>
                ))}
                {ready.problems.length > 200 && <li>And {ready.problems.length - 200} more (all are kept in the import history).</li>}
              </ul>
            </details>
          )}
          <div className="form-actions">
            <button type="button" className="btn btn-primary" onClick={() => void save()} aria-disabled={state === "saving"} disabled={state === "saving"}>
              {state === "saving" ? "Importing…" : "Import these entries"}
            </button>
            <button type="button" className="btn btn-secondary" onClick={cancel} disabled={state === "saving"}>
              Cancel
            </button>
          </div>
        </div>
      )}
    </details>
  );
}
