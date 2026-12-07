"use client";

import Link from "next/link";
import { useActionState } from "react";
import { Notice } from "@/components/Notice";
import { SubmitButton } from "@/components/SubmitButton";
import { registerPerson, type RegisterState } from "../actions";

type Option = { id: string; name: string };

// The Register form. After a refusal it shows the message and keeps everything that was typed.
// The key on the form makes React reset the fields to the returned values after each attempt.
// On production there are no sample records, so the Sample record box is left out (unticked).
export function RegisterForm({ orgs, roles, production }: { orgs: Option[]; roles: Option[]; production: boolean }) {
  const [state, action] = useActionState<RegisterState, FormData>(registerPerson, {});
  const v = state.values;
  const checked = (k: string) => (v ? v[k] === "on" : true);

  return (
    <>
      {state.msg === "duplicate" && state.existing ? (
        <Notice>
          <p>
            Not saved. That email already belongs to{" "}
            <Link href={`/people/${state.existing.id}`}>{state.existing.name}</Link>.
          </p>
        </Notice>
      ) : (
        <Notice msg={state.msg} />
      )}
      <p className="hint">Adults only. Never register youth participants; youth data is aggregate counts only.</p>

      <form action={action} className="form form-grid" key={JSON.stringify(v ?? {})}>
        <div className="field">
          <label htmlFor="display_name">Name</label>
          <input id="display_name" name="display_name" required autoComplete="off" defaultValue={v?.display_name} />
        </div>
        <div className="field">
          <label htmlFor="email">Email</label>
          <input
            id="email"
            name="email"
            type="email"
            required
            autoComplete="off"
            defaultValue={v?.email}
            aria-invalid={state.msg === "duplicate" || undefined}
          />
        </div>
        <div className="field">
          <label htmlFor="city">City of residence (optional)</label>
          <input id="city" name="city_of_residence" autoComplete="off" defaultValue={v?.city_of_residence} />
        </div>

        <fieldset className="field">
          <legend>First membership</legend>
          <div className="form-grid">
            <div className="field">
              <label htmlFor="org">Organization</label>
              <select id="org" name="organization_id" required defaultValue={v?.organization_id ?? ""}>
                <option value="" disabled>
                  Choose
                </option>
                {orgs.map((o) => (
                  <option key={o.id} value={o.id}>
                    {o.name}
                  </option>
                ))}
              </select>
            </div>
            <div className="field">
              <label htmlFor="role">Role</label>
              <select id="role" name="role_id" required defaultValue={v?.role_id ?? ""}>
                <option value="" disabled>
                  Choose
                </option>
                {roles.map((r) => (
                  <option key={r.id} value={r.id}>
                    {r.name}
                  </option>
                ))}
              </select>
            </div>
            <div className="field">
              <label htmlFor="starts_on">Start date</label>
              <input id="starts_on" name="starts_on" type="date" aria-describedby="start-hint" defaultValue={v?.starts_on} />
              <p id="start-hint" className="hint">
                Leave blank for today.
              </p>
            </div>
          </div>
        </fieldset>

        <div className="check">
          <input id="can_sign_in" name="can_sign_in" type="checkbox" defaultChecked={checked("can_sign_in")} />
          <label htmlFor="can_sign_in">Give portal access now (they can sign in with an emailed code)</label>
        </div>
        {!production && (
          <div className="check">
            <input id="is_sample" name="is_sample" type="checkbox" defaultChecked={checked("is_sample")} />
            <label htmlFor="is_sample">Sample record (leave checked in development; uncheck only for an approved real reviewer)</label>
          </div>
        )}

        <div className="form-actions">
          <SubmitButton label="Register" pendingLabel="Registering…" />
          <Link href="/people" className="btn btn-secondary">
            Cancel
          </Link>
        </div>
      </form>
    </>
  );
}
