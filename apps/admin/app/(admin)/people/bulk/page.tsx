import Form from "next/form";
import { fieldClass, formActionsClass, formGridClass, hintClass, sectionClass, selectClass, inputClass, plainListClass, cellSubClass } from "@mc/portal-core/ui-classes";
import { buttonVariants } from "@mc/ui";
import Link from "next/link";
import { Breadcrumb } from "@/components/Breadcrumb";
import { redirect } from "next/navigation";
import { getAccess } from "@/lib/data/client";
import { listOrgs, listPeople, listRoles } from "@mc/portal-core/admin/data";
import { findOrgByRoute, orgRouteKey } from "@mc/portal-core/org-slug";
import { Notice } from "@mc/portal-core/components/Notice";
import { formatDay } from "@mc/portal-core/admin/history";
import { SubmitButton } from "@mc/portal-core/components/SubmitButton";
import { bulkAssign } from "../actions";

export const metadata = { title: "Bulk assign" };

// Step 1 (GET): choose role, organization, start date, and see who is included. Step 2: save all or nothing.
export default async function BulkPage({
  searchParams,
}: {
  searchParams: Promise<{ id?: string | string[]; organization_id?: string; role_id?: string; starts_on?: string; msg?: string }>;
}) {
  const s = await searchParams;
  const access = await getAccess();
  if (!access?.is_admin) redirect("/people?msg=not-allowed");
  const ids = new Set([s.id ?? []].flat());
  const [people, orgs, roles] = await Promise.all([listPeople(), listOrgs(), listRoles()]);
  const chosen = people.filter((p) => ids.has(p.id));
  if (chosen.length === 0) redirect("/people?msg=invalid");

  const org = findOrgByRoute(orgs, s.organization_id);
  const role = roles.find((r) => r.id === s.role_id);
  const ready = Boolean(org && role);
  const already = (pid: string) =>
    chosen
      .find((p) => p.id === pid)
      ?.memberships.some((m) => m.organization_id === org?.id && m.role_id === role?.id && m.status !== "ended");

  return (
    <>
      <Breadcrumb items={[{ href: "/people", label: "People" }, { label: "Bulk assign" }]} />
      <h1>Bulk assign</h1>
      <Notice msg={s.msg} />

      <Form prefetch={false} action="/people/bulk" key={JSON.stringify(s)} data-ui="form form-grid" className={formGridClass}>
        {chosen.map((p) => (
          <input key={p.id} type="hidden" name="id" value={p.id} />
        ))}
        <div data-ui="field" className={fieldClass}>
          <label htmlFor="org">Organization</label>
          <select id="org" name="organization_id" required defaultValue={org ? orgRouteKey(org) : ""} className={selectClass}>
            <option value="" disabled>
              Choose
            </option>
            {orgs.filter((o) => o.active).map((o) => (
              <option key={o.id} value={orgRouteKey(o)}>
                {o.name}
              </option>
            ))}
          </select>
        </div>
        <div data-ui="field" className={fieldClass}>
          <label htmlFor="role">Role</label>
          <select id="role" name="role_id" required defaultValue={s.role_id ?? ""} className={selectClass}>
            <option value="" disabled>
              Choose
            </option>
            {roles.filter((r) => r.active).map((r) => (
              <option key={r.id} value={r.id}>
                {r.name}
              </option>
            ))}
          </select>
        </div>
        <div data-ui="field" className={fieldClass}>
          <label htmlFor="start">Start date</label>
          <input id="start" type="date" name="starts_on" defaultValue={s.starts_on ?? ""} aria-describedby="start-hint" className={inputClass} />
          <p id="start-hint" data-ui="hint" className={hintClass}>
            Leave blank for today.
          </p>
        </div>
        <div data-ui="form-actions" className={formActionsClass}>
          <SubmitButton label="Preview" pendingLabel="Loading preview…" variant="outline" />
        </div>
      </Form>

      <section aria-labelledby="preview-h" data-ui="section" className={sectionClass}>
        <h2 id="preview-h">
          {ready
            ? `Preview: ${role!.name}, ${org!.name}, starting ${s.starts_on ? formatDay(s.starts_on) : "today"}`
            : `${chosen.length} people selected`}
        </h2>
        <ul className={plainListClass}>
          {chosen.map((p) => (
            <li key={p.id}>
              {p.display_name}
              {ready && already(p.id) && <span className={cellSubClass}> (already in this role, will be skipped)</span>}
            </li>
          ))}
        </ul>
        {ready && (
          <form action={bulkAssign} data-ui="form-actions" className={formActionsClass}>
            {chosen.map((p) => (
              <input key={p.id} type="hidden" name="person_id" value={p.id} />
            ))}
            <input type="hidden" name="organization_id" value={org!.id} />
            <input type="hidden" name="role_id" value={role!.id} />
            <input type="hidden" name="starts_on" value={s.starts_on ?? ""} />
            <SubmitButton label="Save all" pendingLabel="Saving…" />
            <Link href="/people" className={buttonVariants({ variant: "outline" })}>
              Cancel
            </Link>
          </form>
        )}
      </section>
    </>
  );
}
