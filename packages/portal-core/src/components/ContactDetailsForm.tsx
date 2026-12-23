import { Field, FormActions, Input, Textarea } from "@mc/ui";
import { SubmitButton } from "./SubmitButton";

export function ContactDetailsForm({
  personId,
  expected,
  email,
  phone,
  mailingAddress,
  otherEmail,
  saveAction,
  readOnly = false,
}: {
  personId: string;
  expected: string;
  email: string;
  phone: string;
  mailingAddress: string;
  otherEmail: string;
  saveAction?: (formData: FormData) => void | Promise<void>;
  readOnly?: boolean;
}) {
  if (readOnly || !saveAction) {
    return (
      <dl className="grid gap-2">
        <dt className="font-heading font-semibold">Phone</dt>
        <dd>{phone || "Not given"}</dd>
        <dt className="font-heading font-semibold">Mailing address</dt>
        <dd className="whitespace-pre-line">{mailingAddress || "Not given"}</dd>
        <dt className="font-heading font-semibold">Other email</dt>
        <dd>{otherEmail || "Not given"}</dd>
      </dl>
    );
  }

  return (
    <form action={saveAction} className="grid gap-5">
      <input type="hidden" name="person_id" value={personId} />
      <input type="hidden" name="expected" value={expected} />
      <Field label="Phone" htmlFor="phone">
        <Input id="phone" name="phone" type="tel" autoComplete="tel" maxLength={40} defaultValue={phone} />
      </Field>
      <Field label="Mailing address" htmlFor="mailing_address">
        <Textarea
          id="mailing_address"
          name="mailing_address"
          rows={3}
          autoComplete="street-address"
          maxLength={300}
          defaultValue={mailingAddress}
        />
      </Field>
      <Field
        label="Other email"
        htmlFor="other_email"
        hint={`A second address, for example a personal one. Sign-in codes still go to ${email}.`}
      >
        <Input id="other_email" name="other_email" type="email" autoComplete="email" defaultValue={otherEmail} />
      </Field>
      <FormActions>
        <SubmitButton label="Save contact details" pendingLabel="Saving…" />
      </FormActions>
    </form>
  );
}
