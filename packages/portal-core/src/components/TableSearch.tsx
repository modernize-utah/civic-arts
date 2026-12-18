"use client";

import { useState } from "react";
import { inputClass } from "@mc/portal-core/ui-classes";

// Filters table rows in the browser so search text (names, emails) never goes into the address bar or server logs.
export function TableSearch({ tableId, label }: { tableId: string; label: string }) {
  const [shown, setShown] = useState<number | null>(null);
  return (
    <div className="grid gap-1">
      <label htmlFor={`${tableId}-search`} className="font-heading text-[0.9375rem] font-bold text-foreground">
        {label}
      </label>
      <input
        id={`${tableId}-search`}
        type="search"
        autoComplete="off"
        className={inputClass + " min-h-11 rounded-lg border border-input bg-card px-3 font-sans text-foreground"}
        onInput={(e) => {
          const q = e.currentTarget.value.trim().toLowerCase();
          const rows = document.querySelectorAll<HTMLTableRowElement>(`#${tableId} tbody tr[data-search]`);
          let n = 0;
          rows.forEach((r) => {
            const hit = !q || (r.dataset.search ?? "").includes(q);
            r.hidden = !hit;
            if (hit) n++;
          });
          setShown(q ? n : null);
        }}
      />
      <p className="m-0 text-[0.9375rem] text-muted-foreground" aria-live="polite">
        {shown !== null && `${shown} ${shown === 1 ? "match" : "matches"}`}
      </p>
    </div>
  );
}
