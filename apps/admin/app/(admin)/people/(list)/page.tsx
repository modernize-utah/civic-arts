import Form from "next/form";
import { SubmitButton } from "@/components/SubmitButton";
import Link from "next/link";
import { Pencil } from "lucide-react";
import { Breadcrumb } from "@/components/Breadcrumb";
import { getAccess } from "@/lib/data/client";
import {
  listOrgs,
  listPeople,
  listRoles,
  MEMBERSHIP_STATUS_LABEL,
  overallStatus,
  PORTAL_ACCESS_LABEL,
  type PersonView,
} from "@/lib/admin/data";
import { Badge, Notice } from "@/components/Notice";
import { TableSearch } from "@/components/TableSearch";

export const metadata = { title: "People" };

type Search = { org?: string; role?: string; status?: string; msg?: string; added?: string; skipped?: string };

const accessTone = { active: "good", not_signed_in: "muted", none: "muted", revoked: "bad" } as const;
const statusTone = { active: "good", suspended: "warn", upcoming: "muted", ended: "muted", none: "muted" } as const;

function matches(p: PersonView, s: Search) {
  if (s.org && !p.memberships.some((m) => m.organization_id === s.org && m.status !== "ended")) return false;
  if (s.role && !p.memberships.some((m) => m.role_id === s.role && m.status !== "ended")) return false;
  if (s.status) {
    if (["revoked", "none", "not_signed_in"].includes(s.status)) return p.portal_access === s.status;
    return overallStatus(p) === s.status;
  }
  return true;
}

export default async function PeoplePage({ searchParams }: { searchParams: Promise<Search> }) {
  const s = await searchParams;
  const [access, people, orgs, roles] = await Promise.all([getAccess(), listPeople(), listOrgs(), listRoles()]);
  const isAdmin = Boolean(access?.is_admin);
  const readsAll = Boolean(access?.reads_all_orgs);
  const shown = people.filter((p) => matches(p, s));
  const skippedIds = (s.skipped ?? "").split(",").filter(Boolean);
  const skippedNames = people.filter((p) => skippedIds.includes(p.id)).map((p) => p.display_name);

  return (
    <>
      <Breadcrumb items={[{ label: "People" }]} />
      <div className="page-head">
        <h1>People</h1>
        {isAdmin && (
          <Link href="/people/new" className="btn btn-primary">
            Register a person
          </Link>
        )}
      </div>

      {s.msg === "bulk" ? (
        <Notice>
          <p>
            Added {s.added ?? 0} {s.added === "1" ? "membership" : "memberships"}.
            {skippedNames.length > 0 && ` Skipped, already in that role: ${skippedNames.join(", ")}.`}
          </p>
        </Notice>
      ) : (
        <Notice msg={s.msg} />
      )}

      {!isAdmin && (
        <p className="hint">
          You can see people in {readsAll ? "every organization" : "your own organization"}. Only administrators can make changes.
        </p>
      )}

      <Form prefetch={false} action="/people" key={JSON.stringify(s)} className="filters" role="search">
        <div className="field">
          <label htmlFor="org">Organization</label>
          <select id="org" name="org" defaultValue={s.org ?? ""}>
            <option value="">All</option>
            {orgs.map((o) => (
              <option key={o.id} value={o.id}>
                {o.short_name}
              </option>
            ))}
          </select>
        </div>
        <div className="field">
          <label htmlFor="role">Role</label>
          <select id="role" name="role" defaultValue={s.role ?? ""}>
            <option value="">All</option>
            {roles.map((r) => (
              <option key={r.id} value={r.id}>
                {r.name}
              </option>
            ))}
          </select>
        </div>
        <div className="field">
          <label htmlFor="status">Status</label>
          <select id="status" name="status" defaultValue={s.status ?? ""}>
            <option value="">All</option>
            <option value="active">Active</option>
            <option value="suspended">Suspended</option>
            <option value="ended">Ended</option>
            {isAdmin && (
              <>
                <option value="not_signed_in">Not yet signed in</option>
                <option value="none">No portal access</option>
                <option value="revoked">Access revoked</option>
              </>
            )}
          </select>
        </div>
        <SubmitButton label="Filter" pendingLabel="Filtering…" className="btn btn-secondary" />
      </Form>

      <TableSearch tableId="people-table" label="Search name or email" />

      <Form prefetch={false} action="/people/bulk">
        <div className="table-wrap">
          <table className={isAdmin ? "table freeze-2" : "table"} id="people-table">
            <caption className="visually-hidden">People, {shown.length} shown</caption>
            <thead>
              <tr>
                {isAdmin && (
                  <th scope="col">
                    <span className="visually-hidden">Select for bulk assign</span>
                  </th>
                )}
                <th scope="col">Name</th>
                <th scope="col">Roles</th>
                <th scope="col">Status</th>
                {isAdmin && <th scope="col">Portal access</th>}
                {isAdmin && (
                  <th scope="col" className="row-edit">
                    <span className="visually-hidden">Edit</span>
                  </th>
                )}
              </tr>
            </thead>
            <tbody>
              {shown.map((p) => {
                const st = overallStatus(p);
                const current = p.memberships.filter((m) => m.status !== "ended");
                return (
                  <tr key={p.id} data-search={`${p.display_name} ${p.email}`.toLowerCase()}>
                    {isAdmin && (
                      <td>
                        <input
                          type="checkbox"
                          name="id"
                          value={p.id}
                          aria-label={`Select ${p.display_name}`}
                          className="row-check"
                        />
                      </td>
                    )}
                    <td>
                      <Link href={`/people/${p.id}`}>{p.display_name}</Link>
                      <div className="cell-sub">{p.email}</div>
                    </td>
                    <td>
                      {current.length === 0
                        ? (
                            <>
                              <span className="cell-missing" aria-hidden="true">
                                –
                              </span>
                              <span className="visually-hidden">None</span>
                            </>
                          )
                        : current.map((m) => `${m.role}, ${m.organization}`).join("; ")}
                    </td>
                    <td>
                      <Badge tone={statusTone[st]}>{st === "none" ? "No membership" : MEMBERSHIP_STATUS_LABEL[st]}</Badge>
                    </td>
                    {isAdmin && (
                      <td>
                        <Badge tone={accessTone[p.portal_access]}>{PORTAL_ACCESS_LABEL[p.portal_access]}</Badge>
                      </td>
                    )}
                    {isAdmin && (
                      <td className="row-edit">
                        <Link href={`/people/${p.id}`} className="icon-btn" aria-label={`Edit ${p.display_name}`} title="Edit">
                          <Pencil aria-hidden="true" focusable="false" />
                        </Link>
                      </td>
                    )}
                  </tr>
                );
              })}
              {shown.length === 0 && (
                <tr>
                  <td colSpan={isAdmin ? 6 : 3}>No people match.</td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
        {isAdmin && shown.length > 0 && (
          <p>
            <SubmitButton label="Bulk assign selected" pendingLabel="Opening…" className="btn btn-secondary" />
          </p>
        )}
      </Form>
    </>
  );
}
