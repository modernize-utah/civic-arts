import Link from "next/link";
import { hintClass, tableWrapClass, tableClass, cellSubClass } from "@mc/portal-core/ui-classes";
import { rowEditTdClass, rowEditThClass } from "@mc/portal-core/ui-misc";
import { buttonVariants, iconButtonClassName } from "@mc/ui";
import { Pencil } from "lucide-react";
import { Breadcrumb } from "@mc/portal-core/components/Breadcrumb";
import { getAccess } from "@/lib/data/client";
import { listPermissions, listRoles } from "@mc/portal-core/admin/data";
import { Badge, Notice } from "@mc/portal-core/components/Notice";

export const metadata = { title: "Roles" };

export default async function RolesPage({ searchParams }: { searchParams: Promise<{ msg?: string }> }) {
  const { msg } = await searchParams;
  const [access, roles, permissions] = await Promise.all([getAccess(), listRoles(), listPermissions()]);
  const isAdmin = Boolean(access?.is_admin);
  const describe = Object.fromEntries(permissions.map((p) => [p.key, p.description]));

  return (
    <>
      <Breadcrumb items={[{ label: "Roles" }]} />
      <div className="mb-6 flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <h1>Roles</h1>
        {isAdmin && (
          <Link href="/roles/new" className={buttonVariants({ variant: "default" })}>
            Create a role
          </Link>
        )}
      </div>
      <Notice msg={msg} />
      <p data-ui="hint" className={hintClass}>What each role can do in the portal. Permissions come from a fixed list.</p>
      {isAdmin && (
        <p>
          <Link href="/view-as">View as a role or a person</Link> to check what a role gets after you change it.
        </p>
      )}
      <div data-ui="table-wrap" className={tableWrapClass}>
        <table className={tableClass} data-ui="table">
          <thead>
            <tr>
              <th scope="col">Role</th>
              <th scope="col">Applies to</th>
              <th scope="col">Can</th>
              <th scope="col">Status</th>
              {isAdmin && (
                <th scope="col" className={rowEditThClass}>
                  <span className="sr-only">Edit</span>
                </th>
              )}
            </tr>
          </thead>
          <tbody>
            {roles.map((r) => (
              <tr key={r.id}>
                <td>
                  {isAdmin ? <Link href={`/roles/${r.id}`}>{r.name}</Link> : r.name}
                  {r.description && <div className={cellSubClass}>{r.description}</div>}
                  {isAdmin && r.active && !r.permissions.includes("system.admin") && (
                    <div className={cellSubClass}><Link href={`/view-as?role=${r.id}`}>View as {r.name}</Link></div>
                  )}
                </td>
                <td>{r.scope === "society" ? "CASWJ" : "Artistic organizations"}</td>
                <td>{r.permissions.length ? r.permissions.map((k) => describe[k] ?? k).join("; ") : "Nothing yet"}</td>
                <td>
                  <Badge tone={r.active ? "good" : "muted"}>{r.active ? "Active" : "Inactive"}</Badge>
                </td>
                {isAdmin && (
                  <td className={rowEditTdClass}>
                    <Link href={`/roles/${r.id}`} className={iconButtonClassName} aria-label={`Edit ${r.name}`} title="Edit">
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
