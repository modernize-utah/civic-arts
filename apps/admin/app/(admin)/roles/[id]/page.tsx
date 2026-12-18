import Link from "next/link";
import { checkClass, fieldClass, fieldsetFieldClass, formActionsClass, formClass, formGridClass, hintClass, sectionClass, inputClass, selectClass, checkInputClass } from "@mc/portal-core/ui-classes";
import { buttonVariants } from "@mc/ui";
import { Breadcrumb } from "@mc/portal-core/components/Breadcrumb";
import { notFound, redirect } from "next/navigation";
import { getAccess } from "@/lib/data/client";
import { getDb } from "@mc/db";
import { listPermissions, listRoles } from "@mc/portal-core/admin/data";
import { Notice } from "@mc/portal-core/components/Notice";
import { SubmitButton } from "@mc/portal-core/components/SubmitButton";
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
  const ticked = isNew
    ? new Set<string>()
    : new Set(
        (await getDb().orm.portal.ReminderTick.where((row) => row.roleId.eq(id)).all()).map((tick) => tick.reminderType),
      );

  return (
    <>
      <Breadcrumb items={[{ href: "/roles", label: "Roles" }, { label: isNew ? "Create a role" : role!.name }]} />
      <h1>{isNew ? "Create a role" : role!.name}</h1>
      <Notice msg={msg} />

      <form action={saveRole} data-ui="form form-grid" className={formGridClass}>
        <input type="hidden" name="id" value={role?.id ?? ""} />
        <input type="hidden" name="expected" value={role?.updated_at ?? ""} />
        <div data-ui="field" className={fieldClass}>
          <label htmlFor="name">Name</label>
          <input id="name" name="name" required defaultValue={role?.name ?? ""} className={inputClass} />
        </div>
        <div data-ui="field" className={fieldClass}>
          <label htmlFor="description">Description (optional)</label>
          <input id="description" name="description" defaultValue={role?.description ?? ""} className={inputClass} />
        </div>
        <div data-ui="field" className={fieldClass}>
          <label htmlFor="scope">Applies to</label>
          <select id="scope" name="scope" defaultValue={role?.scope ?? "ao"} className={selectClass}>
            <option value="ao">Artistic organizations</option>
            <option value="society">CASWJ</option>
          </select>
        </div>

        <fieldset data-ui="field" className={fieldsetFieldClass}>
          <legend>What this role can do</legend>
          {permissions.map((p) => (
            <div data-ui="check" className={checkClass} key={p.key}>
              <input
                id={`perm-${p.key}`}
                type="checkbox"
                name="permissions"
                value={p.key}
                defaultChecked={role?.permissions.includes(p.key) ?? false} className={checkInputClass} />
              <label htmlFor={`perm-${p.key}`}>{p.description}</label>
            </div>
          ))}
          <p data-ui="hint" className={hintClass}>Changes apply to everyone with this role on their next page load.</p>
        </fieldset>

        <div data-ui="check" className={checkClass}>
          <input id="active" name="active" type="checkbox" defaultChecked={role?.active ?? true} className={checkInputClass} />
          <label htmlFor="active">Active (an inactive role grants nothing; roles in use cannot be deleted)</label>
        </div>

        <div data-ui="form-actions" className={formActionsClass}>
          <SubmitButton label={isNew ? "Create role" : "Save role"} pendingLabel="Saving…" />
          <Link href="/roles" className={buttonVariants({ variant: "outline" })}>
            Cancel
          </Link>
        </div>
      </form>

      {!isNew && (
        <section data-ui="section" className={sectionClass} aria-labelledby="reminders-h" id="reminders">
          <h2 id="reminders-h">Reminder emails</h2>
          <p data-ui="hint" className={hintClass}>
            People with this role get the ticked reminder emails for the organization where they hold it, while their membership
            and sign-in email are active. Reminder emails can be paused for everyone in <Link href="/reminders/settings">Reminder settings</Link>.
          </p>
          <form action={saveReminderTicks} data-ui="form" className={formClass}>
            <input type="hidden" name="role_id" value={role!.id} />
            <input type="hidden" name="scope" value={role!.scope} />
            <fieldset data-ui="field" className={fieldsetFieldClass}>
              <legend>This role gets</legend>
              {/* AO reminders reach people through their AO memberships; the weekly summary goes to administrators, whose role is CASWJ-wide. */}
              {(role!.scope === "ao"
                ? ([["checkin", "Monthly check-in reminders"], ["annual", "Annual report section reminders"]] as const)
                : ([["weekly", "The weekly administrator summary (administrators only)"]] as const)
              ).map((entry) => {
                const [t, label] = entry as readonly [string, string];
                return (
                <div data-ui="check" className={checkClass} key={t}>
                  <input id={`rem-${t}`} type="checkbox" name="types" value={t} defaultChecked={ticked.has(t)} className={checkInputClass} />
                  <label htmlFor={`rem-${t}`}>{label}</label>
                </div>
                );
              })}
            </fieldset>
            <div data-ui="form-actions" className={formActionsClass}>
              <SubmitButton label="Save reminder emails" pendingLabel="Saving…" variant="outline" />
            </div>
          </form>
        </section>
      )}
    </>
  );
}
