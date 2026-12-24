"use client";

import Link from "next/link";
import { checkClass, fieldClass, fieldsetFieldClass, formActionsClass, formGridClass, hintClass, inputClass, selectClass, checkInputClass } from "@mc/portal-core/ui-classes";
import { buttonVariants } from "@mc/ui";
import { useActionState } from "react";
import { Notice, ProblemMessage } from "@mc/portal-core/components/Notice";
import { SubmitButton } from "@mc/portal-core/components/SubmitButton";
import { useProblemToast } from "@mc/portal-core/components/useProblemToast";
import { registerPerson, type RegisterState } from "../actions";

type Option = { id: string; name: string };

// The Register form. After a refusal it shows the message and keeps everything that was typed.
// The key on the form makes React reset the fields to the returned values after each attempt.
// On production there are no sample records, so the Sample record box is left out (unticked).
export function RegisterForm({ orgs, roles, production }: { orgs: Option[]; roles: Option[]; production: boolean }) {
  const [state, action] = useActionState<RegisterState, FormData>(registerPerson, {});
  const v = state.values;
  const checked = (k: string) => (v ? v[k] === "on" : true);
  useProblemToast(
    state.msg,
    state.msg === "duplicate" && state.existing
      ? `Not saved. That email already belongs to ${state.existing.name}.`
      : undefined,
  );

  return (
    <>
      {state.msg === "duplicate" && state.existing ? (
        <ProblemMessage>
          <p>
            Not saved. That email already belongs to{" "}
            <Link href={`/people/${state.existing.id}`}>{state.existing.name}</Link>.
          </p>
        </ProblemMessage>
      ) : (
        <Notice msg={state.msg} />
      )}
      <p data-ui="hint" className={hintClass}>Adults only. Never register youth participants; youth data is aggregate counts only.</p>

      <form action={action} data-ui="form form-grid" className={formGridClass} key={JSON.stringify(v ?? {})}>
        <div data-ui="field" className={fieldClass}>
          <label htmlFor="display_name">Name</label>
          <input id="display_name" name="display_name" required autoComplete="off" defaultValue={v?.display_name} className={inputClass} />
        </div>
        <div data-ui="field" className={fieldClass}>
          <label htmlFor="email">Email</label>
          <input
            id="email"
            name="email"
            type="email"
            required
            autoComplete="off"
            defaultValue={v?.email}
            aria-invalid={state.msg === "duplicate" || undefined} className={inputClass} />
        </div>
        <div data-ui="field" className={fieldClass}>
          <label htmlFor="city">City of residence (optional)</label>
          <input id="city" name="city_of_residence" autoComplete="off" defaultValue={v?.city_of_residence} className={inputClass} />
        </div>

        <fieldset data-ui="field" className={fieldsetFieldClass}>
          <legend>First membership</legend>
          <div className="my-4 grid grid-cols-[repeat(auto-fit,minmax(240px,1fr))] items-start gap-4">
            <div data-ui="field" className={fieldClass}>
              <label htmlFor="org">Organization</label>
              <select id="org" name="organization_id" required defaultValue={v?.organization_id ?? ""} className={selectClass}>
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
            <div data-ui="field" className={fieldClass}>
              <label htmlFor="role">Role</label>
              <select id="role" name="role_id" required defaultValue={v?.role_id ?? ""} className={selectClass}>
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
            <div data-ui="field" className={fieldClass}>
              <label htmlFor="starts_on">Start date</label>
              <input id="starts_on" name="starts_on" type="date" aria-describedby="start-hint" defaultValue={v?.starts_on} className={inputClass} />
              <p id="start-hint" data-ui="hint" className={hintClass}>
                Leave blank for today.
              </p>
            </div>
          </div>
        </fieldset>

        <div data-ui="check" className={checkClass}>
          <input id="can_sign_in" name="can_sign_in" type="checkbox" defaultChecked={checked("can_sign_in")} className={checkInputClass} />
          <label htmlFor="can_sign_in">Give portal access now (they can sign in with an emailed code)</label>
        </div>
        {!production && (
          <div data-ui="check" className={checkClass}>
            <input id="is_sample" name="is_sample" type="checkbox" defaultChecked={checked("is_sample")} className={checkInputClass} />
            <label htmlFor="is_sample">Sample record (leave checked in development; uncheck only for an approved real reviewer)</label>
          </div>
        )}

        <div data-ui="form-actions" className={formActionsClass}>
          <SubmitButton label="Register" pendingLabel="Registering…" />
          <Link href="/people" className={buttonVariants({ variant: "outline" })}>
            Cancel
          </Link>
        </div>
      </form>
    </>
  );
}
