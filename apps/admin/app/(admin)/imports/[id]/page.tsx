import Link from "next/link";
import { formActionsClass, hintClass, sectionClass, tableWrapClass, detailsClass, tableClass, cellSubClass, importCountsClass, detailsSummaryClass } from "@mc/portal-core/ui-classes";
import { notFound, redirect } from "next/navigation";
import { Breadcrumb } from "@mc/portal-core/components/Breadcrumb";
import { Badge, Notice, ProblemMessage } from "@mc/portal-core/components/Notice";
import { SubmitButton } from "@mc/portal-core/components/SubmitButton";
import { getAccess } from "@/lib/data/client";
import { formatDay } from "@mc/portal-core/admin/history";
import { getImport, type ImportRowView } from "@mc/portal-core/imports/data";
import { FIELD_LABEL } from "@mc/portal-core/imports/csv";
import { IMPORT_STATUS, rowStatus } from "@mc/portal-core/imports/format";
import { cancelImport, commitImport } from "../actions";
import { UUID } from "@mc/portal-core/validation";

export const metadata = { title: "Import" };

// Steps 3 and 4 (preview, then save all ready rows or none), and one attempt's row-by-row results.
export default async function ImportPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ msg?: string }>;
}) {
  const [{ id }, s, access] = await Promise.all([params, searchParams, getAccess()]);
  if (!access?.is_admin) redirect("/imports");
  if (!UUID.test(id)) notFound();
  const found = await getImport(id);
  if (!found) notFound();
  const { batch, rows } = found;

  const count = (st: string) => rows.filter((r) => r.status === st).length;
  const ready = count("ok");
  const problems = count("error");
  const skipped = count("skipped");
  const added = count("added");
  const open = batch.status === "previewed";
  const notAdded = rows.filter((r) => r.status === "error" || r.status === "skipped");
  const fine = rows.filter((r) => r.status === "ok" || r.status === "added");
  const st = IMPORT_STATUS[batch.status];
  const saved = batch.status === "committed";
  const problemsHeading = open || saved ? "Not added" : "Rows with problems";
  const fineHeading = open ? "Ready" : saved ? "Added" : "Rows without problems (not saved)";

  return (
    <>
      <Breadcrumb items={[{ href: "/imports", label: "Imports" }, { label: batch.file_name }]} />
      <h1>{batch.file_name}</h1>
      <Notice msg={s.msg} />

      <dl className={detailsClass}>
        <dt>Organization</dt>
        <dd>{batch.organization}</dd>
        <dt>Checked</dt>
        <dd>
          {formatDay(batch.created_at)}
          {batch.created_by_name && ` by ${batch.created_by_name}`}
        </dd>
        {batch.finished_at && (
          <>
            <dt>{batch.status === "committed" ? "Saved" : batch.status === "failed" ? "Failed" : "Cancelled"}</dt>
            <dd>
              {formatDay(batch.finished_at)}
              {batch.finished_by_name && ` by ${batch.finished_by_name}`}
            </dd>
          </>
        )}
        <dt>Status</dt>
        <dd>
          <Badge tone={st.tone}>{st.label}</Badge>
        </dd>
      </dl>

      {batch.status === "failed" && (
        <ProblemMessage>
          <p>Saving failed, so nothing from this file was kept.</p>
          {batch.error_summary && <p>Reason: {batch.error_summary}</p>}
          <p>
            You can <Link href="/imports">try the same file again</Link>.
          </p>
        </ProblemMessage>
      )}

      <ul className={importCountsClass} aria-label="Row counts">
        {open ? (
          <li>
            <strong>{ready}</strong> ready to add
          </li>
        ) : (
          <li>
            <strong>{added}</strong> added
          </li>
        )}
        <li>
          <strong>{problems}</strong> with problems
        </li>
        <li>
          <strong>{skipped}</strong> already contacts
        </li>
        <li>
          <strong>{rows.length}</strong> rows in the file
        </li>
      </ul>

      {open && (
        <section aria-labelledby="save-h" data-ui="section" className={sectionClass}>
          <h2 id="save-h">Save</h2>
          <p>
            {ready > 0
              ? `Saving adds the ${ready} ready ${ready === 1 ? "contact" : "contacts"} in one step. If anything goes wrong, none are kept.`
              : "No rows are ready to add. You can cancel this preview, fix the file, and try again."}{" "}
            Rows with problems and existing contacts are not added and stay listed here.
          </p>
          <div data-ui="form-actions" className={formActionsClass}>
            {ready > 0 && (
              <form action={commitImport}>
                <input type="hidden" name="batch_id" value={batch.id} />
                <SubmitButton label={`Save ${ready} ${ready === 1 ? "contact" : "contacts"}`} pendingLabel="Saving…" />
              </form>
            )}
            <form action={cancelImport}>
              <input type="hidden" name="batch_id" value={batch.id} />
              <SubmitButton label="Cancel preview" pendingLabel="Cancelling…" variant="outline" />
            </form>
          </div>
        </section>
      )}

      <section aria-labelledby="problems-h" data-ui="section" className={sectionClass}>
        <h2 id="problems-h">
          {problemsHeading} ({notAdded.length})
        </h2>
        {notAdded.length === 0 ? (
          <p>No rows have problems.</p>
        ) : (
          <>
            <p data-ui="hint" className={hintClass}>Row numbers match the spreadsheet, where the heading row is row 1.</p>
            <RowTable rows={notAdded} batchStatus={batch.status} caption="Rows not added, with the reason" reason />
          </>
        )}
      </section>

      {fine.length > 0 && (
        <section aria-labelledby="fine-h" data-ui="section" className={sectionClass}>
          <h2 id="fine-h">
            {fineHeading} ({fine.length})
          </h2>
          <details>
            <summary className={detailsSummaryClass}>Show these rows</summary>
            <RowTable rows={fine} batchStatus={batch.status} caption="Rows without problems" />
          </details>
        </section>
      )}
    </>
  );
}

function RowTable({
  rows,
  batchStatus,
  caption,
  reason = false,
}: {
  rows: ImportRowView[];
  batchStatus: keyof typeof IMPORT_STATUS;
  caption: string;
  reason?: boolean;
}) {
  return (
    <div data-ui="table-wrap" className={tableWrapClass}>
      <table className={tableClass} data-ui="table">
        <caption className="sr-only">{caption}</caption>
        <thead>
          <tr>
            <th scope="col" className="num">
              Row
            </th>
            <th scope="col">Name</th>
            <th scope="col">Email</th>
            <th scope="col">Result</th>
            {reason && <th scope="col">Reason</th>}
          </tr>
        </thead>
        <tbody>
          {rows.map((r) => {
            const rs = rowStatus(r.status, batchStatus);
            return (
              <tr key={r.row_number}>
                <td className="num">{r.row_number}</td>
                <td>{r.data.name ?? <span className={cellSubClass}>(blank)</span>}</td>
                <td>{r.data.email ?? <span className={cellSubClass}>(blank)</span>}</td>
                <td>
                  <Badge tone={rs.tone}>{rs.label}</Badge>
                </td>
                {reason && (
                  <td>
                    {r.field && !r.message?.startsWith(FIELD_LABEL[r.field]) && <strong>{FIELD_LABEL[r.field]}: </strong>}
                    {r.message}
                  </td>
                )}
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
