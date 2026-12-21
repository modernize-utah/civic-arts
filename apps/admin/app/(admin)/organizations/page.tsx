import Link from "next/link";
import { fieldClass, formGridClass, hintClass, inputClass, selectClass, tableWrapClass, tableClass } from "@mc/portal-core/ui-classes";
import { listOrgs } from "@mc/portal-core/admin/data";
import { Breadcrumb } from "@mc/portal-core/components/Breadcrumb";
import { Badge } from "@mc/portal-core/components/Notice";
import { SubmitButton } from "@mc/portal-core/components/SubmitButton";
import { createOrganizationAction } from "./actions";

export const metadata = { title: "Organizations" };

export default async function OrganizationsPage({ searchParams }: { searchParams: Promise<{ error?: string }> }) {
  const [{ error }, orgs] = await Promise.all([searchParams, listOrgs()]);
  return (
    <>
      <Breadcrumb items={[{ label: "Organizations" }]} />
      <h1>Organizations</h1>
      <p data-ui="hint" className={hintClass}>Organizations in the selected tenant.</p>
      {error ? <p className="border-l-4 border-pink bg-pink/10 px-3 py-2">{error}</p> : null}
      <form action={createOrganizationAction} data-ui="form form-grid" className={formGridClass}>
        <div data-ui="field" className={fieldClass}>
          <label htmlFor="name">Name</label>
          <input id="name" name="name" required autoComplete="off" className={inputClass} />
        </div>
        <div data-ui="field" className={fieldClass}>
          <label htmlFor="short_name">Short name</label>
          <input id="short_name" name="short_name" required autoComplete="off" className={inputClass} />
        </div>
        <div data-ui="field" className={fieldClass}>
          <label htmlFor="kind">Type</label>
          <select id="kind" name="kind" defaultValue="ao" className={selectClass}>
            <option value="ao">Artistic organization</option>
            <option value="society">Society</option>
          </select>
        </div>
        <div data-ui="form-actions">
          <SubmitButton label="Create organization" pendingLabel="Creating…" />
        </div>
      </form>
      <div data-ui="table-wrap" className={tableWrapClass}>
        <table className={tableClass} data-ui="table">
          <thead>
            <tr>
              <th scope="col">Name</th>
              <th scope="col">Short name</th>
              <th scope="col">Type</th>
              <th scope="col">Status</th>
            </tr>
          </thead>
          <tbody>
            {orgs.map((o) => (
              <tr key={o.id}>
                <td>{o.kind === "ao" ? <Link href={`/organizations/${encodeURIComponent(o.short_name)}/profile`}>{o.name}</Link> : o.name}</td>
                <td>{o.short_name}</td>
                <td>{o.kind === "society" ? "Society" : "Artistic organization"}</td>
                <td>
                  <Badge tone={o.active ? "good" : "muted"}>{o.active ? "Active" : "Inactive"}</Badge>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </>
  );
}
