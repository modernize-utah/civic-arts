"use client";

import { Button } from "@mc/ui";
import { useContext } from "react";
import { useFormStatus } from "react-dom";
import { ChipBusy } from "@/components/ChipGroup";

// A submit button that shows a spinner and a busy label while its form is being sent (LDG-01, changed
// 2026-11-12: it keeps its color, so it reads as working, not unavailable). It cannot be pressed twice.
// Step 9: also used on the GET "choose" and "filter" forms through next/form, where it stays busy until the next
// page arrives. When a form has two submit buttons, give each a name and value: only the one clicked shows the
// spinner, and both are disabled while the form is sent.
// Style batch 4: when a BTN-11 chip sent a FilterForm, the chip shows the spinner instead of this button (ChipBusy).
export function SubmitButton({
  label,
  pendingLabel,
  className = "btn btn-primary",
  name,
  value,
}: {
  label: string;
  pendingLabel: string;
  className?: string;
  name?: string;
  value?: string;
}) {
  const { pending, data } = useFormStatus();
  const { chip } = useContext(ChipBusy);
  const busy = pending && chip === null && (name === undefined || data?.get(name) === value);
  const variant = className.includes("btn-gold") ? "gold" : className.includes("ghost") ? "ghost" : "default";
  return (
    <Button
      type="submit"
      name={name}
      value={value}
      variant={variant}
      disabled={pending}
      aria-disabled={pending}
      aria-busy={busy || undefined}
    >
      {busy && <span className="size-4 animate-spin rounded-full border-2 border-current border-r-transparent" aria-hidden="true" />}
      {busy ? pendingLabel : label}
    </Button>
  );
}
