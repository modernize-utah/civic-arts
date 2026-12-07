import Link from "next/link";
import { Pencil } from "lucide-react";
import { Breadcrumb } from "@/components/Breadcrumb";
import { getAccess } from "@/lib/data/client";
import { listPermissions, listRoles } from "@/lib/admin/data";
import { Badge, Notice } from "@/components/Notice";

export const metadata = { title: "Roles" };

export default async function RolesPage({ searchParams }: { searchParams: Promise<{ msg?: string }> }) {
  const { msg } = await searchParams;
  const [access, roles, permissions] = await Promise.all([getAccess(), listRoles(), listPermissions()]);
  const isAdmin = Boolean(access?.is_admin);
  const describe = Object.fromEntries(permissions.map((p) => [p.key, p.description]));

  return (
    <>
      <Breadcrumb items={[{ label: "Roles" }]} />
      <div className="page-head">
        <h1>Roles</h1>
        {isAdmin && (
          <Link href="/roles/new" className="btn btn-primary">
            Create a role
          </Link>
        )}
      </div>
      <Notice msg={msg} />
      <p className="hint">What each role can do in the portal. Permissions come from a fixed list.</p>
      {isAdmin && (
        <p>
          <Link href="/view-as">View as a role or a person</Link> to check what a role gets after you change it.
        </p>
      )}
      <div className="table-wrap">
        <table className="table">
          <thead>
            <tr>
              <th scope="col">Role</th>
              <th scope="col">Applies to</th>
              <th scope="col">Can</th>
              <th scope="col">Status</th>
              {isAdmin && (
                <th scope="col" className="row-edit">
                  <span className="visually-hidden">Edit</span>
                </th>
              )}
            </tr>
          </thead>
          <tbody>
            {roles.map((r) => (
              <tr key={r.id}>
                <td>
                  {isAdmin ? <Link href={`/roles/${r.id}`}>{r.name}</Link> : r.name}
                  {r.description && <div className="cell-sub">{r.description}</div>}
                  {isAdmin && r.active && !r.permissions.includes("system.admin") && (
                    <div className="cell-sub"><Link href={`/view-as?role=${r.id}`}>View as {r.name}</Link></div>
                  )}
                </td>
                <td>{r.scope === "society" ? "CASWJ" : "Artistic organizations"}</td>
                <td>{r.permissions.length ? r.permissions.map((k) => describe[k] ?? k).join("; ") : "Nothing yet"}</td>
                <td>
                  <Badge tone={r.active ? "good" : "muted"}>{r.active ? "Active" : "Inactive"}</Badge>
                </td>
                {isAdmin && (
                  <td className="row-edit">
                    <Link href={`/roles/${r.id}`} className="icon-btn" aria-label={`Edit ${r.name}`} title="Edit">
                      <Pencil aria-hidden="true" focusable="false" />
                    </Link>
                  </td>
                )}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </>
  );
}
