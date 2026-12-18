"use client";

import { ProblemMessage } from "@mc/portal-core/components/Notice";
import { cardClass, fieldClass, formActionsClass, hintClass, tableWrapClass, fileInputClass, messageClass, tableClass, reportExtraClass, itemAddClass, detailsSummaryClass } from "@mc/portal-core/ui-classes";
import { buttonVariants } from "@mc/ui";
import { useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { replaceEnrollment } from "@/app/(portal)/reporting/enrollment-actions";
import { MESSAGES } from "@mc/portal-core/admin/messages";
import {
  BREAKDOWNS,
  categoryLabel,
  countEnrollment,
  FILE_PROBLEMS,
  SKIP_REASONS,
  type CountResult,
  type SkipReason,
} from "@mc/portal-core/reporting/enrollment-format";

const ROLE_TITLES: Record<string, string> = {
  total: "Participants enrolled",
  west_jordan: "Live in West Jordan",
  other_residents: "From other communities",
  age_range: "Age range",
  role: "Role",
  heard: "How they heard",
  zip: "ZIP code",
};

type Ready = Extract<CountResult, { ok: true }> & { fingerprint: string; fileName: string };

// Criteria 6 to 8: an administrator chooses the website's participant export. It is read and counted here,
// on this device; only the counts and a fingerprint of the file go to the server, after "Save these counts".
export function EnrollmentCsv({
  org,
  period,
  year,
}: {
  org: { id: string; name: string; kind: "society" | "ao" };
  period: string;
  year: number;
}) {
  const router = useRouter();
  const fileRef = useRef<HTMLInputElement>(null);
  const [ready, setReady] = useState<Ready | null>(null);
  const [problem, setProblem] = useState<string | null>(null);
  const [state, setState] = useState<"idle" | "reading" | "saving" | "saved">("idle");

  async function onFile(file: File | undefined) {
    setReady(null);
    setProblem(null);
    setState("idle");
    if (!file) return;
    if (!/\.csv$/i.test(file.name)) return fail(FILE_PROBLEMS["not-csv"]);
    if (file.size > 1024 * 1024) return fail(FILE_PROBLEMS["too-big"]);
    setState("reading");
    try {
      const bytes = await file.arrayBuffer();
      const r = countEnrollment(new TextDecoder().decode(bytes), org, year);
      if (!r.ok) return fail(FILE_PROBLEMS[r.problem] + (r.columns ? ` ${r.columns.join(", ")}.` : ""));
      const digest = await crypto.subtle.digest("SHA-256", bytes);
      const fingerprint = [...new Uint8Array(digest)].map((b) => b.toString(16).padStart(2, "0")).join("");
      setReady({ ...r, fingerprint, fileName: file.name });
      setState("idle");
    } catch {
      fail("Not counted. The file could not be read on this device.");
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
    setState("saving");
    setProblem(null);
    let result;
    try {
      result = await replaceEnrollment({
        org: org.id,
        period,
        fingerprint: ready.fingerprint,
        counted: ready.counted,
        skipped: ready.skipped.length,
        counts: ready.counts,
      });
    } catch {
      result = { status: "problem" as const, message: "failed" };
    }
    if (result.status === "saved") {
      setState("saved");
      setReady(null);
      if (fileRef.current) fileRef.current.value = "";
      router.refresh();
    } else {
      setState("idle");
      setProblem(
        MESSAGES[result.message]?.text ?? "Not saved. The connection failed or something went wrong. The file is still chosen; try again.",
      );
    }
  }

  const skippedBy = ready
    ? (Object.keys(SKIP_REASONS) as SkipReason[])
        .map((reason) => ({ reason, rows: ready.skipped.filter((s) => s.reason === reason).map((s) => s.row) }))
        .filter((g) => g.rows.length > 0)
    : [];

  return (
    <details data-ui="card" className={`${cardClass} ${itemAddClass}`} open={Boolean(ready) || state === "saved" || Boolean(problem) || undefined}>
      <summary className={detailsSummaryClass}>Count from the website export (administrators)</summary>
      <p data-ui="hint" className={hintClass}>
        Choose the CSV exported from the website&apos;s participant list. It is read on this device only and never uploaded: the portal
        receives only the counts below. People count for {year} when {year} is in their Enrollment Years, once each (by ID or
        email). Saving replaces this year&apos;s counts for {org.name}; the earlier counts stay in each count&apos;s history.
      </p>
      {problem && (
        <ProblemMessage>
          <p>{problem}</p>
        </ProblemMessage>
      )}
      {state === "saved" && (
        <div className={messageClass} role="status" data-ui="message">
          <p>{MESSAGES["enrollment-counted"].text}</p>
        </div>
      )}
      <div data-ui="field" className={fieldClass}>
        <label htmlFor="enroll-file">Participant export (CSV)</label>
        <input
          ref={fileRef}
          id="enroll-file"
          type="file"
          accept=".csv,text/csv"
          onChange={(e) => void onFile(e.target.files?.[0])}
          aria-describedby="enroll-file-hint" className={fileInputClass} />
        <p id="enroll-file-hint" data-ui="hint" className={hintClass}>
          {state === "reading" ? "Counting…" : "CSV only, up to 1 MB and 2,000 rows."}
        </p>
      </div>

      {ready && (
        <div aria-live="polite">
          <h3>Preview for {org.name}, {year}</h3>
          <p>
            {ready.counted.toLocaleString("en-US")} {ready.counted === 1 ? "person" : "people"} counted from {ready.fileName};{" "}
            {ready.skipped.length.toLocaleString("en-US")} {ready.skipped.length === 1 ? "row" : "rows"} not counted. Nothing is saved yet.
          </p>
          <div data-ui="table-wrap" className={tableWrapClass}>
            <table className={tableClass} data-ui="table">
              <caption className="sr-only">Counts to be saved</caption>
              <thead>
                <tr>
                  <th scope="col">Breakdown</th>
                  <th scope="col">Choice</th>
                  <th scope="col">Count</th>
                </tr>
              </thead>
              <tbody>
                {BREAKDOWNS.flatMap((b) =>
                  ready.counts
                    .filter((c) => c.role === b.role)
                    .map((c, i) => (
                      <tr key={`${c.role}:${c.category}`}>
                        <td>{i === 0 ? ROLE_TITLES[b.role] : ""}</td>
                        <td>{c.category === "all" ? "" : categoryLabel(b.role, c.category)}</td>
                        <td>{c.value.toLocaleString("en-US")}</td>
                      </tr>
                    )),
                )}
              </tbody>
            </table>
          </div>
          {skippedBy.length > 0 && (
            <details className={reportExtraClass}>
              <summary className={detailsSummaryClass}>Rows not counted ({ready.skipped.length})</summary>
              <ul>
                {skippedBy.map((g) => (
                  <li key={g.reason}>
                    {SKIP_REASONS[g.reason]}: {g.rows.length} (spreadsheet {g.rows.length === 1 ? "row" : "rows"}{" "}
                    {g.rows.slice(0, 50).join(", ")}
                    {g.rows.length > 50 ? ", and more" : ""})
                  </li>
                ))}
              </ul>
            </details>
          )}
          {ready.unknown.length > 0 && (
            <div className={messageClass} role="status" data-ui="message">
              <p>
                Some answers are not among the form&apos;s choices, so they are not in any count:{" "}
                {ready.unknown.map((u) => `"${u.value}" in ${u.column} (${u.rows})`).join("; ")}.
              </p>
            </div>
          )}
          <div data-ui="form-actions" className={formActionsClass}>
            <button type="button" className={buttonVariants({ variant: "default" })} onClick={() => void save()} aria-disabled={state === "saving"} disabled={state === "saving"}>
              {state === "saving" ? "Saving…" : "Save these counts"}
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
