"use client";

import { useEffect, useRef, useState } from "react";
import { formActionsClass, hintClass, confirmClass } from "@mc/portal-core/ui-classes";
import { approveClass, approveDoneClass, approveStaticClass, sectionConfirmClass, sectionFootClass } from "@mc/portal-core/ui-annual";
import { buttonVariants } from "@mc/ui";
import { SubmitButton } from "@mc/portal-core/components/SubmitButton";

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
        <form action={unlockAction} className={`${confirmClass} ${sectionConfirmClass}`} data-ui="confirm">
          {hidden}
          <p ref={question} tabIndex={-1}>Unlock {title}? It becomes a draft again, and its answers can be changed. The approval and the unlock stay in the history.</p>
          <div data-ui="form-actions" className={formActionsClass}>
            <SubmitButton label="Unlock" pendingLabel="Unlocking…" variant="outline" />
            <button type="button" className={buttonVariants({ variant: "outline" })} onClick={cancel}>Cancel</button>
          </div>
        </form>
      );
    }
    return (
      <div className={sectionFootClass}>
        {canApprove ? (
          <button ref={opener} type="button" className={`${approveClass} ${approveDoneClass}`} aria-label={`${approvedText}. Unlock`} onClick={() => setConfirming("unlock")}>
            <PersonLock />
            <span>{approvedText}. Unlock</span>
          </button>
        ) : (
          <p className={`${approveClass} ${approveDoneClass} ${approveStaticClass}`} aria-label={approvedText}>
            <PersonLock />
            <span>{approvedText}</span>
          </p>
        )}
      </div>
    );
  }

  if (!canApprove) {
    return (
      <div className={sectionFootClass}>
        <p data-ui="hint" className={hintClass}>The AO&apos;s Chair or Vice Chair approves each section.</p>
      </div>
    );
  }
  const reason = unsaved > 0 ? "wait until every change is saved" : blockedReason;
  if (confirming === "approve") {
    return (
      <form action={approveAction} className={`${confirmClass} ${sectionConfirmClass}`} data-ui="confirm">
        {hidden}
        <p ref={question} tabIndex={-1}>Approving {title} locks it, so other people can no longer change its answers. You or a CASWJ administrator can unlock it later.</p>
        <div data-ui="form-actions" className={formActionsClass}>
          <SubmitButton label="Approve and lock" pendingLabel="Approving…" />
          <button type="button" className={buttonVariants({ variant: "outline" })} onClick={cancel}>Cancel</button>
        </div>
      </form>
    );
  }
  const label = reason ? `Approve section: ${reason}` : "Approve section";
  return (
    <div className={sectionFootClass}>
      <button
        ref={opener}
        type="button"
        className={approveClass}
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
