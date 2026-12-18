"use client";

import { chipClass, chipRowClass } from "@mc/portal-core/ui-classes";
import { chipIconClass, ciDotClass, financeFormClass, financeFormsClass, financeFrameClass } from "@mc/portal-core/ui-misc";
import { useState } from "react";
import { embedUrl } from "@mc/portal-core/annual/org-profile";
import { financeIcon } from "@/lib/finance/form-icons";

// Step 15, Part C (from Step 13): the finance Google Forms, one at a time. A BTN-11 chip with its icon in a teal
// circle (option 2) per active form; the picked form shows below in a frame, with "Open in a new tab" always above
// it, because a browser may ask for Google sign-in inside a frame (Safari on an iPhone does).

export function FinanceForms({ forms }: { forms: { id: string; name: string; url: string; icon: string }[] }) {
  const [open, setOpen] = useState<string | null>(null);
  const form = forms.find((f) => f.id === open);
  return (
    <div className={financeFormsClass}>
      <div data-ui="chip-row" className={chipRowClass} role="group" aria-label="Finance forms">
        {forms.map((f) => {
          const Icon = financeIcon(f.icon);
          return (
            <button key={f.id} type="button" data-ui="chip" className={`${chipClass} group/chip ${chipIconClass}`} aria-pressed={f.id === open} aria-controls={form ? "ff-frame" : undefined}
              onClick={() => setOpen(f.id === open ? null : f.id)}>
              <span className={ciDotClass} aria-hidden="true"><Icon /></span>
              {f.name}
            </button>
          );
        })}
      </div>
      {form && (
        <div className={financeFormClass} id="ff-frame">
          <p><a href={form.url} target="_blank" rel="noopener noreferrer">Open {form.name} in a new tab</a></p>
          <iframe key={form.id} src={embedUrl(form.url)} title={`${form.name} (Google Form)`} className={financeFrameClass} loading="lazy" />
        </div>
      )}
    </div>
  );
}
