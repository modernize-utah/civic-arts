"use client";

import { CountedField } from "@mc/ui";
import type { ProfileFieldDef } from "../profiles-format";

// One profile answer. The count follows what is typed, and a form reset (Discard changes)
// restores the last saved text and the count together.
export function ProfileField({ field, defaultValue }: { field: ProfileFieldDef; defaultValue: string }) {
  return (
    <CountedField
      id={field.key}
      name={field.key}
      label={field.label}
      prompt={field.prompt}
      defaultValue={defaultValue}
      max={field.max}
      long={field.long}
      rows={field.rows}
    />
  );
}
