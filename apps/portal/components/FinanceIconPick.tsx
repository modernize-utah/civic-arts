"use client";

import { useState } from "react";
import { fieldClass, selectClass } from "@mc/portal-core/ui-classes";
import { ciDotClass, iconPickClass } from "@mc/portal-core/ui-misc";
import { FINANCE_ICONS, FinanceIcon } from "@/lib/finance/form-icons";

// Step 15 (D.2): the administrators' Icon dropdown (FLD-13), with the picked icon shown beside it in the same
// teal circle as the chips (BTN-11 with icon, option 2).
export function FinanceIconPick({ id, value }: { id: string; value: string }) {
  const [icon, setIcon] = useState(value);
  return (
    <div data-ui="field" className={fieldClass}>
      <label htmlFor={id}>Icon</label>
      <div className={iconPickClass}>
        <span className={ciDotClass} aria-hidden="true"><FinanceIcon name={icon} /></span>
        <select id={id} name="icon" value={icon} onChange={(e) => setIcon(e.target.value)} className={selectClass}>
          {FINANCE_ICONS.map((i) => <option key={i.key} value={i.key}>{i.name}</option>)}
        </select>
      </div>
    </div>
  );
}
