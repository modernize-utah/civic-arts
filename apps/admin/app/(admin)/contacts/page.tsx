import Form from "next/form";
import { fieldClass, filtersClass, hintClass, tableWrapClass, selectClass, tableClass, cellSubClass, cellMissingClass, cellNowrapClass } from "@mc/portal-core/ui-classes";
import { buttonVariants } from "@mc/ui";
import { SubmitButton } from "@mc/portal-core/components/SubmitButton";
import Link from "next/link";
import { Breadcrumb } from "@/components/Breadcrumb";
import { TableSearch } from "@mc/portal-core/components/TableSearch";
import { getAccess } from "@/lib/data/client";
import { listOrgs } from "@mc/portal-core/admin/data";
import { listContacts } from "@mc/portal-core/imports/data";
import { sourceText } from "@mc/portal-core/imports/format";
import { findOrgByRoute, orgRouteKey } from "@mc/portal-core/org-slug";

export const metadata = { title: "Contacts" };

// Step 6: read-only list of sample contacts. The database shows each person only the organizations
// where they have contacts.read (administrators and CASWJ staff see all).
export default async function ContactsPage({ searchParams }: { searchParams: Promise<{ org?: string }> }) {
  const s = await searchParams;
  const orgs = await listOrgs();
  const chosen = findOrgByRoute(orgs, s.org);
  const org = chosen?.id;
  const [access, contacts] = await Promise.all([getAccess(), listContacts(org)]);
  const isAdmin = Boolean(access?.is_admin);
  const readsAll = Boolean(access?.reads_all_orgs);

  return (
    <>
      <Breadcrumb items={[{ label: "Contacts" }]} />
      <div className="mb-6 flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <h1>Contacts</h1>
        {isAdmin && (
          <Link href="/imports" className={buttonVariants({ variant: "default" })}>
            Import contacts
          </Link>
        )}
      </div>
      <p data-ui="hint" className={hintClass}>
        Sample adult contacts only. {isAdmin
          ? "Contacts are added by import."
          : readsAll
            ? "You can see contacts in every organization, read-only."
            : "You can see contacts for your own organization."}
      </p>

      <Form prefetch={false} action="/contacts" key={JSON.stringify(s)} data-ui="filters" className={filtersClass} role="search">
        <div data-ui="field" className={fieldClass}>
          <label htmlFor="org">Organization</label>
          <select id="org" name="org" defaultValue={chosen ? orgRouteKey(chosen) : ""} className={selectClass}>
            <option value="">All I can see</option>
            {orgs.map((o) => (
              <option key={o.id} value={orgRouteKey(o)}>
                {o.short_name}
              </option>
            ))}
          </select>
        </div>
        <SubmitButton label="Filter" pendingLabel="Filtering…" variant="outline" />
      </Form>

      <TableSearch tableId="contacts-table" label="Search name or email" />

      <div data-ui="table-wrap" className={tableWrapClass}>
        <table className={tableClass} id="contacts-table" data-ui="table">
          <caption className="sr-only">Contacts, {contacts.length} shown</caption>
          <thead>
            <tr>
              <th scope="col">Name</th>
              <th scope="col">Phone</th>
              <th scope="col">City of residence</th>
              <th scope="col">Category</th>
              <th scope="col">Organization</th>
              <th scope="col">Source</th>
            </tr>
          </thead>
          <tbody>
            {contacts.map((c) => (
              <tr key={c.id} data-search={`${c.name} ${c.email ?? ""}`.toLowerCase()}>
                <td>
                  {c.name}
                  {c.email && <div className={cellSubClass}>{c.email}</div>}
                </td>
                <td className={cellNowrapClass}>{c.phone ?? <Dash />}</td>
                <td>{c.city_of_residence ?? <Dash />}</td>
                <td>{c.category ?? <Dash />}</td>
                <td>{c.organization}</td>
                <td className={cellSubClass}>{sourceText(c)}</td>
              </tr>
            ))}
            {contacts.length === 0 && (
              <tr>
                <td colSpan={6}>No contacts you can see.</td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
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
