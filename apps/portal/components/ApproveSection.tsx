"use client";

import { useEffect, useRef, useState } from "react";
import { SubmitButton } from "./SubmitButton";

// Task 4.3: the chair's approval at the bottom of a section (approved design): a round person icon with a
// check; its label shows on hover or keyboard focus. Approving first says it locks the section. Once
// approved, the icon shows a lock and "Approved and locked by [name], [date]. Unlock".

const PersonCheck = () => (
  <svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2" />
    <circle cx="9" cy="7" r="4" />
    <polyline points="16 11 18 13 22 9" />
  </svg>
);
const PersonLock = () => (
  <svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2" />
    <circle cx="9" cy="7" r="4" />
    <g transform="translate(13.9 4.2) scale(0.4)" strokeWidth="5">
      <rect width="18" height="11" x="3" y="11" rx="2" ry="2" />
      <path d="M7 11V7a5 5 0 0 1 10 0v4" />
    </g>
  </svg>
);

export function ApproveSection({
  approveAction,
  unlockAction,
  org,
  year,
  section,
  title,
  approved,
  approvedText,
  canApprove,
  blockedReason,
}: {
  approveAction: (f: FormData) => void | Promise<void>;
  unlockAction: (f: FormData) => void | Promise<void>;
  org: string;
  year: number;
  section: string;
  title: string;
  approved: boolean;
  approvedText: string;
  canApprove: boolean;
  // Why approving is not possible yet (for example, a required answer is missing).
  blockedReason?: string;
}) {
  const [confirming, setConfirming] = useState<null | "approve" | "unlock">(null);
  const [unsaved, setUnsaved] = useState(0);
  // Step 18 (problem 2): keyboard focus follows the confirm step. Opening it moves focus to its question (not to
  // the confirm button, so a second Enter cannot confirm by accident); Cancel puts focus back on the button.
  const question = useRef<HTMLParagraphElement>(null);
  const opener = useRef<HTMLButtonElement>(null);
  const back = useRef(false);
  useEffect(() => {
    if (confirming) question.current?.focus();
    else if (back.current) {
      back.current = false;
      opener.current?.focus();
    }
  }, [confirming]);
  const cancel = () => {
    back.current = true;
    setConfirming(null);
  };
  useEffect(() => {
    const bySource: Record<string, number> = {};
    const on = (e: Event) => {
      const d = (e as CustomEvent<{ source: string; n: number }>).detail;
      bySource[d.source] = d.n;
      setUnsaved(Object.values(bySource).reduce((a, b) => a + b, 0));
    };
    window.addEventListener("report-unsaved", on);
    return () => window.removeEventListener("report-unsaved", on);
  }, []);

  const hidden = (
    <>
      <input type="hidden" name="org" value={org} />
      <input type="hidden" name="year" value={year} />
      <input type="hidden" name="section" value={section} />
    </>
  );

  if (approved) {
    if (confirming === "unlock") {
      return (
        <form action={unlockAction} className="confirm section-confirm">
          {hidden}
          <p ref={question} tabIndex={-1}>Unlock {title}? It becomes a draft again, and its answers can be changed. The approval and the unlock stay in the history.</p>
          <div className="form-actions">
            <SubmitButton label="Unlock" pendingLabel="Unlocking…" className="btn btn-secondary" />
            <button type="button" className="btn btn-secondary" onClick={cancel}>Cancel</button>
          </div>
        </form>
      );
    }
    return (
      <div className="section-foot">
        {canApprove ? (
          <button ref={opener} type="button" className="approve done" aria-label={`${approvedText}. Unlock`} onClick={() => setConfirming("unlock")}>
            <PersonLock />
            <span>{approvedText}. Unlock</span>
          </button>
        ) : (
          <p className="approve done static" aria-label={approvedText}>
            <PersonLock />
            <span>{approvedText}</span>
          </p>
        )}
      </div>
    );
  }

  if (!canApprove) {
    return (
      <div className="section-foot">
        <p className="hint">The AO&apos;s Chair or Vice Chair approves each section.</p>
      </div>
    );
  }
  const reason = unsaved > 0 ? "wait until every change is saved" : blockedReason;
  if (confirming === "approve") {
    return (
      <form action={approveAction} className="confirm section-confirm">
        {hidden}
        <p ref={question} tabIndex={-1}>Approving {title} locks it, so other people can no longer change its answers. You or a CASWJ administrator can unlock it later.</p>
        <div className="form-actions">
          <SubmitButton label="Approve and lock" pendingLabel="Approving…" />
          <button type="button" className="btn btn-secondary" onClick={cancel}>Cancel</button>
        </div>
      </form>
    );
  }
  const label = reason ? `Approve section: ${reason}` : "Approve section";
  return (
    <div className="section-foot">
      <button
        ref={opener}
        type="button"
        className="approve"
        aria-disabled={reason ? "true" : undefined}
        aria-label={label}
        onClick={() => { if (!reason) setConfirming("approve"); }}
      >
        <PersonCheck />
        <span>{label}</span>
      </button>
    </div>
  );
}
