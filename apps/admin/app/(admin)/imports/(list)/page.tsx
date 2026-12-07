import Form from "next/form";
import { SubmitButton } from "@/components/SubmitButton";
import Link from "next/link";
import { Breadcrumb } from "@/components/Breadcrumb";
import { Badge, Notice } from "@/components/Notice";
import { getAccess } from "@/lib/data/client";
import { listOrgs } from "@/lib/admin/data";
import { formatDay } from "@/lib/admin/history";
import { listImports } from "@/lib/imports/data";
import { IMPORT_STATUS } from "@/lib/imports/format";
import { UploadForm } from "../UploadForm";

export const metadata = { title: "Imports" };

// Steps 1 and 5: start an import, and the history of attempts. Administrators only (decision 5);
// the database refuses everyone else as well.
export default async function ImportsPage({ searchParams }: { searchParams: Promise<{ org?: string; msg?: string }> }) {
  const s = await searchParams;
  const access = await getAccess();
  if (!access?.is_admin) {
    return (
      <>
        <Breadcrumb items={[{ label: "Imports" }]} />
        <h1>Imports</h1>
        <Notice msg="admin-only" />
        <p>
          Only administrators import contacts for now. You can still see {access?.reads_all_orgs ? "every organization's" : "your organization's"}{" "}
          <Link href="/contacts">contacts</Link>.
        </p>
      </>
    );
  }
  const [orgs, imports] = await Promise.all([listOrgs(), listImports()]);
  const active = orgs.filter((o) => o.active);
  const shown = s.org ? imports.filter((b) => b.organization_id === s.org) : imports;

  return (
    <>
      <Breadcrumb items={[{ label: "Imports" }]} />
      <div className="page-head">
        <h1>Imports</h1>
        <Link href="/contacts" className="btn btn-secondary">
          Contacts
        </Link>
      </div>
      <Notice msg={s.msg} />

      <section aria-labelledby="new-h" className="section">
        <h2 id="new-h">Import sample contacts</h2>
        <UploadForm orgs={active.map((o) => ({ id: o.id, name: o.name }))} />
      </section>

      <section aria-labelledby="history-h" className="section">
        <h2 id="history-h">Import history</h2>
        <Form prefetch={false} action="/imports" key={JSON.stringify(s)} className="filters" role="search">
          <div className="field">
            <label htmlFor="hist-org">Organization</label>
            <select id="hist-org" name="org" defaultValue={s.org ?? ""}>
              <option value="">All</option>
              {orgs.map((o) => (
                <option key={o.id} value={o.id}>
                  {o.short_name}
                </option>
              ))}
            </select>
          </div>
          <SubmitButton label="Filter" pendingLabel="Filtering…" className="btn btn-secondary" />
        </Form>
        <div className="table-wrap">
          <table className="table">
            <caption className="visually-hidden">Import attempts, {shown.length} shown, newest first</caption>
            <thead>
              <tr>
                <th scope="col">File</th>
                <th scope="col">Organization</th>
                <th scope="col">By</th>
                <th scope="col">When</th>
                <th scope="col">Status</th>
                <th scope="col" className="num">
                  Rows
                </th>
                <th scope="col" className="num">
                  Added
                </th>
                <th scope="col" className="num">
                  Not added
                </th>
              </tr>
            </thead>
            <tbody>
              {shown.map((b) => {
                const st = IMPORT_STATUS[b.status];
                return (
                  <tr key={b.id}>
                    <td>
                      <Link href={`/imports/${b.id}`}>{b.file_name}</Link>
                    </td>
                    <td>{b.organization}</td>
                    <td>{b.created_by_name ?? <Dash />}</td>
                    <td>{formatDay(b.created_at)}</td>
                    <td>
                      <Badge tone={st.tone}>{st.label}</Badge>
                    </td>
                    <td className="num">{b.row_count ?? <Dash />}</td>
                    <td className="num">{b.added_count ?? <Dash />}</td>
                    <td className="num">{b.skipped_count ?? <Dash />}</td>
                  </tr>
                );
              })}
              {shown.length === 0 && (
                <tr>
                  <td colSpan={8}>No imports yet.</td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </section>
    </>
  );
}

function Dash() {
  return (
    <>
      <span className="cell-missing" aria-hidden="true">
        –
      </span>
      <span className="visually-hidden">None</span>
    </>
  );
}
