import { Breadcrumb } from "@mc/portal-core/components/Breadcrumb";
import { fieldClass, formGridClass, hintClass, inputClass, checkInputClass } from "@mc/portal-core/ui-classes";
import { Notice } from "@mc/portal-core/components/Notice";
import { SubmitButton } from "@mc/portal-core/components/SubmitButton";
import { getAccess } from "@/lib/data/client";
import { createService } from "../actions";

export const metadata = { title: "Register a service" };

export default async function NewServicePage({ searchParams }: { searchParams: Promise<{ msg?: string }> }) {
  const { msg } = await searchParams;
  const access = await getAccess();
  if (!access?.is_admin) {
    return (
      <>
        <Breadcrumb items={[{ href: "/services", label: "Services" }, { label: "Register" }]} />
        <h1>Register a service</h1>
        <Notice msg="admin-only" />
      </>
    );
  }
  return (
    <>
      <Breadcrumb items={[{ href: "/services", label: "Services" }, { label: "Register" }]} />
      <h1>Register a service</h1>
      <Notice msg={msg} />
      <p data-ui="hint" className={hintClass}>
        A server-side service gets a client secret. A browser app is a public client and uses PKCE with no secret. The secret
        is shown once, on the next screen.
      </p>
      <form action={createService} data-ui="form form-grid" className={formGridClass}>
        <div data-ui="field" className={fieldClass}>
          <label htmlFor="name">Name</label>
          <input id="name" name="name" required maxLength={80} autoComplete="off" className={inputClass} />
        </div>
        <div data-ui="field" className={fieldClass}>
          <label>
            <input type="checkbox" name="public_client" className={checkInputClass} /> Public client (no secret)
          </label>
        </div>
        <div data-ui="field" className={fieldClass}>
          <label>
            <input type="checkbox" name="skip_confirmation" className={checkInputClass} /> Skip the confirmation screen
          </label>
          <p data-ui="hint" className={hintClass}>Only for a service CASWJ runs. The person still has to be signed in here.</p>
        </div>
        <SubmitButton label="Register" pendingLabel="Registering…" />
      </form>
    </>
  );
}
