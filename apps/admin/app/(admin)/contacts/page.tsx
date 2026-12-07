import Form from "next/form";
import { SubmitButton } from "@/components/SubmitButton";
import Link from "next/link";
import { Breadcrumb } from "@/components/Breadcrumb";
import { TableSearch } from "@/components/TableSearch";
import { getAccess } from "@/lib/data/client";
import { listOrgs } from "@/lib/admin/data";
import { listContacts } from "@/lib/imports/data";
import { sourceText } from "@/lib/imports/format";

export const metadata = { title: "Contacts" };

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

// Step 6: read-only list of sample contacts. The database shows each person only the organizations
// where they have contacts.read (administrators and CASWJ staff see all).
export default async function ContactsPage({ searchParams }: { searchParams: Promise<{ org?: string }> }) {
  const s = await searchParams;
  const org = s.org && UUID.test(s.org) ? s.org : undefined;
  const [access, contacts, orgs] = await Promise.all([getAccess(), listContacts(org), listOrgs()]);
  const isAdmin = Boolean(access?.is_admin);
  const readsAll = Boolean(access?.reads_all_orgs);

  return (
    <>
      <Breadcrumb items={[{ label: "Contacts" }]} />
      <div className="page-head">
        <h1>Contacts</h1>
        {isAdmin && (
          <Link href="/imports" className="btn btn-primary">
            Import contacts
          </Link>
        )}
      </div>
      <p className="hint">
        Sample adult contacts only. {isAdmin
          ? "Contacts are added by import."
          : readsAll
            ? "You can see contacts in every organization, read-only."
            : "You can see contacts for your own organization."}
      </p>

      <Form prefetch={false} action="/contacts" key={JSON.stringify(s)} className="filters" role="search">
        <div className="field">
          <label htmlFor="org">Organization</label>
          <select id="org" name="org" defaultValue={org ?? ""}>
            <option value="">All I can see</option>
            {orgs.map((o) => (
              <option key={o.id} value={o.id}>
                {o.short_name}
              </option>
            ))}
          </select>
        </div>
        <SubmitButton label="Filter" pendingLabel="Filtering…" className="btn btn-secondary" />
      </Form>

      <TableSearch tableId="contacts-table" label="Search name or email" />

      <div className="table-wrap">
        <table className="table" id="contacts-table">
          <caption className="visually-hidden">Contacts, {contacts.length} shown</caption>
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
                  {c.email && <div className="cell-sub">{c.email}</div>}
                </td>
                <td className="cell-nowrap">{c.phone ?? <Dash />}</td>
                <td>{c.city_of_residence ?? <Dash />}</td>
                <td>{c.category ?? <Dash />}</td>
                <td>{c.organization}</td>
                <td className="cell-sub">{sourceText(c)}</td>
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
      <span className="cell-missing" aria-hidden="true">
        –
      </span>
      <span className="visually-hidden">None</span>
    </>
  );
}
