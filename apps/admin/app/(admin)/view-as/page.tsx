import { redirect } from "next/navigation";
import { Breadcrumb } from "@/components/Breadcrumb";
import { Notice } from "@/components/Notice";
import { SubmitButton } from "@/components/SubmitButton";
import { ViewAsRoleForm } from "@/components/ViewAsRoleForm";
import { createClient, getAccess } from "@/lib/data/client";
import { listRoles } from "@/lib/admin/data";
import { utahDateTime } from "@/lib/annual/format";
import { startViewAsPerson } from "./actions";

export const metadata = { title: "View as" };

type Session = { id: string; mode: string; label: string; writable: boolean; environment: string; started_at: string; expires_at: string; ended_at: string | null; end_reason: string | null; admin_id: string };

// View as (issue #22, administrators): see the portal as a role in an organization or as a person, with the
// database applying exactly that role's or person's rules.
export default async function ViewAsPage({ searchParams }: { searchParams: Promise<{ role?: string; msg?: string }> }) {
  const s = await searchParams;
  const access = await getAccess();
  if (!access?.is_admin) redirect("/?msg=not-allowed");
  const db = await createClient();
  const [roles, orgsRes, peopleRes, sessionsRes, emailsRes] = await Promise.all([
    listRoles(),
    db.from("organizations").select("id, name, short_name, kind").eq("active", true).order("kind", { ascending: false }).order("name"),
    db.from("people").select("id, display_name").order("display_name"),
    db.from("view_as_sessions").select("id, mode, label, writable, environment, started_at, expires_at, ended_at, end_reason, admin_id").order("started_at", { ascending: false }).limit(20),
    db.from("allowed_emails").select("person_id").is("revoked_at", null),
  ]);
  const viewable = roles.filter((r) => r.active && !r.permissions.includes("system.admin"))
    .map((r) => ({ id: r.id, name: r.name, scope: r.scope as "ao" | "society" }));
  const orgs = (orgsRes.data ?? []) as { id: string; name: string; short_name: string; kind: string }[];
  const canSignIn = new Set(((emailsRes.data ?? []) as { person_id: string }[]).map((e) => e.person_id));
  const people = ((peopleRes.data ?? []) as { id: string; display_name: string }[]).filter((p) => canSignIn.has(p.id) && p.id !== access.person_id);
  const sessions = (sessionsRes.data ?? []) as Session[];
  const ended = (x: Session) => x.ended_at
    ? `${x.end_reason === "signed_out" ? "Signed out" : x.end_reason === "replaced" ? "Replaced by another view" : "Stopped"} ${utahDateTime(x.ended_at)}`
    : new Date(x.expires_at) < new Date() ? `Ended at ${utahDateTime(x.expires_at)} (60 minutes)` : "Active";
  const names = Object.fromEntries(((await db.from("people").select("id, display_name").in("id", [...new Set(sessions.map((x) => x.admin_id))])).data ?? []).map((p) => [p.id, p.display_name]));

  return (
    <>
      <Breadcrumb items={[{ href: "/roles", label: "Roles" }, { label: "View as" }]} />
      <h1>View as</h1>
      <p className="hint">
        See the portal exactly as a role or a person would: the database applies their rules, not yours. A banner shows on every page with
        Stop viewing; it also ends after 60 minutes or when you sign out. Viewing as a person is always read only. Viewing as a role is read
        only on the live portal; on the dev site, changes go through as a hidden stand-in so you can try whole steps with sample data.
      </p>
      <Notice msg={s.msg} />

      <section className="card" aria-labelledby="va-role-h">
        <h2 id="va-role-h">A role in an organization</h2>
        <ViewAsRoleForm roles={viewable} orgs={orgs} initialRole={s.role} />
      </section>

      <section className="card" aria-labelledby="va-person-h">
        <h2 id="va-person-h">A person</h2>
        <form action={startViewAsPerson} className="stack-form">
          <div className="field">
            <label htmlFor="va-person">Person</label>
            <select id="va-person" name="person" required defaultValue="">
              <option value="" disabled>Choose a person</option>
              {people.map((p) => <option key={p.id} value={p.id}>{p.display_name}</option>)}
            </select>
            <p className="hint">People with portal access. Administrators cannot be viewed as.</p>
          </div>
          <SubmitButton label="View as this person" pendingLabel="Starting…" />
        </form>
      </section>

      <section className="card" aria-labelledby="va-hist-h">
        <h2 id="va-hist-h">Recent views</h2>
        {sessions.length === 0 ? <p>None yet.</p> : (
          <div className="table-wrap">
            <table className="table">
              <thead><tr><th scope="col">Administrator</th><th scope="col">Viewed as</th><th scope="col">Changes</th><th scope="col">Started</th><th scope="col">Ended</th></tr></thead>
              <tbody>
                {sessions.map((x) => (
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
