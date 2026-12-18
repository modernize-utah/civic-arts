import Link from "next/link";
import { hintClass, tableWrapClass, tableClass } from "@mc/portal-core/ui-classes";
import { listOrgs } from "@mc/portal-core/admin/data";
import { Breadcrumb } from "@mc/portal-core/components/Breadcrumb";
import { Badge } from "@mc/portal-core/components/Notice";

export const metadata = { title: "Organizations" };

export default async function OrganizationsPage() {
  const orgs = await listOrgs();
  return (
    <>
      <Breadcrumb items={[{ label: "Organizations" }]} />
      <h1>Organizations</h1>
      <p data-ui="hint" className={hintClass}>The Cultural Arts Society of West Jordan and its artistic organizations.</p>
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
