import { redirect } from "next/navigation";
import { cardClass, fieldClass, hintClass, tableWrapClass, selectClass, tableClass } from "@mc/portal-core/ui-classes";
import { Breadcrumb } from "@mc/portal-core/components/Breadcrumb";
import { Notice } from "@mc/portal-core/components/Notice";
import { SubmitButton } from "@mc/portal-core/components/SubmitButton";
import { ViewAsRoleForm } from "@/components/ViewAsRoleForm";
import { getAccess } from "@/lib/data/client";
import { getDb } from "@mc/db";
import { listRoles } from "@mc/portal-core/admin/data";
import { utahDateTime } from "@mc/portal-core/annual/format";
import { startViewAsPerson } from "./actions";
import { stackFormClass } from "@mc/portal-core/ui-annual";

export const metadata = { title: "View as" };

function asIso(value: Date | string) {
  return value instanceof Date ? value.toISOString() : String(value);
}

// View as (issue #22, administrators): see the portal as a role in an organization or as a person, with the
// database applying exactly that role's or person's rules.
export default async function ViewAsPage({ searchParams }: { searchParams: Promise<{ role?: string; msg?: string }> }) {
  const s = await searchParams;
  const access = await getAccess();
  if (!access?.is_admin) redirect("/?msg=not-allowed");
  const db = getDb();
  const [roles, orgRows, users, sessions, emails, profiles] = await Promise.all([
    listRoles(),
    db.orm.platform.Organization.where((row) => row.active.eq(true)).all(),
    db.orm.auth.User.all(),
    db.orm.platform.ViewAsSession.all(),
    db.orm.platform.AllowedEmail.all(),
    db.orm.platform.UserProfile.all(),
  ]);
  const viewable = roles.filter((r) => r.active && !r.permissions.includes("system.admin"))
    .map((r) => ({ id: r.id, name: r.name, scope: r.scope as "ao" | "society" }));
  const orgs = [...orgRows]
    .sort((a, b) => (a.kind === b.kind ? a.name.localeCompare(b.name) : a.kind < b.kind ? 1 : -1))
    .map((o) => ({ id: o.id, name: String(o.name), short_name: o.shortName, kind: o.kind }));
  const profileName = Object.fromEntries(profiles.map((p) => [p.userId, p.displayName]));
  const canSignIn = new Set(emails.filter((e) => !e.revokedAt).map((e) => e.userId));
  const people = [...users]
    .map((u) => ({ id: u.id, display_name: profileName[u.id] || u.name }))
    .filter((p) => canSignIn.has(p.id) && p.id !== access.person_id)
    .sort((a, b) => a.display_name.localeCompare(b.display_name));
  const sessionRows = [...sessions]
    .sort((a, b) => new Date(b.startedAt).getTime() - new Date(a.startedAt).getTime())
    .slice(0, 20)
    .map((x) => ({
      id: x.id,
      mode: x.mode,
      label: x.label,
      writable: x.writable,
      environment: x.environment,
      started_at: asIso(x.startedAt),
      expires_at: asIso(x.expiresAt),
      ended_at: x.endedAt ? asIso(x.endedAt) : null,
      end_reason: x.endReason,
      admin_id: x.adminId,
    }));
  const ended = (x: (typeof sessionRows)[number]) => x.ended_at
    ? `${x.end_reason === "signed_out" ? "Signed out" : x.end_reason === "replaced" ? "Replaced by another view" : "Stopped"} ${utahDateTime(x.ended_at)}`
    : new Date(x.expires_at) < new Date() ? `Ended at ${utahDateTime(x.expires_at)} (60 minutes)` : "Active";
  const adminIds = [...new Set(sessionRows.map((x) => x.admin_id))];
  const names = Object.fromEntries(
    users.filter((u) => adminIds.includes(u.id)).map((u) => [u.id, profileName[u.id] || u.name]),
  );

  return (
    <>
      <Breadcrumb items={[{ href: "/roles", label: "Roles" }, { label: "View as" }]} />
      <h1>View as</h1>
      <p data-ui="hint" className={hintClass}>
        See the portal exactly as a role or a person would: the database applies their rules, not yours. A banner shows on every page with
        Stop viewing; it also ends after 60 minutes or when you sign out. Viewing as a person is always read only. Viewing as a role is read
        only on the live portal; on the dev site, changes go through as a hidden stand-in so you can try whole steps with sample data.
      </p>
      <Notice msg={s.msg} />

      <section data-ui="card" className={cardClass} aria-labelledby="va-role-h">
        <h2 id="va-role-h">A role in an organization</h2>
        <ViewAsRoleForm roles={viewable} orgs={orgs} initialRole={s.role} />
      </section>

      <section data-ui="card" className={cardClass} aria-labelledby="va-person-h">
        <h2 id="va-person-h">A person</h2>
        <form action={startViewAsPerson} className={stackFormClass}>
          <div data-ui="field" className={fieldClass}>
            <label htmlFor="va-person">Person</label>
            <select id="va-person" name="person" required defaultValue="" className={selectClass}>
              <option value="" disabled>Choose a person</option>
              {people.map((p) => <option key={p.id} value={p.id}>{p.display_name}</option>)}
            </select>
            <p data-ui="hint" className={hintClass}>People with portal access. Administrators cannot be viewed as.</p>
          </div>
          <SubmitButton label="View as this person" pendingLabel="Starting…" />
        </form>
      </section>

      <section data-ui="card" className={cardClass} aria-labelledby="va-hist-h">
        <h2 id="va-hist-h">Recent views</h2>
        {sessionRows.length === 0 ? <p>None yet.</p> : (
          <div data-ui="table-wrap" className={tableWrapClass}>
            <table className={tableClass} data-ui="table">
              <thead><tr><th scope="col">Administrator</th><th scope="col">Viewed as</th><th scope="col">Changes</th><th scope="col">Started</th><th scope="col">Ended</th></tr></thead>
              <tbody>
                {sessionRows.map((x) => (
                  <tr key={x.id}>
                    <td>{names[x.admin_id] ?? "An administrator"}</td>
                    <td>{x.mode === "role" ? `Role: ${x.label}` : `Person: ${x.label}`}</td>
                    <td>{x.writable ? `Allowed (${x.environment})` : "Read only"}</td>
                    <td>{utahDateTime(x.started_at)}</td>
                    <td>{ended(x)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </>
  );
}
