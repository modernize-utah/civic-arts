import { Button, CountedField, FormActions } from "@mc/ui";
import { PROFILE_FIELDS, type ProfileFieldKey } from "../profiles-format";
import { SubmitButton } from "./SubmitButton";

export function ProfileForm({
  personId,
  expected,
  values,
  saveAction,
}: {
  personId: string;
  expected: string;
  values: Record<ProfileFieldKey, string>;
  saveAction: (formData: FormData) => void | Promise<void>;
}) {
  return (
    <form action={saveAction} className="my-4 grid gap-5" key={expected || "new"}>
      <input type="hidden" name="person_id" value={personId} />
      <input type="hidden" name="expected" value={expected} />
      {PROFILE_FIELDS.map((field) => (
        <CountedField
          key={field.key}
          id={field.key}
          name={field.key}
          label={field.label}
          prompt={field.prompt}
          defaultValue={values[field.key] ?? ""}
          max={field.max}
          long={field.long}
          rows={field.rows}
        />
      ))}
      <FormActions>
        <SubmitButton label="Save profile" pendingLabel="Saving…" />
        <Button type="reset" variant="outline">
          Discard changes
        </Button>
      </FormActions>
    </form>
  );
}
