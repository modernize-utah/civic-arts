import Form from "next/form";
import { fieldClass, filtersClass, sectionClass, tableWrapClass, selectClass, tableClass, cellMissingClass } from "@mc/portal-core/ui-classes";
import { buttonVariants } from "@mc/ui";
import { SubmitButton } from "@mc/portal-core/components/SubmitButton";
import Link from "next/link";
import { Breadcrumb } from "@/components/Breadcrumb";
import { Badge, Notice } from "@mc/portal-core/components/Notice";
import { getAccess } from "@/lib/data/client";
import { listOrgs } from "@mc/portal-core/admin/data";
import { findOrgByRoute, orgRouteKey } from "@mc/portal-core/org-slug";
import { formatDay } from "@mc/portal-core/admin/history";
import { listImports } from "@mc/portal-core/imports/data";
import { IMPORT_STATUS } from "@mc/portal-core/imports/format";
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
  const chosen = findOrgByRoute(orgs, s.org);
  const shown = chosen ? imports.filter((b) => b.organization_id === chosen.id) : imports;

  return (
    <>
      <Breadcrumb items={[{ label: "Imports" }]} />
      <div className="mb-6 flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <h1>Imports</h1>
        <Link href="/contacts" className={buttonVariants({ variant: "outline" })}>
          Contacts
        </Link>
      </div>
      <Notice msg={s.msg} />

      <section aria-labelledby="new-h" data-ui="section" className={sectionClass}>
        <h2 id="new-h">Import sample contacts</h2>
        <UploadForm orgs={active.map((o) => ({ id: o.id, name: o.name }))} />
      </section>

      <section aria-labelledby="history-h" data-ui="section" className={sectionClass}>
        <h2 id="history-h">Import history</h2>
        <Form prefetch={false} action="/imports" key={JSON.stringify(s)} data-ui="filters" className={filtersClass} role="search">
          <div data-ui="field" className={fieldClass}>
            <label htmlFor="hist-org">Organization</label>
            <select id="hist-org" name="org" defaultValue={chosen ? orgRouteKey(chosen) : ""} className={selectClass}>
              <option value="">All</option>
              {orgs.map((o) => (
                <option key={o.id} value={orgRouteKey(o)}>
                  {o.short_name}
                </option>
              ))}
            </select>
          </div>
          <SubmitButton label="Filter" pendingLabel="Filtering…" variant="outline" />
        </Form>
        <div data-ui="table-wrap" className={tableWrapClass}>
          <table className={tableClass} data-ui="table">
            <caption className="sr-only">Import attempts, {shown.length} shown, newest first</caption>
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
      <span className={cellMissingClass} aria-hidden="true">
        –
      </span>
      <span className="sr-only">None</span>
    </>
  );
}
