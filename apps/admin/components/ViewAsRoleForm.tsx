"use client";

import { useState } from "react";
import { fieldClass, hintClass, selectClass } from "@mc/portal-core/ui-classes";
import { startViewAsRole } from "@/app/(admin)/view-as/actions";
import { SubmitButton } from "@mc/portal-core/components/SubmitButton";
import { stackFormClass } from "@mc/portal-core/ui-annual";

// View as a role (issue #22): the organization list follows the role (CASWJ for CASWJ roles, an artistic
// organization for AO roles), and Chair or Vice Chair applies to AO roles only.
const CHAIR = "00000000-0000-4000-8500-000000000001";
const VICE = "00000000-0000-4000-8500-000000000002";

export function ViewAsRoleForm({
  roles, orgs, initialRole,
}: {
  roles: { id: string; name: string; scope: "ao" | "society" }[];
  orgs: { id: string; name: string; short_name: string; kind: string }[];
  initialRole?: string;
}) {
  const [roleId, setRoleId] = useState(roles.some((r) => r.id === initialRole) ? initialRole! : "");
  const role = roles.find((r) => r.id === roleId);
  const choices = orgs.filter((o) => (role?.scope === "society" ? o.kind === "society" : o.kind === "ao"));
  return (
    <form action={startViewAsRole} className={stackFormClass}>
      <div data-ui="field" className={fieldClass}>
        <label htmlFor="va-role">Role</label>
        <select id="va-role" name="role" required value={roleId} onChange={(e) => setRoleId(e.target.value)} className={selectClass}>
          <option value="" disabled>Choose a role</option>
          {roles.map((r) => <option key={r.id} value={r.id}>{r.name}{r.scope === "society" ? " (CASWJ)" : ""}</option>)}
        </select>
        <p data-ui="hint" className={hintClass}>Administrator roles are not listed.</p>
      </div>
      {role && (
        <div data-ui="field" className={fieldClass}>
          <label htmlFor="va-org">Organization</label>
          <select id="va-org" name="org" required key={role.scope} defaultValue={choices.length === 1 ? choices[0].id : ""} className={selectClass}>
            {choices.length !== 1 && <option value="" disabled>Choose an organization</option>}
            {choices.map((o) => <option key={o.id} value={o.id}>{o.name}</option>)}
          </select>
        </div>
      )}
      {role?.scope === "ao" && (
        <div data-ui="field" className={fieldClass}>
          <label htmlFor="va-pos">Position (optional)</label>
          <select id="va-pos" name="position" defaultValue="" className={selectClass}>
            <option value="">None</option>
            <option value={CHAIR}>Chair</option>
            <option value={VICE}>Vice Chair</option>
          </select>
          <p data-ui="hint" className={hintClass}>Chair or Vice Chair approves and submits the annual report.</p>
        </div>
      )}
      <SubmitButton label="View as this role" pendingLabel="Starting…" />
    </form>
  );
}
