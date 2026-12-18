"use client";

import { useEffect } from "react";

// Dillon 2026-11-11: on a phone, every table row shows as a card (app/globals.css, "Tables as cards").
// Each cell needs its column name as a label there, so this copies the column headings onto the cells
// (data-label). It runs on every page and again whenever a table appears or changes.
function label() {
  for (const table of document.querySelectorAll<HTMLTableElement>('[data-ui~="table-wrap"] table')) {
    const heads = [...table.querySelectorAll("thead tr:last-child > th")].map((th) => {
      const own = th.cloneNode(true) as HTMLElement;
      own.querySelectorAll(".cell-sub").forEach((e) => e.remove());
      return (own.textContent ?? "").replace(/\s+/g, " ").trim();
    });
    for (const row of table.querySelectorAll("tbody tr")) {
      [...row.children].forEach((cell, i) => {
        // The title cell (the first, or the name after the select box on People) carries no label.
        const title = i === 0 || (i === 1 && (table.classList.contains("freeze-2") || table.getAttribute("data-ui")?.split(/\s+/).includes("freeze-2")));
        const text = title ? "" : (heads[i] ?? "");
        if (cell.getAttribute("data-label") !== text) cell.setAttribute("data-label", text);
      });
    }
  }
}

export function TableCardLabels() {
  useEffect(() => {
    let queued = 0;
    const run = () => {
      queued = 0;
      label();
    };
    run();
    const observer = new MutationObserver(() => {
      if (!queued) queued = requestAnimationFrame(run);
    });
    observer.observe(document.body, { childList: true, subtree: true });
    return () => {
      observer.disconnect();
      if (queued) cancelAnimationFrame(queued);
    };
  }, []);
  return null;
}
