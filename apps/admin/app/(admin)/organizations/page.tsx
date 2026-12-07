import Link from "next/link";
import { listOrgs } from "@/lib/admin/data";
import { Breadcrumb } from "@/components/Breadcrumb";
import { Badge } from "@/components/Notice";

export const metadata = { title: "Organizations" };

export default async function OrganizationsPage() {
  const orgs = await listOrgs();
  return (
    <>
      <Breadcrumb items={[{ label: "Organizations" }]} />
      <h1>Organizations</h1>
      <p className="hint">The Cultural Arts Society of West Jordan and its artistic organizations.</p>
      <div className="table-wrap">
        <table className="table">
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
