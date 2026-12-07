"use client";

import { useState } from "react";

// Filters table rows in the browser so search text (names, emails) never goes into the address bar or server logs.
export function TableSearch({ tableId, label }: { tableId: string; label: string }) {
  const [shown, setShown] = useState<number | null>(null);
  return (
    <div className="field">
      <label htmlFor={`${tableId}-search`}>{label}</label>
      <input
        id={`${tableId}-search`}
        type="search"
        autoComplete="off"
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
      <p className="hint" aria-live="polite">
        {shown !== null && `${shown} ${shown === 1 ? "match" : "matches"}`}
      </p>
    </div>
  );
}
