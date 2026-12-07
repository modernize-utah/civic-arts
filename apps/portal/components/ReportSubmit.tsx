"use client";

import { useEffect, useState } from "react";
import { SubmitButton } from "./SubmitButton";
import { submitReport } from "@/app/(portal)/reporting/actions";

// Task 2.3: Submit is its own step with a confirmation. It waits until every change is saved, and the
// button greys out while sending, so it cannot be pressed twice (the database refuses a second submit too).
export function ReportSubmit({ org, period, title }: { org: string; period: string; title: string }) {
  const [confirming, setConfirming] = useState(false);
  const [unsaved, setUnsaved] = useState(0);

  useEffect(() => {
    // Each entry area on the page reports its own count (Task 2.4b adds the Enrollment area).
    const bySource: Record<string, number> = {};
    const on = (e: Event) => {
      const d = (e as CustomEvent<number | { source: string; n: number }>).detail;
      if (typeof d === "number") bySource.default = d;
      else bySource[d.source] = d.n;
      setUnsaved(Object.values(bySource).reduce((a, b) => a + b, 0));
    };
    window.addEventListener("report-unsaved", on);
    return () => window.removeEventListener("report-unsaved", on);
  }, []);

  if (!confirming) {
    return (
      <>
        {unsaved > 0 && <p className="hint">Wait until every change is saved before submitting.</p>}
        <button type="button" className="btn btn-primary" disabled={unsaved > 0} onClick={() => setConfirming(true)}>
          Submit report
        </button>
      </>
    );
  }
  return (
    <form action={submitReport} className="confirm">
      <input type="hidden" name="org" value={org} />
      <input type="hidden" name="period" value={period} />
      <p>
        Submit {title}? The numbers become read-only for everyone. Only an administrator can reopen them, with a reason.
      </p>
      <div className="form-actions">
        <SubmitButton label="Yes, submit" pendingLabel="Submitting…" />
        <button type="button" className="btn btn-secondary" onClick={() => setConfirming(false)}>
          Cancel
        </button>
      </div>
    </form>
  );
}
