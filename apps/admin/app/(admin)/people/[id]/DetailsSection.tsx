import Link from "next/link";
import { fieldClass, formGridClass, inputClass, textareaClass, detailsClass } from "@mc/portal-core/ui-classes";
import { buttonVariants } from "@mc/ui";
import { SubmitButton } from "@mc/portal-core/components/SubmitButton";
import { grantAccess, saveContactDetails, updateDetails } from "../actions";
import { type PersonPageData } from "./person-data";

// Details, contact details, and portal access.
export function DetailsSection({ data }: { data: PersonPageData }) {
  const { person, contact, isAdmin, isSelf, editsContact } = data;
  return (
    <>
      <section aria-labelledby="details-h" className="my-6">
        <h2 id="details-h">Details</h2>
        {isAdmin ? (
          <form action={updateDetails} data-ui="form form-grid" className={formGridClass}>
            <input type="hidden" name="id" value={person.id} />
            <input type="hidden" name="expected" value={person.updated_at} />
            <div data-ui="field" className={fieldClass}>
              <label htmlFor="display_name">Name</label>
              <input id="display_name" name="display_name" defaultValue={person.display_name} required className={inputClass} />
            </div>
            <div data-ui="field" className={fieldClass}>
              <label htmlFor="email">Email</label>
              <input id="email" value={person.email} readOnly aria-describedby="email-note" className={inputClass} />
              <p id="email-note" className="m-0 text-[0.9375rem] text-muted-foreground">
                Email cannot be changed here yet.
              </p>
            </div>
            <div data-ui="field" className={fieldClass}>
              <label htmlFor="city">City of residence</label>
              <input id="city" name="city_of_residence" defaultValue={person.city_of_residence ?? ""} className={inputClass} />
            </div>
            <div className="flex flex-wrap gap-3">
              <SubmitButton label="Save details" pendingLabel="Saving…" />
            </div>
          </form>
        ) : (
          <dl className={detailsClass}>
            <dt>Email</dt>
            <dd>{person.email}</dd>
            <dt>City of residence</dt>
            <dd>{person.city_of_residence ?? "Not given"}</dd>
          </dl>
        )}
        {person.is_sample && <p className="m-0 text-[0.9375rem] text-muted-foreground">Sample record.</p>}
      </section>

      {(editsContact || contact) && (
        <section aria-labelledby="contact-h" className="my-6" id="contact">
          <h2 id="contact-h">Contact details</h2>
          <p className="m-0 text-[0.9375rem] text-muted-foreground">
            Seen by administrators, CASWJ staff, the leaders of {isSelf ? "your" : "this person's"} artistic organizations, and{" "}
            {isSelf ? "you" : "the person"}. Not used for sign-in.
          </p>
          {editsContact ? (
            <form action={saveContactDetails} data-ui="form form-grid" className={formGridClass}>
              <input type="hidden" name="person_id" value={person.id} />
              <input type="hidden" name="expected" value={contact?.updated_at ?? ""} />
              <div data-ui="field" className={fieldClass}>
                <label htmlFor="phone">Phone</label>
                <input id="phone" name="phone" type="tel" autoComplete="tel" maxLength={40} defaultValue={contact?.phone ?? ""} className={inputClass} />
              </div>
              <div data-ui="field" className={fieldClass}>
                <label htmlFor="mailing_address">Mailing address</label>
                <textarea
                  id="mailing_address"
                  name="mailing_address"
                  rows={3}
                  autoComplete="street-address"
                  maxLength={300}
                  defaultValue={contact?.mailing_address ?? ""} className={textareaClass} />
              </div>
              <div data-ui="field" className={fieldClass}>
                <label htmlFor="other_email">Other email</label>
                <input
                  id="other_email"
                  name="other_email"
                  type="email"
                  autoComplete="email"
                  aria-describedby="other-email-hint"
                  defaultValue={contact?.other_email ?? ""} className={inputClass} />
                <p id="other-email-hint" className="m-0 text-[0.9375rem] text-muted-foreground">
                  A second address, for example a personal one. Sign-in codes still go to {person.email}.
                </p>
              </div>
              <div className="flex flex-wrap gap-3">
                <SubmitButton label="Save contact details" pendingLabel="Saving…" />
              </div>
            </form>
          ) : (
            <dl className={detailsClass}>
              <dt>Phone</dt>
              <dd>{contact?.phone ?? "Not given"}</dd>
              <dt>Mailing address</dt>
              <dd style={{ whiteSpace: "pre-line" }}>{contact?.mailing_address ?? "Not given"}</dd>
              <dt>Other email</dt>
              <dd>{contact?.other_email ?? "Not given"}</dd>
            </dl>
          )}
        </section>
      )}

      {isAdmin && (
        <section aria-labelledby="access-h" className="my-6">
          <h2 id="access-h">Portal access</h2>
          {person.portal_access === "none" && (
            <form action={grantAccess}>
              <p>This person cannot sign in to the portal.</p>
              <input type="hidden" name="person_id" value={person.id} />
              <SubmitButton label="Grant portal access" pendingLabel="Granting…" />
            </form>
          )}
          {(person.portal_access === "active" || person.portal_access === "not_signed_in") && (
            <p>
              {person.portal_access === "active"
                ? "This person can sign in and has signed in before."
                : "This person can sign in but has not yet."}{" "}
              <Link href={`/people/${person.id}/access?action=revoke`} className={buttonVariants({ variant: "outline" })}>
                Revoke access
              </Link>
            </p>
          )}
          {person.portal_access === "revoked" && (
            <p>
              Access is revoked. This person cannot sign in or get a code.{" "}
              <Link href={`/people/${person.id}/access?action=restore`} className={buttonVariants({ variant: "outline" })}>
                Restore access
              </Link>
            </p>
          )}
        </section>
      )}
    </>
  );
}
