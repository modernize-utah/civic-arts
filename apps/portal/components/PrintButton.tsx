"use client";

import { buttonVariants } from "@mc/ui";

// Opens the browser's Print dialog (Task 5.1 criterion 17). Hidden when printing, like every button.
export function PrintButton({ label = "Print" }: { label?: string }) {
  return (
    <button type="button" className={buttonVariants({ variant: "default" }) + " no-print"} onClick={() => window.print()}>
      {label}
    </button>
  );
}
