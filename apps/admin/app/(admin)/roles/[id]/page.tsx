import Link from "next/link";
import { Breadcrumb } from "@/components/Breadcrumb";
import { notFound, redirect } from "next/navigation";
import { createClient, getAccess } from "@/lib/data/client";
import { listPermissions, listRoles } from "@/lib/admin/data";
import { Notice } from "@/components/Notice";
import { SubmitButton } from "@/components/SubmitButton";
import { saveRole } from "../actions";
import { saveReminderTicks } from "../../reminders/actions";

export const metadata = { title: "Role" };

export default async function RolePage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ msg?: string }>;
}) {
  const { id } = await params;
  const { msg } = await searchParams;
  const access = await getAccess();
  if (!access?.is_admin) redirect("/roles?msg=not-allowed");
  const [roles, permissions] = await Promise.all([listRoles(), listPermissions()]);
  const isNew = id === "new";
  const role = isNew ? null : roles.find((r) => r.id === id);
  if (!isNew && !role) notFound();
  // Email reminders Part 1 (criterion 5): which reminder types this role receives.
  const ticked = isNew ? new Set<string>() : new Set(
    ((await (await createClient()).from("reminder_ticks").select("reminder_type").eq("role_id", id)).data ?? []).map((t) => t.reminder_type as string),
  );

  return (
    <>
      <Breadcrumb items={[{ href: "/roles", label: "Roles" }, { label: isNew ? "Create a role" : role!.name }]} />
      <h1>{isNew ? "Create a role" : role!.name}</h1>
      <Notice msg={msg} />

      <form action={saveRole} className="form form-grid">
        <input type="hidden" name="id" value={role?.id ?? ""} />
        <input type="hidden" name="expected" value={role?.updated_at ?? ""} />
        <div className="field">
          <label htmlFor="name">Name</label>
          <input id="name" name="name" required defaultValue={role?.name ?? ""} />
        </div>
        <div className="field">
          <label htmlFor="description">Description (optional)</label>
          <input id="description" name="description" defaultValue={role?.description ?? ""} />
        </div>
        <div className="field">
          <label htmlFor="scope">Applies to</label>
          <select id="scope" name="scope" defaultValue={role?.scope ?? "ao"}>
            <option value="ao">Artistic organizations</option>
            <option value="society">CASWJ</option>
          </select>
        </div>

        <fieldset className="field">
          <legend>What this role can do</legend>
          {permissions.map((p) => (
            <div className="check" key={p.key}>
              <input
                id={`perm-${p.key}`}
                type="checkbox"
                name="permissions"
                value={p.key}
                defaultChecked={role?.permissions.includes(p.key) ?? false}
              />
              <label htmlFor={`perm-${p.key}`}>{p.description}</label>
            </div>
          ))}
          <p className="hint">Changes apply to everyone with this role on their next page load.</p>
        </fieldset>

        <div className="check">
          <input id="active" name="active" type="checkbox" defaultChecked={role?.active ?? true} />
          <label htmlFor="active">Active (an inactive role grants nothing; roles in use cannot be deleted)</label>
        </div>

        <div className="form-actions">
          <SubmitButton label={isNew ? "Create role" : "Save role"} pendingLabel="Saving…" />
          <Link href="/roles" className="btn btn-secondary">
            Cancel
          </Link>
        </div>
      </form>

      {!isNew && (
        <section className="section" aria-labelledby="reminders-h" id="reminders">
          <h2 id="reminders-h">Reminder emails</h2>
          <p className="hint">
            People with this role get the ticked reminder emails for the organization where they hold it, while their membership
            and sign-in email are active. Reminder emails can be paused for everyone in <Link href="/reminders/settings">Reminder settings</Link>.
          </p>
          <form action={saveReminderTicks} className="form">
            <input type="hidden" name="role_id" value={role!.id} />
            <input type="hidden" name="scope" value={role!.scope} />
            <fieldset className="field">
              <legend>This role gets</legend>
              {/* AO reminders reach people through their AO memberships; the weekly summary goes to administrators, whose role is CASWJ-wide. */}
              {(role!.scope === "ao"
                ? ([["checkin", "Monthly check-in reminders"], ["annual", "Annual report section reminders"]] as const)
                : ([["weekly", "The weekly administrator summary (administrators only)"]] as const)
              ).map((entry) => {
                const [t, label] = entry as readonly [string, string];
                return (
                <div className="check" key={t}>
                  <input id={`rem-${t}`} type="checkbox" name="types" value={t} defaultChecked={ticked.has(t)} />
                  <label htmlFor={`rem-${t}`}>{label}</label>
                </div>
                );
              })}
            </fieldset>
            <div className="form-actions">
              <SubmitButton label="Save reminder emails" pendingLabel="Saving…" className="btn btn-secondary" />
            </div>
          </form>
        </section>
      )}
    </>
  );
}
