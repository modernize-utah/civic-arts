import { Breadcrumb } from "@/components/Breadcrumb";
import { Notice } from "@/components/Notice";
import { SubmitButton } from "@/components/SubmitButton";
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
      <p className="hint">
        A server-side service gets a client secret. A browser app is a public client and uses PKCE with no secret. The secret
        is shown once, on the next screen.
      </p>
      <form action={createService} className="form form-grid">
        <div className="field">
          <label htmlFor="name">Name</label>
          <input id="name" name="name" required maxLength={80} autoComplete="off" />
        </div>
        <div className="field">
          <label>
            <input type="checkbox" name="public_client" /> Public client (no secret)
          </label>
        </div>
        <div className="field">
          <label>
            <input type="checkbox" name="skip_confirmation" /> Skip the confirmation screen
          </label>
          <p className="hint">Only for a service CASWJ runs. The person still has to be signed in here.</p>
        </div>
        <SubmitButton label="Register" pendingLabel="Registering…" />
      </form>
    </>
  );
}
