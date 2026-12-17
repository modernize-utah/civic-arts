"use client";

import { useState } from "react";
import { fieldClass } from "@mc/portal-core/ui-classes";
import { FINANCE_ICONS, FinanceIcon } from "@/lib/finance/form-icons";

// Step 15 (D.2): the administrators' Icon dropdown (FLD-13), with the picked icon shown beside it in the same
// teal circle as the chips (BTN-11 with icon, option 2).
export function FinanceIconPick({ id, value }: { id: string; value: string }) {
  const [icon, setIcon] = useState(value);
  return (
    <div data-ui="field" className={fieldClass}>
      <label htmlFor={id}>Icon</label>
      <div className="icon-pick">
        <span className="ci-dot" aria-hidden="true"><FinanceIcon name={icon} /></span>
        <select id={id} name="icon" value={icon} onChange={(e) => setIcon(e.target.value)}>
          {FINANCE_ICONS.map((i) => <option key={i.key} value={i.key}>{i.name}</option>)}
        </select>
      </div>
    </div>
  );
}
